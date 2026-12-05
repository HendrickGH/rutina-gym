import { ALL_EXERCISES_BY_ID } from '../data/routine';
import type {
  DayProgressState,
  DayRoutine,
  ExerciseItem,
  ExerciseOverridesMap,
} from '../types/routine';

/**
 * Curated biomechanical alternatives using verified exercises already cached
 * in the offline media manifest so swaps always work offline without broken images.
 */
const ALTERNATIVE_DB_IDS: Record<string, string[]> = {
  Incline_Dumbbell_Press: ['Machine_Bench_Press', 'Cable_Crossover'],
  Machine_Bench_Press: ['Incline_Dumbbell_Press', 'Cable_Crossover'],
  Cable_Crossover: ['Machine_Bench_Press', 'Incline_Dumbbell_Press'],
  'Wide-Grip_Lat_Pulldown' : ['Seated_Cable_Rows', 'Dumbbell_Incline_Row'],
  Seated_Cable_Rows: ['Dumbbell_Incline_Row', 'Wide-Grip_Lat_Pulldown'],
  Dumbbell_Incline_Row: ['Seated_Cable_Rows', 'Wide-Grip_Lat_Pulldown'],
  Side_Lateral_Raise: ['Dumbbell_Shoulder_Press', 'Face_Pull'],
  Dumbbell_Shoulder_Press: ['Side_Lateral_Raise', 'Incline_Dumbbell_Press'],
  Face_Pull: ['Seated_Cable_Rows', 'Side_Lateral_Raise'],
  Incline_Dumbbell_Curl: ['Hammer_Curls'],
  Hammer_Curls: ['Incline_Dumbbell_Curl'],
  Triceps_Pushdown: ['Cable_Rope_Overhead_Triceps_Extension'],
  Cable_Rope_Overhead_Triceps_Extension: ['Triceps_Pushdown'],
  Leg_Press: ['Hack_Squat', 'Dumbbell_Rear_Lunge', 'Barbell_Hip_Thrust'],
  Hack_Squat: ['Leg_Press', 'Dumbbell_Rear_Lunge'],
  Dumbbell_Rear_Lunge: ['Leg_Press', 'Hack_Squat'],
  Leg_Extensions: ['Leg_Press', 'Hack_Squat'],
  Seated_Leg_Curl: ['Stiff-Legged_Dumbbell_Deadlift'],
  'Stiff-Legged_Dumbbell_Deadlift' : ['Seated_Leg_Curl', 'Barbell_Hip_Thrust'],
  Barbell_Hip_Thrust: ['One-Legged_Cable_Kickback', 'Dumbbell_Rear_Lunge', 'Leg_Press'],
  'One-Legged_Cable_Kickback' : ['Barbell_Hip_Thrust', 'Thigh_Abductor'],
  Thigh_Adductor: ['Leg_Press'],
  Thigh_Abductor: ['One-Legged_Cable_Kickback'],
  Standing_Calf_Raises: ['Seated_Calf_Raise'],
  Seated_Calf_Raise: ['Standing_Calf_Raises'],
  Cable_Crunch: ['Standing_Cable_Wood_Chop'],
  Standing_Cable_Wood_Chop: ['Cable_Crunch'],
};

const UNIQUE_BY_DB_ID: Record<string, ExerciseItem> = Object.values(
  ALL_EXERCISES_BY_ID
).reduce(
  (acc, item) => {
    if (!acc[item.dbId]) {
      acc[item.dbId] = item;
    }
    return acc;
  },
  {} as Record<string, ExerciseItem>
);

export function getSwapAlternatives(exercise: ExerciseItem): ExerciseItem[] {
  const candidates = ALTERNATIVE_DB_IDS[exercise.dbId] ?? [];
  const results: ExerciseItem[] = [];
  for (const dbId of candidates) {
    const match = UNIQUE_BY_DB_ID[dbId];
    if (match && match.dbId !== exercise.dbId) {
      results.push(match);
    }
  }
  return results;
}

export function resolveExerciseWithOverrides(
  baseExercise: ExerciseItem,
  dayProgress: DayProgressState,
  overrides: ExerciseOverridesMap
): {
  baseExercise: ExerciseItem;
  activeExercise: ExerciseItem;
  isSwapped: boolean;
} {
  const swappedId = dayProgress.swaps?.[baseExercise.id];
  const swappedTarget = swappedId ? ALL_EXERCISES_BY_ID[swappedId] : undefined;
  const resolved = swappedTarget ?? baseExercise;
  const override = overrides[resolved.id];

  const activeExercise: ExerciseItem = override
    ? {
        ...resolved,
        reps: override.reps ?? resolved.reps,
        restSeconds: override.restSeconds ?? resolved.restSeconds,
      }
    : resolved;

  return {
    baseExercise,
    activeExercise,
    isSwapped: Boolean(swappedTarget && swappedTarget.id !== baseExercise.id),
  };
}

export function getEffectiveDayExercises(
  day: DayRoutine,
  dayProgress: DayProgressState,
  overrides: ExerciseOverridesMap
) {
  if (day.category !== 'strength' || !day.exercises) return [];
  return day.exercises.map((ex) =>
    resolveExerciseWithOverrides(ex, dayProgress, overrides)
  );
}
