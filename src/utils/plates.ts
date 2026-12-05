import type { WeightUnit } from '../types/routine';

export interface PlateCount {
  plate: number;
  count: number;
}

export interface PlateCalculationResult {
  barWeight: number;
  targetWeight: number;
  perSide: PlateCount[];
  achievedTotal: number;
  remainder: number;
}

const PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25];
const PLATES_LB = [45, 35, 25, 10, 5, 2.5];

export const PLATE_BAR_OPTIONS: Record<
  WeightUnit,
  Array<{ label: string; weight: number }>
> = {
  kg: [
    { label: 'Sin barra · 0 kg', weight: 0 },
    { label: 'Barra Z o corta · 10 kg', weight: 10 },
    { label: 'Barra técnica · 15 kg', weight: 15 },
    { label: 'Barra olímpica · 20 kg', weight: 20 },
  ],
  lb: [
    { label: 'Sin barra · 0 lb', weight: 0 },
    { label: 'Barra Z o corta · 25 lb', weight: 25 },
    { label: 'Barra técnica · 35 lb', weight: 35 },
    { label: 'Barra olímpica · 45 lb', weight: 45 },
  ],
};

const PLATE_EXERCISE_DEFAULT_BAR_KG: Record<string, number> = {
  Barbell_Hip_Thrust: 20,
  Hack_Squat: 0,
  Leg_Press: 0,
  Seated_Calf_Raise: 0,
  Standing_Calf_Raises: 0,
  Preacher_Curl: 10,
};

export function isPlateCalculableExercise(dbId: string): boolean {
  return dbId in PLATE_EXERCISE_DEFAULT_BAR_KG;
}

export function getDefaultBarWeight(dbId: string, unit: WeightUnit): number {
  const kgVal = PLATE_EXERCISE_DEFAULT_BAR_KG[dbId] ?? 20;
  if (unit === 'kg') return kgVal;
  if (kgVal === 0) return 0;
  if (kgVal === 10) return 25;
  return 45;
}

/**
 * Calculates optimal plates per side for a target weight and bar/sled load.
 */
export function calculatePlatesPerSide(
  targetWeight: number,
  unit: WeightUnit,
  barWeight: number = unit === 'lb' ? 45 : 20
): PlateCalculationResult {
  const safeTarget = Math.max(0, targetWeight);
  const safeBar = Math.max(0, barWeight);
  if (safeTarget <= safeBar) {
    return {
      barWeight: safeBar,
      targetWeight: safeTarget,
      perSide: [],
      achievedTotal: safeBar,
      remainder: Math.round((safeTarget - safeBar) * 100) / 100,
    };
  }

  const plates = unit === 'lb' ? PLATES_LB : PLATES_KG;
  let remainingPerSide = (safeTarget - safeBar) / 2;
  const perSide: PlateCount[] = [];
  let loadedPerSide = 0;

  for (const plate of plates) {
    const count = Math.floor((remainingPerSide + 1e-6) / plate);
    if (count > 0) {
      perSide.push({ plate, count });
      loadedPerSide += plate * count;
      remainingPerSide -= plate * count;
    }
  }

  const achievedTotal = Math.round((safeBar + loadedPerSide * 2) * 100) / 100;
  const remainder = Math.round((safeTarget - achievedTotal) * 100) / 100;

  return {
    barWeight: safeBar,
    targetWeight: safeTarget,
    perSide,
    achievedTotal,
    remainder,
  };
}
