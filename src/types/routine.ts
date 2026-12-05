export type ProfileId = 'perfil-1' | 'perfil-2';

export type DayKey = 'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom';

export type DayCategory = 'strength' | 'cardio' | 'rest';

export type TrainingPhase = 'readaptation' | 'complete';

export type ExerciseMediaMode = 'start' | 'end' | 'gif';

export type ExerciseMechanic = 'compound' | 'isolation';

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

export type ExerciseEffort = 'easy' | 'solid' | 'limit';

export type RestSecondsOption = 60 | 90 | 120 | 150;

export type FitnessGoalType =
  | 'lose_fat'
  | 'recomp'
  | 'gain_muscle'
  | 'maintain';

export interface SetPerformance {
  done: boolean;
  weight: number | null;
  reps: number | null;
  isWarmup?: boolean;
}

export type SetTuple = SetPerformance[];

export interface ExerciseItem {
  id: string;
  dbId: string;
  name: string;
  mechanic: ExerciseMechanic;
  target: string;
  reps: string;
  restSeconds: RestSecondsOption;
  cue: string;
  images: [string, string];
  gifPath: string;
  primaryMuscles: MuscleSlug[];
  secondaryMuscles: MuscleSlug[];
}

export interface ExerciseOverride {
  reps?: string;
  restSeconds?: RestSecondsOption;
  targetSets?: number;
}

export type ExerciseOverridesMap = Record<string, ExerciseOverride>;

export interface MediaExampleItem {
  id: string;
  label: string;
  detail: string;
  gifPath: string;
}

export interface CardioBlockItem {
  id: string;
  title: string;
  duration: string;
  description: string;
  examples?: MediaExampleItem[];
}

export interface RestGuidance {
  headline: string;
  summary: string;
  tips: Array<{
    title: string;
    detail: string;
  }>;
}

export interface OptionalPostCardioNote {
  id: string;
  title: string;
  note: string;
  examples?: MediaExampleItem[];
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
  warmupExamples?: MediaExampleItem[];
  exercises?: ExerciseItem[];
  optionalPostCardio?: OptionalPostCardioNote;
  cooldownNote?: string;
  cooldownExamples?: MediaExampleItem[];
  cardioBlocks?: CardioBlockItem[];
  restGuidance?: RestGuidance;
}

export interface DayProgressState {
  /** ISO timestamp when first activity of the day was checked */
  startedAt?: string | null;
  /** Whether the pre-workout warmup was checked for this day */
  warmupDone: boolean;
  /** Map of exerciseId -> list of sets (dynamic length; compatible with legacy 3-tuples) */
  sets: Record<string, SetPerformance[]>;
  /** Explicit working-set target overrides for this day */
  setCounts?: Record<string, number>;
  /** Perceived effort (RIR) selected per exercise */
  efforts?: Record<string, ExerciseEffort>;
  /** Temporary exercise substitutions for this day (baseExerciseId -> targetExerciseId) */
  swaps?: Record<string, string>;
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

export interface BodyMeasurementEntry {
  id: string;
  date: string; // YYYY-MM-DD
  waistCm?: number | null;
  hipCm?: number | null;
  chestCm?: number | null;
  armCm?: number | null;
  thighCm?: number | null;
  note?: string;
}

export interface PartnerCheerNote {
  id: string;
  fromProfileId: ProfileId;
  emoji: string;
  message: string;
  dateIso: string; // YYYY-MM-DD
  createdAt: string;
}

export interface UserProfileSettings {
  unit: WeightUnit;
  goalType: FitnessGoalType;
  targetBodyWeight: number | null;
  weeklyWorkoutTarget: number;
  keepScreenAwake: boolean;
  autoStartRestTimer?: boolean;
  autoStartRoutineTimer?: boolean;
  autoCollapseCompleted?: boolean;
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
    isWarmup?: boolean;
  }>;
  effort?: ExerciseEffort;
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
  postCardioDone?: boolean;
  unit?: WeightUnit;
  totalVolume: number;
  durationMinutes?: number;
  restMinutes?: number;
  activeCalories?: number;
  restingUntilNextCalories?: number;
  createdAt: string;
}

export interface DailyTimeMetrics {
  date: string; // YYYY-MM-DD
  dayKey: DayKey;
  activeSeconds: number;
  restSeconds: number;
  isRunning: boolean;
  lastTickAt?: string | null;
  updatedAt: string;
}

export type DailyTimeMetricsMap = Record<string, DailyTimeMetrics>;

export type ExerciseNotesMap = Record<string, string>;
