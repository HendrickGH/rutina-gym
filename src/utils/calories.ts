import { WEEKLY_ROUTINE } from '../data/routine';
import type {
  BiologicalSex,
  DayKey,
  DayRoutine,
  UserProfileSettings,
  WeightUnit,
  WorkoutSessionLog,
} from '../types/routine';
import { addDaysToIso, getStartOfIsoWeek } from './time';

export interface SessionCalorieEstimate {
  activeMinutes: number;
  activeCalories: number;
  postCardioCalories: number;
  restingUntilNextCalories: number;
  hoursUntilNextWorkout: number;
  nextTrainingLabel: string;
  totalWithRestWindow: number;
  usedBodyWeightKg: number;
  usedHeightCm: number;
}

export const DEFAULT_WEIGHT_KG = 120;
export const DEFAULT_HEIGHT_CM = 180;
const DEFAULT_FEMALE_WEIGHT_KG = 65;
const DEFAULT_FEMALE_HEIGHT_CM = 165;
const DEFAULT_AGE_YEARS = 30;
const POST_CARDIO_Z2_MINUTES = 22;
const KG_PER_LB = 0.45359237;

function getFallbackWeightKg(profile: UserProfileSettings): number {
  return profile.biologicalSex === 'female'
    ? DEFAULT_FEMALE_WEIGHT_KG
    : DEFAULT_WEIGHT_KG;
}

function getFallbackHeightCm(profile: UserProfileSettings): number {
  return profile.biologicalSex === 'female'
    ? DEFAULT_FEMALE_HEIGHT_CM
    : DEFAULT_HEIGHT_CM;
}

export function toKg(weight: number, unit: WeightUnit): number {
  return unit === 'lb' ? weight * KG_PER_LB : weight;
}

export function convertWeight(
  weight: number,
  from: WeightUnit,
  to: WeightUnit,
  decimals: number = 1
): number {
  if (from === to) return weight;
  const factor = 10 ** decimals;
  const converted = from === 'kg' ? weight / KG_PER_LB : weight * KG_PER_LB;
  return Math.round(converted * factor) / factor;
}

/**
 * Estimates daily resting metabolic rate (kcal / 24h) using Mifflin-St Jeor,
 * validated for higher-BMI adults using weight (kg) and height (cm).
 */
export function estimateDailyBmr(
  weightKg: number,
  options?: {
    age?: number | null;
    heightCm?: number | null;
    sex?: BiologicalSex | null;
  }
): number {
  const age = options?.age ?? DEFAULT_AGE_YEARS;
  const sex = options?.sex ?? 'male';
  const heightCm =
    options?.heightCm ??
    (sex === 'female' ? DEFAULT_FEMALE_HEIGHT_CM : DEFAULT_HEIGHT_CM);

  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const adjusted = sex === 'female' ? base - 161 : base + 5;
  return Math.max(1100, Math.round(adjusted));
}

export function getNextTrainingDayWindow(
  currentDayKey: DayKey,
  weeklyRoutine: DayRoutine[] = WEEKLY_ROUTINE
): {
  hours: number;
  nextDayLabel: string;
} {
  const startIdx = weeklyRoutine.findIndex((d) => d.key === currentDayKey);
  if (startIdx === -1) {
    return { hours: 24, nextDayLabel: 'próximo entrenamiento' };
  }

  for (let offset = 1; offset <= 7; offset += 1) {
    const candidate = weeklyRoutine[(startIdx + offset) % weeklyRoutine.length];
    if (candidate.category !== 'rest') {
      return {
        hours: offset * 24,
        nextDayLabel: candidate.fullLabel,
      };
    }
  }

  return { hours: 24, nextDayLabel: 'próximo entrenamiento' };
}

export function estimateSessionCalories(params: {
  day: DayRoutine;
  activeMinutes: number;
  completedSetsCount: number;
  totalVolumeKg: number;
  latestWeightKg: number | null;
  profile: UserProfileSettings;
  weeklyRoutine?: DayRoutine[];
  postCardioDone?: boolean;
}): SessionCalorieEstimate {
  const weightKg = params.latestWeightKg ?? getFallbackWeightKg(params.profile);
  const heightCm = params.profile.heightCm ?? getFallbackHeightCm(params.profile);
  const safeMinutes = Math.max(10, Math.min(240, Math.round(params.activeMinutes)));

  // Active energy expenditure scales directly with total body mass moved (kcal = MET * kg * hours).
  const baseMet = params.day.category === 'cardio' ? 6.3 : 5.5;
  const intensityBonus =
    params.day.category === 'strength' && params.completedSetsCount > 0
      ? Math.min(0.8, (params.totalVolumeKg / Math.max(1, weightKg * 100)) * 0.4)
      : 0;
  const effectiveMet = baseMet + intensityBonus;

  const baseActiveCalories = Math.round(
    effectiveMet * weightKg * (safeMinutes / 60)
  );
  const postCardioCalories =
    params.day.category === 'strength' && params.postCardioDone
      ? Math.round(6.3 * weightKg * (POST_CARDIO_Z2_MINUTES / 60))
      : 0;
  const activeCalories = baseActiveCalories + postCardioCalories;

  const bmrKcalPerDay = estimateDailyBmr(weightKg, {
    age: params.profile.age,
    heightCm,
    sex: params.profile.biologicalSex,
  });

  const nextWindow = getNextTrainingDayWindow(
    params.day.key,
    params.weeklyRoutine ?? WEEKLY_ROUTINE
  );
  const totalActiveHours =
    (safeMinutes + (postCardioCalories > 0 ? POST_CARDIO_Z2_MINUTES : 0)) / 60;
  const restingHours = Math.max(1, nextWindow.hours - totalActiveHours);
  const restingUntilNextCalories = Math.round((bmrKcalPerDay / 24) * restingHours);

  return {
    activeMinutes: safeMinutes,
    activeCalories,
    postCardioCalories,
    restingUntilNextCalories,
    hoursUntilNextWorkout: nextWindow.hours,
    nextTrainingLabel: nextWindow.nextDayLabel,
    totalWithRestWindow: activeCalories + restingUntilNextCalories,
    usedBodyWeightKg: Math.round(weightKg * 10) / 10,
    usedHeightCm: heightCm,
  };
}

export interface WeeklyCalorieSummary {
  activeCalories: number;
  restingCaloriesWeek: number;
  totalEstimatedBurn: number;
  sessionsCount: number;
  activeMinutes: number;
}

export function computeWeeklyCalorieSummaryForRange(params: {
  history: WorkoutSessionLog[];
  latestWeightKg: number | null;
  profile: UserProfileSettings;
  weekStartIso: string;
  weekEndIso: string;
}): WeeklyCalorieSummary {
  const thisWeek = params.history.filter(
    (s) => s.date >= params.weekStartIso && s.date <= params.weekEndIso
  );

  let activeCalories = 0;
  let activeMinutes = 0;

  for (const session of thisWeek) {
    activeCalories += session.activeCalories ?? 0;
    activeMinutes += session.durationMinutes ?? 0;
  }

  const weightKg = params.latestWeightKg ?? getFallbackWeightKg(params.profile);
  const bmrKcalPerDay = estimateDailyBmr(weightKg, {
    age: params.profile.age,
    heightCm: params.profile.heightCm ?? getFallbackHeightCm(params.profile),
    sex: params.profile.biologicalSex,
  });

  const restingCaloriesWeek = bmrKcalPerDay * 7;

  return {
    activeCalories,
    restingCaloriesWeek,
    totalEstimatedBurn: activeCalories + restingCaloriesWeek,
    sessionsCount: thisWeek.length,
    activeMinutes,
  };
}

export function computeWeeklyCalorieSummary(
  history: WorkoutSessionLog[],
  latestWeightKg: number | null,
  profile: UserProfileSettings,
  now: Date = new Date()
): WeeklyCalorieSummary {
  const weekStart = getStartOfIsoWeek(now);
  const weekEnd = addDaysToIso(weekStart, 6);

  return computeWeeklyCalorieSummaryForRange({
    history,
    latestWeightKg,
    profile,
    weekStartIso: weekStart,
    weekEndIso: weekEnd,
  });
}
