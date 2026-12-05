import { WEEKLY_ROUTINE } from '../data/routine';
import type {
  BiologicalSex,
  DayKey,
  DayRoutine,
  UserProfileSettings,
  WorkoutSessionLog,
} from '../types/routine';
import { getStartOfIsoWeek } from './time';

export interface SessionCalorieEstimate {
  activeMinutes: number;
  activeCalories: number;
  restingUntilNextCalories: number;
  hoursUntilNextWorkout: number;
  nextTrainingLabel: string;
  totalWithRestWindow: number;
  usedBodyWeightKg: number;
  usedHeightCm: number;
}

export const DEFAULT_WEIGHT_KG = 120;
export const DEFAULT_HEIGHT_CM = 180;
const DEFAULT_AGE_YEARS = 30;

export function toKg(weight: number, unit: 'kg' | 'lb'): number {
  return unit === 'lb' ? weight * 0.453592 : weight;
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
  const heightCm = options?.heightCm ?? DEFAULT_HEIGHT_CM;
  const sex = options?.sex ?? 'male';

  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const adjusted = sex === 'female' ? base - 161 : base + 5;
  return Math.max(1100, Math.round(adjusted));
}

export function getNextTrainingDayWindow(currentDayKey: DayKey): {
  hours: number;
  nextDayLabel: string;
} {
  const startIdx = WEEKLY_ROUTINE.findIndex((d) => d.key === currentDayKey);
  if (startIdx === -1) {
    return { hours: 24, nextDayLabel: 'próximo entrenamiento' };
  }

  for (let offset = 1; offset <= 7; offset += 1) {
    const candidate = WEEKLY_ROUTINE[(startIdx + offset) % WEEKLY_ROUTINE.length];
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
}): SessionCalorieEstimate {
  const weightKg = params.latestWeightKg ?? DEFAULT_WEIGHT_KG;
  const heightCm = params.profile.heightCm ?? DEFAULT_HEIGHT_CM;
  const safeMinutes = Math.max(10, Math.min(240, Math.round(params.activeMinutes)));

  // Active energy expenditure scales directly with total body mass moved (kcal = MET * kg * hours).
  const baseMet = params.day.category === 'cardio' ? 6.3 : 5.5;
  const intensityBonus =
    params.day.category === 'strength' && params.completedSetsCount > 0
      ? Math.min(0.8, (params.totalVolumeKg / Math.max(1, weightKg * 100)) * 0.4)
      : 0;
  const effectiveMet = baseMet + intensityBonus;

  const activeCalories = Math.round(
    effectiveMet * weightKg * (safeMinutes / 60)
  );

  const bmrKcalPerDay = estimateDailyBmr(weightKg, {
    age: params.profile.age,
    heightCm,
    sex: params.profile.biologicalSex,
  });

  const nextWindow = getNextTrainingDayWindow(params.day.key);
  const restingHours = Math.max(1, nextWindow.hours - safeMinutes / 60);
  const restingUntilNextCalories = Math.round((bmrKcalPerDay / 24) * restingHours);

  return {
    activeMinutes: safeMinutes,
    activeCalories,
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

export function computeWeeklyCalorieSummary(
  history: WorkoutSessionLog[],
  latestWeightKg: number | null,
  profile: UserProfileSettings,
  now: Date = new Date()
): WeeklyCalorieSummary {
  const weekStart = getStartOfIsoWeek(now);
  const thisWeek = history.filter((s) => s.date >= weekStart);

  let activeCalories = 0;
  let activeMinutes = 0;

  for (const session of thisWeek) {
    activeCalories += session.activeCalories ?? 0;
    activeMinutes += session.durationMinutes ?? 0;
  }

  const weightKg = latestWeightKg ?? DEFAULT_WEIGHT_KG;
  const bmrKcalPerDay = estimateDailyBmr(weightKg, {
    age: profile.age,
    heightCm: profile.heightCm,
    sex: profile.biologicalSex,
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
