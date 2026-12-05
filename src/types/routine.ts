export type DayKey = 'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom';

export type DayCategory = 'strength' | 'cardio' | 'rest';

export type TrainingPhase = 'readaptation' | 'complete';

export type ExerciseMediaMode = 'start' | 'end' | 'gif';

export type MuscleSlug =
  | 'trapezius'
  | 'upper-back'
  | 'lower-back'
  | 'chest'
  | 'biceps'
  | 'triceps'
  | 'forearm'
  | 'back-deltoids'
  | 'front-deltoids'
  | 'abs'
  | 'obliques'
  | 'adductor'
  | 'hamstring'
  | 'quadriceps'
  | 'abductors'
  | 'calves'
  | 'gluteal'
  | 'left-soleus'
  | 'right-soleus';

export type WeightUnit = 'kg' | 'lb';

export type BiologicalSex = 'male' | 'female';

export type FitnessGoalType =
  | 'lose_fat'
  | 'recomp'
  | 'gain_muscle'
  | 'maintain';

export interface SetPerformance {
  done: boolean;
  weight: number | null;
  reps: number | null;
}

export type SetTuple = [SetPerformance, SetPerformance, SetPerformance];

export interface ExerciseItem {
  id: string;
  dbId: string;
  name: string;
  target: string;
  reps: string;
  restSeconds: 90 | 150;
  cue: string;
  images: [string, string];
  gifPath: string;
  primaryMuscles: MuscleSlug[];
  secondaryMuscles: MuscleSlug[];
}

export interface CardioBlockItem {
  id: string;
  title: string;
  duration: string;
  description: string;
}

export interface RestGuidance {
  headline: string;
  summary: string;
  tips: Array<{
    title: string;
    detail: string;
  }>;
}

export interface DayRoutine {
  key: DayKey;
  jsDay: number;
  shortLabel: string;
  fullLabel: string;
  category: DayCategory;
  categoryLabel: string;
  title: string;
  subtitle: string;
  warmupNote?: string;
  exercises?: ExerciseItem[];
  cardioBlocks?: CardioBlockItem[];
  restGuidance?: RestGuidance;
}

export interface DayProgressState {
  /** ISO timestamp when first activity of the day was checked */
  startedAt?: string | null;
  /** Whether the pre-workout warmup was checked for this day */
  warmupDone: boolean;
  /** Map of exerciseId -> [set1, set2, set3] */
  sets: Record<string, SetTuple>;
  /** Map of cardioBlockId -> completed */
  cardio: Record<string, boolean>;
  /** Map of exerciseId -> manually collapsed state */
  collapsed: Record<string, boolean>;
}

export type WeeklyProgressMap = Record<DayKey, DayProgressState>;

export interface BodyWeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weight: number;
  note?: string;
}

export interface UserProfileSettings {
  unit: WeightUnit;
  goalType: FitnessGoalType;
  targetBodyWeight: number | null;
  weeklyWorkoutTarget: number;
  keepScreenAwake: boolean;
  age?: number | null;
  heightCm?: number | null;
  biologicalSex?: BiologicalSex | null;
}

export interface CompletedExerciseLog {
  exerciseId: string;
  name: string;
  sets: Array<{
    weight: number | null;
    reps: number | null;
  }>;
  totalVolume: number;
}

export interface WorkoutSessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  dayKey: DayKey;
  dayTitle: string;
  weekNumber: number;
  warmupDone: boolean;
  exercises: CompletedExerciseLog[];
  cardioCompletedCount?: number;
  totalVolume: number;
  durationMinutes?: number;
  activeCalories?: number;
  restingUntilNextCalories?: number;
  createdAt: string;
}

export type ExerciseNotesMap = Record<string, string>;
