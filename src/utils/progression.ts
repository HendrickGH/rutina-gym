import { ALL_EXERCISES_BY_ID } from '../data/routine';
import type { ExerciseItem, WeightUnit } from '../types/routine';
import type { ExerciseLastLog } from './storage';

export interface OverloadSuggestion {
  type: 'baseline' | 'increase_reps' | 'increase_weight' | 'consolidate' | 'deload';
  headline: string;
  detail: string;
  targetWeight: number | null;
  targetReps: number;
}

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

/**
 * Returns the standard progressive-overload weight jump for an exercise
 * based on whether it is compound or isolation.
 */
export function getWeightIncrement(
  exerciseOrId: Pick<ExerciseItem, 'mechanic'> | string,
  unit: WeightUnit
): number {
  const mechanic =
    typeof exerciseOrId === 'string'
      ? ALL_EXERCISES_BY_ID[exerciseOrId]?.mechanic
      : exerciseOrId.mechanic;
  const isIsolation = mechanic === 'isolation';
  if (unit === 'lb') {
    return isIsolation ? 2.5 : 5;
  }
  return isIsolation ? 1.5 : 2.5;
}

export function roundToGymStep(weight: number, unit: WeightUnit): number {
  const step = unit === 'lb' ? 2.5 : 1.25;
  return Math.max(step, Math.round(weight / step) * step);
}

/**
 * Double-progression algorithm with effort/RIR awareness:
 * 1. No prior log -> establish base weight inside the lower/mid rep range.
 * 2. 3 stalled sessions at RIR 0 -> suggest a ~10% deload to clear fatigue.
 * 3. All logged sets hit >= top of rep range -> increment weight (or consolidate
 *    one more session if last session was RIR 0 / at the limit).
 * 4. Otherwise -> keep current working weight and aim for +1 rep on lagging sets.
 */
export function computeOverloadSuggestion(
  exercise: ExerciseItem,
  lastLog: ExerciseLastLog | null,
  activeSetsCount: number,
  unit: WeightUnit,
  recentLogs: ExerciseLastLog[] = []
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

  if (recentLogs.length >= 3) {
    const [l0, l1, l2] = recentLogs;
    const maxW = (log: ExerciseLastLog) =>
      Math.max(0, ...log.sets.map((s) => s.weight ?? 0));
    const sameWeight = maxW(l0) > 0 && maxW(l0) === maxW(l1) && maxW(l1) === maxW(l2);
    const stalledVolume = l0.totalVolume <= l2.totalVolume;
    if (sameWeight && stalledVolume && l0.effort === 'limit') {
      const deloadWeight = roundToGymStep(workingWeight * 0.9, unit);
      return {
        type: 'deload',
        headline: `Descarga sugerida: ${deloadWeight} ${unit} × ${repMin} reps`,
        detail: `Llevas 3 sesiones estancado en ${workingWeight} ${unit} al límite en RIR 0. Baja ~10% hoy para recuperar técnica y fuerza.`,
        targetWeight: deloadWeight,
        targetReps: repMin,
      };
    }
  }

  const allSetsAtWorkingWeight =
    relevantSets.length >= activeSetsCount &&
    relevantSets.every((s) => s.weight !== null && s.weight >= workingWeight);
  const allHitRepCeiling =
    relevantSets.length >= activeSetsCount &&
    relevantSets.every((s) => s.reps !== null && s.reps >= repMax);

  if (allSetsAtWorkingWeight && allHitRepCeiling) {
    if (lastLog.effort === 'limit') {
      return {
        type: 'consolidate',
        headline: `Consolidar: ${workingWeight} ${unit} × ${repMax} reps`,
        detail: `Alcanzaste ${repMax} reps pero al límite en RIR 0. Repite ${workingWeight} ${unit} con mejor margen antes de subir peso.`,
        targetWeight: workingWeight,
        targetReps: repMax,
      };
    }

    const step = getWeightIncrement(exercise, unit);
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
