import {
  PHASE_CONFIG,
  createEmptyDayProgress,
  createEmptyWeeklyProgress,
  getDayKeyFromDate,
  getRoutineByDayForProfile,
  getWeeklyRoutineForProfile,
} from '../data/routine';
import type {
  BodyMeasurementEntry,
  BodyWeightEntry,
  CompletedExerciseLog,
  DailyTimeMetricsMap,
  DayKey,
  DayProgressState,
  ExerciseNotesMap,
  ExerciseOverridesMap,
  PartnerCheerNote,
  ProfileId,
  SetPerformance,
  UserProfileSettings,
  WeeklyProgressMap,
  WorkoutSessionLog,
} from '../types/routine';
import { addDaysToIso, getStartOfIsoWeek, getTodayIsoDate } from './time';

export interface MockProfileBundle {
  profileId: ProfileId;
  label: string;
  profile: UserProfileSettings;
  bodyWeightEntries: BodyWeightEntry[];
  bodyMeasurements: BodyMeasurementEntry[];
  workoutHistory: WorkoutSessionLog[];
  weeklyProgress: WeeklyProgressMap;
  manualRestDays: string[];
  dailyTimeMetrics: DailyTimeMetricsMap;
  exerciseNotes: ExerciseNotesMap;
  exerciseOverrides: ExerciseOverridesMap;
  outgoingCheer: PartnerCheerNote | null;
  startDateIso: string;
  weekNumber: number;
}

export interface MockTestState {
  'perfil-1' : MockProfileBundle;
  'perfil-2' : MockProfileBundle;
}

function roundToHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

function getBaseWeightForExercise(
  profileId: ProfileId,
  exerciseId: string,
  mechanic: 'compound'|'isolation'
): number {
  const isUser3 = profileId === 'perfil-1';
  // Deterministic realistic starting weights (kg)
  const hash = exerciseId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  if (mechanic === 'compound') {
    const base = isUser3 ? 45 : 27.5;
    return roundToHalf(base + (hash % 7) * 5);
  }
  const base = isUser3 ? 17.5 : 10;
  return roundToHalf(base + (hash % 5) * 2.5);
}

function parseMinReps(repsText: string): number {
  const match = /(\d+)/.exec(repsText);
  return match ? Number(match[1]) : 10;
}

function buildMockBundle(
  profileId: ProfileId,
  label: string,
  now: Date
): MockProfileBundle {
  const isUser3 = profileId === 'perfil-1';
  const todayIso = getTodayIsoDate(now);
  const currentWeekStart = getStartOfIsoWeek(now);
  const startDateIso = addDaysToIso(todayIso, -90);
  const routineByDay = getRoutineByDayForProfile(profileId);
  const weeklyRoutine = getWeeklyRoutineForProfile(profileId);

  const profile: UserProfileSettings = isUser3
    ? {
        unit: 'kg',
        goalType: 'lose_fat',
        targetBodyWeight: 76.0,
        weeklyWorkoutTarget: 5,
        keepScreenAwake: false,
        autoStartRestTimer: true,
        autoStartRoutineTimer: true,
        autoCollapseCompleted: false,
        age: 29,
        heightCm: 178,
        biologicalSex: 'male',
      }
    : {
        unit: 'kg',
        goalType: 'recomp',
        targetBodyWeight: 59.0,
        weeklyWorkoutTarget: 5,
        keepScreenAwake: false,
        autoStartRestTimer: true,
        autoStartRoutineTimer: true,
        autoCollapseCompleted: false,
        age: 27,
        heightCm: 164,
        biologicalSex: 'female',
      };

  // Generate 3 months (~14 entries, weekly) of body weight progression
  const bodyWeightEntries: BodyWeightEntry[] = [];
  const startBw = isUser3 ? 82.6 : 63.8;
  const endBw = isUser3 ? 78.4 : 61.1;
  for (let w = 0; w <= 12; w++) {
    const dateIso = addDaysToIso(startDateIso, w * 7);
    if (dateIso > todayIso) break;
    const t = w / 12;
    const wave = ((w % 3) - 1) * 0.2;
    const weight = Math.round((startBw + (endBw - startBw) * t + wave) * 10) / 10;
    bodyWeightEntries.push({
      id: `mock-bw-${profileId}-${w}`,
      date: dateIso,
      weight,
      note: w === 0 ? 'Inicio de ciclo' : w === 12 ? 'Semana 13 · Check-in' : undefined,
    });
  }

  // Generate monthly body measurements (4 checkpoints over 3 months)
  const bodyMeasurements: BodyMeasurementEntry[] = [0, 30, 60, 88].map((offset, idx) => {
    const date = addDaysToIso(startDateIso, offset);
    if (isUser3) {
      return {
        id: `mock-bm-${profileId}-${idx}`,
        date,
        waistCm: Math.round((89.5 - idx * 1.4) * 10) / 10,
        chestCm: Math.round((102.0 + idx * 0.6) * 10) / 10,
        armCm: Math.round((35.5 + idx * 0.4) * 10) / 10,
        thighCm: Math.round((57.0 + idx * 0.5) * 10) / 10,
      };
    }
    return {
      id: `mock-bm-${profileId}-${idx}`,
      date,
      waistCm: Math.round((73.0 - idx * 1.1) * 10) / 10,
      hipCm: Math.round((97.5 + idx * 0.5) * 10) / 10,
      armCm: Math.round((27.5 + idx * 0.3) * 10) / 10,
      thighCm: Math.round((55.0 + idx * 0.6) * 10) / 10,
    };
  });

  // Generate 90 days of workout history + manual rest days
  const workoutHistory: WorkoutSessionLog[] = [];
  const manualRestDays: string[] = [];
  const weeklyProgress: WeeklyProgressMap = createEmptyWeeklyProgress();
  const dailyTimeMetrics: DailyTimeMetricsMap = {};

  for (let d = 0; d < 90; d++) {
    const dateIso = addDaysToIso(startDateIso, d);
    if (dateIso > todayIso) break;

    const [y, m, dayNum] = dateIso.split('-').map(Number);
    const dateObj = new Date(y, m - 1, dayNum);
    const dayKey: DayKey = getDayKeyFromDate(dateObj);
    const routine = routineByDay[dayKey];
    const weekIdx = Math.floor(d / 7) + 1;
    const isCurrentWeek = dateIso >= currentWeekStart;
    const isToday = dateIso === todayIso;

    // Rest days: mark scheduled rest days, plus occasional skipped day (~10% chance)
    if (routine.category === 'rest') {
      manualRestDays.push(dateIso);
      continue;
    }

    // Simulate realistic adherence (~85-90%): skip occasional Friday or Tuesday in earlier weeks
    if (!isCurrentWeek && d % 17 === 4) {
      manualRestDays.push(dateIso);
      continue;
    }

    // Leave today as live/in-progress if it's a training day so user can see live tracking too!
    if (isToday) {
      continue;
    }

    const setsCount = weekIdx <= 2 ? PHASE_CONFIG.readaptation.setsCount : PHASE_CONFIG.complete.setsCount;
    const progressFactor = d / 90; // 0 -> 1 over 3 months

    if (routine.category === 'cardio') {
      const blocks = routine.cardioBlocks ?? [];
      const cardioMap: Record<string, boolean> = {};
      blocks.forEach((b) => {
        cardioMap[b.id] = true;
      });
      const durationMinutes = isUser3 ? 42 : 45;
      const activeCalories = isUser3 ? 340 : 295;

      workoutHistory.push({
        id: `mock-session-${profileId}-${dateIso}`,
        date: dateIso,
        dayKey,
        dayTitle: routine.title,
        weekNumber: weekIdx,
        warmupDone: false,
        exercises: [],
        cardioCompletedCount: blocks.length,
        postCardioDone: false,
        unit: 'kg',
        totalVolume: 0,
        durationMinutes,
        restMinutes: 4,
        activeCalories,
        restingUntilNextCalories: 1320,
        createdAt: `${dateIso}T19:15:00.000Z`,
      });

      if (isCurrentWeek) {
        weeklyProgress[dayKey] = {
          startedAt: `${dateIso}T18:30:00.000Z`,
          warmupDone: false,
          sets: {},
          cardio: cardioMap,
          collapsed: {},
        };
      }
      continue;
    }

    // Strength day
    const exercises = routine.exercises ?? [];
    const loggedExercises: CompletedExerciseLog[] = [];
    const daySetsMap: Record<string, SetPerformance[]> = {};
    const effortsMap: Record<string,'easy'|'solid'|'limit'> = {};
    let sessionVolume = 0;

    exercises.forEach((ex, exIdx) => {
      const startW = getBaseWeightForExercise(profileId, ex.id, ex.mechanic);
      const totalGain = ex.mechanic === 'compound' ? (isUser3 ? 17.5 : 12.5) : (isUser3 ? 7.5 : 5);
      const currentW = roundToHalf(startW + totalGain * progressFactor);
      const baseReps = parseMinReps(ex.reps);
      const reps = baseReps + (d % 3 === 0 ? 2 : d % 2 === 0 ? 1 : 0);

      const workingSets: SetPerformance[] = Array.from({ length: setsCount }, (_, sIdx) => ({
        done: true,
        weight: currentW,
        reps: sIdx === setsCount - 1 ? Math.max(baseReps, reps - 1) : reps,
      }));

      const exVolume = workingSets.reduce(
        (sum, s) => sum + (s.weight ?? 0) * (s.reps ?? 0),
        0
      );
      sessionVolume += exVolume;

      loggedExercises.push({
        exerciseId: ex.id,
        name: ex.name,
        sets: workingSets.map((s) => ({ weight: s.weight, reps: s.reps })),
        effort: exIdx % 3 === 0 ? 'limit' : 'solid',
        totalVolume: Math.round(exVolume),
      });

      daySetsMap[ex.id] = workingSets;
      effortsMap[ex.id] = exIdx % 3 === 0 ? 'limit' : 'solid';
    });

    const durationMinutes = isUser3 ? 58 + (d % 9) : 54 + (d % 8);
    const restMinutes = 18 + (d % 6);
    const activeCalories = Math.round((isUser3 ? 385 : 310) + (d % 45));

    workoutHistory.push({
      id: `mock-session-${profileId}-${dateIso}`,
      date: dateIso,
      dayKey,
      dayTitle: routine.title,
      weekNumber: weekIdx,
      warmupDone: true,
      exercises: loggedExercises,
      postCardioDone: d % 2 === 0,
      unit: 'kg',
      totalVolume: Math.round(sessionVolume),
      durationMinutes,
      restMinutes,
      activeCalories,
      restingUntilNextCalories: isUser3 ? 1480 : 1210,
      createdAt: `${dateIso}T19:40:00.000Z`,
    });

    if (isCurrentWeek) {
      weeklyProgress[dayKey] = {
        startedAt: `${dateIso}T18:35:00.000Z`,
        warmupDone: true,
        sets: daySetsMap,
        efforts: effortsMap,
        cardio: d % 2 === 0 ? {'post-cardio-done' : true } : {},
        collapsed: {},
      };
    }
  }

  // Add a live in-progress session for today if today is a training day
  const todayDayKey = getDayKeyFromDate(now);
  const todayRoutine = routineByDay[todayDayKey];
  if (todayRoutine.category === 'strength' && (todayRoutine.exercises?.length ?? 0) > 0) {
    const firstEx = todayRoutine.exercises![0];
    const startW = getBaseWeightForExercise(profileId, firstEx.id, firstEx.mechanic);
    const currentW = roundToHalf(startW + (firstEx.mechanic === 'compound' ? (isUser3 ? 17.5 : 12.5) : 7.5));
    const baseReps = parseMinReps(firstEx.reps);

    const liveDay: DayProgressState = createEmptyDayProgress();
    liveDay.startedAt = `${todayIso}T18:10:00.000Z`;
    liveDay.warmupDone = true;
    liveDay.sets[firstEx.id] = [
      { done: true, weight: currentW, reps: baseReps + 1 },
      { done: true, weight: currentW, reps: baseReps },
      { done: false, weight: currentW, reps: baseReps },
    ];
    weeklyProgress[todayDayKey] = liveDay;

    dailyTimeMetrics[`${todayIso}__${todayDayKey}`] = {
      date: todayIso,
      dayKey: todayDayKey,
      activeSeconds: 1140,
      restSeconds: 320,
      isRunning: false,
      lastTickAt: null,
      updatedAt: `${todayIso}T18:29:00.000Z`,
    };
  }

  // Sample machine notes
  const firstStrengthDay = weeklyRoutine.find((d) => d.category === 'strength');
  const firstExId = firstStrengthDay?.exercises?.[0]?.id;
  const exerciseNotes: ExerciseNotesMap = firstExId
    ? { [firstExId]: 'Asiento en punto 4 · controlar bajada 2s'}
    : {};

  const outgoingCheer: PartnerCheerNote = {
    id: `mock-cheer-${profileId}-${todayIso}`,
    fromProfileId: profileId,
    emoji: isUser3 ? '🔥' : '💪',
    message: isUser3 ? '¡Buen entreno hoy!' : '¡Vamos por esa semana 13!',
    dateIso: todayIso,
    createdAt: `${todayIso}T16:00:00.000Z`,
  };

  return {
    profileId,
    label,
    profile,
    bodyWeightEntries,
    bodyMeasurements,
    workoutHistory: workoutHistory.sort((a, b) => b.date.localeCompare(a.date)),
    weeklyProgress,
    manualRestDays,
    dailyTimeMetrics,
    exerciseNotes,
    exerciseOverrides: {},
    outgoingCheer,
    startDateIso,
    weekNumber: 13,
  };
}

export function createMockTestState(now: Date = new Date()): MockTestState {
  return {
    'perfil-1' : buildMockBundle('perfil-1','Usuario 3', now),
    'perfil-2' : buildMockBundle('perfil-2','Usuario 4', now),
  };
}
