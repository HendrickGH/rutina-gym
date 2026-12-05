import type { ExerciseItem, WeightUnit } from '../types/routine';
import type { ExerciseLastLog } from './storage';

export interface OverloadSuggestion {
  type: 'baseline' | 'increase_reps' | 'increase_weight';
  headline: string;
  detail: string;
  targetWeight: number | null;
  targetReps: number;
}

const ISOLATION_EXERCISE_IDS = new Set([
  'mar-cable-crossover',
  'mar-side-lateral-raise',
  'mar-face-pull',
  'mar-incline-dumbbell-curl',
  'mar-triceps-pushdown',
  'mar-hammer-curls',
  'jue-standing-calf-raises',
  'jue-cable-crunch',
  'sab-straight-arm-pulldown',
  'sab-preacher-curl',
  'sab-cable-rope-overhead-triceps-extension',
  'sab-seated-calf-raise',
  'sab-standing-cable-wood-chop',
]);

export function parseRepRange(repsText: string): { min: number; max: number } {
  const match = /(\d+)\s*[–-]\s*(\d+)/.exec(repsText);
  if (match) {
    const a = Number(match[1]);
    const b = Number(match[2]);
    return { min: Math.min(a, b), max: Math.max(a, b) };
  }
  const single = /(\d+)/.exec(repsText);
  if (single) {
    const val = Number(single[1]);
    return { min: val, max: val };
  }
  return { min: 10, max: 12 };
}

export function getWeightIncrement(exerciseId: string, unit: WeightUnit): number {
  const isIsolation = ISOLATION_EXERCISE_IDS.has(exerciseId);
  if (unit === 'lb') {
    return isIsolation ? 2.5 : 5;
  }
  return isIsolation ? 1.5 : 2.5;
}

/**
 * Double-progression algorithm:
 * 1. No prior log -> establish base weight inside the lower/mid rep range.
 * 2. All logged sets hit >= top of rep range with a valid weight -> increment weight
 *    and reset target reps to bottom of the range.
 * 3. Otherwise -> keep current working weight and aim for +1 rep on lagging sets.
 */
export function computeOverloadSuggestion(
  exercise: ExerciseItem,
  lastLog: ExerciseLastLog | null,
  activeSetsCount: number,
  unit: WeightUnit
): OverloadSuggestion {
  const { min: repMin, max: repMax } = parseRepRange(exercise.reps);

  if (!lastLog || lastLog.sets.length === 0) {
    return {
      type: 'baseline',
      headline: `Establece base en ${repMin}–${repMax} reps`,
      detail: 'Elige una carga exigente dejando 1–2 reps en reserva y regístrala hoy.',
      targetWeight: null,
      targetReps: repMin,
    };
  }

  const relevantSets = lastLog.sets.slice(0, activeSetsCount);
  const weights = relevantSets
    .map((s) => s.weight)
    .filter((w): w is number => w !== null && w > 0);
  const repsList = relevantSets
    .map((s) => s.reps)
    .filter((r): r is number => r !== null && r > 0);

  if (weights.length === 0 || repsList.length === 0) {
    return {
      type: 'baseline',
      headline: `Registra peso y ${repMin}–${repMax} reps`,
      detail: 'Completa peso y repeticiones en todas las series para calcular tu progresión.',
      targetWeight: weights[0] ?? null,
      targetReps: repMin,
    };
  }

  const workingWeight = Math.max(...weights);
  const allSetsAtWorkingWeight =
    relevantSets.length >= activeSetsCount &&
    relevantSets.every((s) => s.weight !== null && s.weight >= workingWeight);
  const allHitRepCeiling =
    relevantSets.length >= activeSetsCount &&
    relevantSets.every((s) => s.reps !== null && s.reps >= repMax);

  if (allSetsAtWorkingWeight && allHitRepCeiling) {
    const step = getWeightIncrement(exercise.id, unit);
    const nextWeight = Math.round((workingWeight + step) * 100) / 100;
    return {
      type: 'increase_weight',
      headline: `Subir carga: ${nextWeight} ${unit} × ${repMin} reps`,
      detail: `Lograste ${repMax}+ reps en las ${activeSetsCount} series con ${workingWeight} ${unit}. Toca subir +${step} ${unit}.`,
      targetWeight: nextWeight,
      targetReps: repMin,
    };
  }

  const minRepsAchieved = Math.min(...repsList);
  const nextReps = Math.min(repMax, Math.max(repMin, minRepsAchieved + 1));

  return {
    type: 'increase_reps',
    headline: `Subir reps: ${workingWeight} ${unit} × ${nextReps} reps`,
    detail: `Mantén ${workingWeight} ${unit} e intenta alcanzar ${nextReps} reps en todas tus series antes de subir peso.`,
    targetWeight: workingWeight,
    targetReps: nextReps,
  };
}
