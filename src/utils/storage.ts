import {
  PHASE_CONFIG,
  createEmptyDayProgress,
  createEmptyWeeklyProgress,
} from '../data/routine';
import type {
  BodyWeightEntry,
  DayKey,
  DayProgressState,
  DayRoutine,
  ExerciseNotesMap,
  SetPerformance,
  SetTuple,
  TrainingPhase,
  UserProfileSettings,
  WeeklyProgressMap,
  WorkoutSessionLog,
} from '../types/routine';
import { getStartOfIsoWeek, getTodayIsoDate } from './time';

const PROGRESS_STORAGE_KEY = 'rutina_gym_progress_v1';
const PROGRAM_START_STORAGE_KEY = 'rutina_gym_start_date_v1';
const PROFILE_STORAGE_KEY = 'rutina_gym_profile_v1';
const BODYWEIGHT_STORAGE_KEY = 'rutina_gym_bodyweight_v1';
const HISTORY_STORAGE_KEY = 'rutina_gym_history_v1';
const NOTES_STORAGE_KEY = 'rutina_gym_notes_v1';
const REST_DAYS_STORAGE_KEY = 'rutina_gym_rest_days_v1';

const VALID_DAY_KEYS: DayKey[] = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];

export function createEmptySetPerformance(): SetPerformance {
  return { done: false, weight: null, reps: null };
}

export function createEmptySetTuple(): SetTuple {
  return [
    createEmptySetPerformance(),
    createEmptySetPerformance(),
    createEmptySetPerformance(),
  ];
}

export function createDefaultProfileSettings(): UserProfileSettings {
  return {
    unit: 'kg',
    goalType: 'lose_fat',
    targetBodyWeight: null,
    weeklyWorkoutTarget: 5,
    keepScreenAwake: false,
    age: null,
    heightCm: 180,
    biologicalSex: 'male',
  };
}

function toLocalDateMidnight(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseLocalIsoDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(year, month, day);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

/**
 * Automatically detects the current training week and phase from localStorage.
 * Initializes program start date to 14 days ago (start of Week 3) when unset,
 * so Week 3 (3 active sets) is active immediately without asking the user.
 */
export function getAutoProgramContext(now: Date = new Date()): {
  weekNumber: number;
  phase: TrainingPhase;
  setsCount: number;
  startDateIso: string;
} {
  const today = toLocalDateMidnight(now);
  let startDate: Date | null = null;

  try {
    const saved = window.localStorage.getItem(PROGRAM_START_STORAGE_KEY);
    if (saved) {
      startDate = parseLocalIsoDate(saved);
    }
    if (!startDate) {
      startDate = new Date(today);
      startDate.setDate(today.getDate() - 14);
      window.localStorage.setItem(
        PROGRAM_START_STORAGE_KEY,
        getTodayIsoDate(startDate)
      );
    }
  } catch {
    startDate = new Date(today);
    startDate.setDate(today.getDate() - 14);
  }

  const diffDays = Math.max(
    0,
    Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
  );
  const weekNumber = Math.max(1, Math.floor(diffDays / 7) + 1);
  const phase: TrainingPhase = weekNumber >= 3 ? 'complete' : 'readaptation';
  const setsCount = PHASE_CONFIG[phase].setsCount;

  return {
    weekNumber,
    phase,
    setsCount,
    startDateIso: getTodayIsoDate(startDate),
  };
}

export function setProgramStartWeek(targetWeek: number, now: Date = new Date()): void {
  const clampedWeek = Math.max(1, Math.min(52, Math.floor(targetWeek)));
  const today = toLocalDateMidnight(now);
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - (clampedWeek - 1) * 7);
  try {
    window.localStorage.setItem(
      PROGRAM_START_STORAGE_KEY,
      getTodayIsoDate(startDate)
    );
  } catch {
    // Ignore storage errors
  }
}

function normalizeFiniteNumber(val: unknown): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
    return null;
  }
  return Math.round(val * 100) / 100;
}

function normalizeSetItem(raw: unknown): SetPerformance {
  if (typeof raw === 'boolean') {
    return { done: raw, weight: null, reps: null };
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    return {
      done: Boolean(obj.done),
      weight: normalizeFiniteNumber(obj.weight),
      reps:
        typeof obj.reps === 'number' && Number.isFinite(obj.reps) && obj.reps >= 0
          ? Math.round(obj.reps)
          : null,
    };
  }
  return createEmptySetPerformance();
}

function normalizeSetTuple(raw: unknown): SetTuple {
  if (!Array.isArray(raw)) {
    return createEmptySetTuple();
  }
  return [
    normalizeSetItem(raw[0]),
    normalizeSetItem(raw[1]),
    normalizeSetItem(raw[2]),
  ];
}

function normalizeDayProgress(raw: unknown): DayProgressState {
  const empty = createEmptyDayProgress();
  if (!raw || typeof raw !== 'object') {
    return empty;
  }

  const record = raw as Record<string, unknown>;
  const startedAt = typeof record.startedAt === 'string' ? record.startedAt : null;
  const warmupDone = Boolean(record.warmupDone);
  const sets: Record<string, SetTuple> = {};
  const cardio: Record<string, boolean> = {};
  const collapsed: Record<string, boolean> = {};

  if (record.sets && typeof record.sets === 'object') {
    for (const [key, value] of Object.entries(record.sets as Record<string, unknown>)) {
      sets[key] = normalizeSetTuple(value);
    }
  }

  if (record.cardio && typeof record.cardio === 'object') {
    for (const [key, value] of Object.entries(record.cardio as Record<string, unknown>)) {
      cardio[key] = Boolean(value);
    }
  }

  if (record.collapsed && typeof record.collapsed === 'object') {
    for (const [key, value] of Object.entries(record.collapsed as Record<string, unknown>)) {
      collapsed[key] = Boolean(value);
    }
  }

  return { startedAt, warmupDone, sets, cardio, collapsed };
}

export function loadWeeklyProgress(): WeeklyProgressMap {
  const base = createEmptyWeeklyProgress();
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return base;
    for (const dayKey of VALID_DAY_KEYS) {
      if (parsed[dayKey]) {
        base[dayKey] = normalizeDayProgress(parsed[dayKey]);
      }
    }
  } catch {
    return base;
  }
  return base;
}

export function saveWeeklyProgress(progress: WeeklyProgressMap): void {
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota/security errors
  }
}

export function loadProfileSettings(): UserProfileSettings {
  const defaults = createDefaultProfileSettings();
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<UserProfileSettings>;
    if (!parsed || typeof parsed !== 'object') return defaults;
    return {
      unit: parsed.unit === 'lb' ? 'lb' : 'kg',
      goalType:
        parsed.goalType === 'lose_fat' ||
        parsed.goalType === 'recomp' ||
        parsed.goalType === 'gain_muscle' ||
        parsed.goalType === 'maintain'
          ? parsed.goalType
          : defaults.goalType,
      targetBodyWeight: normalizeFiniteNumber(parsed.targetBodyWeight),
      weeklyWorkoutTarget:
        typeof parsed.weeklyWorkoutTarget === 'number' &&
        parsed.weeklyWorkoutTarget >= 1 &&
        parsed.weeklyWorkoutTarget <= 7
          ? Math.round(parsed.weeklyWorkoutTarget)
          : defaults.weeklyWorkoutTarget,
      keepScreenAwake: Boolean(parsed.keepScreenAwake),
      age:
        typeof parsed.age === 'number' && parsed.age >= 12 && parsed.age <= 100
          ? Math.round(parsed.age)
          : null,
      heightCm:
        typeof parsed.heightCm === 'number' &&
        parsed.heightCm >= 100 &&
        parsed.heightCm <= 240
          ? Math.round(parsed.heightCm)
          : 180,
      biologicalSex:
        parsed.biologicalSex === 'male' || parsed.biologicalSex === 'female'
          ? parsed.biologicalSex
          : 'male',
    };
  } catch {
    return defaults;
  }
}

export function saveProfileSettings(profile: UserProfileSettings): void {
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

export function loadBodyWeightEntries(): BodyWeightEntry[] {
  try {
    const raw = window.localStorage.getItem(BODYWEIGHT_STORAGE_KEY);
    if (!raw) {
      const initial: BodyWeightEntry[] = [
        {
          id: 'initial-120',
          date: getTodayIsoDate(),
          weight: 120,
          note: 'Peso inicial',
        },
      ];
      window.localStorage.setItem(BODYWEIGHT_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed
      .filter(
        (item): item is BodyWeightEntry =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.date === 'string' &&
          typeof item.weight === 'number' &&
          Number.isFinite(item.weight) &&
          item.weight > 0
      )
      .sort((a, b) => a.date.localeCompare(b.date));

    if (cleaned.length === 0) {
      const initial: BodyWeightEntry[] = [
        {
          id: 'initial-120',
          date: getTodayIsoDate(),
          weight: 120,
          note: 'Peso inicial',
        },
      ];
      window.localStorage.setItem(BODYWEIGHT_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return cleaned;
  } catch {
    return [
      {
        id: 'initial-120',
        date: getTodayIsoDate(),
        weight: 120,
        note: 'Peso inicial',
      },
    ];
  }
}

export function saveBodyWeightEntries(entries: BodyWeightEntry[]): void {
  try {
    window.localStorage.setItem(BODYWEIGHT_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage errors
  }
}

export function loadWorkoutHistory(): WorkoutSessionLog[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is WorkoutSessionLog =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.date === 'string' &&
          typeof item.dayKey === 'string' &&
          Array.isArray(item.exercises)
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export function saveWorkoutHistory(history: WorkoutSessionLog[]): void {
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage errors
  }
}

export function loadExerciseNotes(): ExerciseNotesMap {
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: ExerciseNotesMap = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof val === 'string' && val.trim().length > 0) {
        clean[key] = val;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveExerciseNotes(notes: ExerciseNotesMap): void {
  try {
    window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // Ignore storage errors
  }
}

export function loadManualRestDays(): string[] {
  try {
    const raw = window.localStorage.getItem(REST_DAYS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is string =>
        typeof item === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item)
    );
  } catch {
    return [];
  }
}

export function saveManualRestDays(dates: string[]): void {
  try {
    window.localStorage.setItem(REST_DAYS_STORAGE_KEY, JSON.stringify(dates));
  } catch {
    // Ignore storage errors
  }
}

export function isExerciseCompleted(
  sets: SetTuple | undefined,
  activeSetsCount: number
): boolean {
  if (!sets) return false;
  for (let i = 0; i < activeSetsCount; i += 1) {
    if (!sets[i]?.done) {
      return false;
    }
  }
  return true;
}

export function calculateExerciseVolume(
  sets: SetTuple | undefined,
  activeSetsCount: number
): number {
  if (!sets) return 0;
  let total = 0;
  for (let i = 0; i < activeSetsCount; i += 1) {
    const s = sets[i];
    if (s?.done && s.weight !== null && s.reps !== null) {
      total += s.weight * s.reps;
    }
  }
  return Math.round(total);
}

export interface DayCompletionStats {
  completedCount: number;
  totalCount: number;
  completedSetsCount: number;
  percentage: number;
  hasAnyCheck: boolean;
  isFullyCompleted: boolean;
  totalVolume: number;
}

export function getDayStats(
  day: DayRoutine,
  dayProgress: DayProgressState,
  phase: TrainingPhase
): DayCompletionStats {
  const activeSetsCount = PHASE_CONFIG[phase].setsCount;

  if (day.category === 'strength' && day.exercises) {
    const totalCount = day.exercises.length;
    let completedCount = 0;
    let completedSetsCount = 0;
    let hasAnyCheck = dayProgress.warmupDone;
    let totalVolume = 0;

    for (const exercise of day.exercises) {
      const tuple = dayProgress.sets[exercise.id];
      if (tuple) {
        for (let i = 0; i < activeSetsCount; i += 1) {
          const item = tuple[i];
          if (item?.done) {
            hasAnyCheck = true;
            completedSetsCount += 1;
            if (item.weight !== null && item.reps !== null) {
              totalVolume += item.weight * item.reps;
            }
          } else if (item?.weight !== null || item?.reps !== null) {
            hasAnyCheck = true;
          }
        }
      }
      if (isExerciseCompleted(tuple, activeSetsCount)) {
        completedCount += 1;
      }
    }

    const percentage =
      totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    return {
      completedCount,
      totalCount,
      completedSetsCount,
      percentage,
      hasAnyCheck,
      isFullyCompleted: totalCount > 0 && completedCount === totalCount,
      totalVolume: Math.round(totalVolume),
    };
  }

  if (day.category === 'cardio' && day.cardioBlocks) {
    const totalCount = day.cardioBlocks.length;
    let completedCount = 0;

    for (const block of day.cardioBlocks) {
      if (dayProgress.cardio[block.id]) {
        completedCount += 1;
      }
    }

    const percentage =
      totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    return {
      completedCount,
      totalCount,
      completedSetsCount: completedCount,
      percentage,
      hasAnyCheck: completedCount > 0,
      isFullyCompleted: totalCount > 0 && completedCount === totalCount,
      totalVolume: 0,
    };
  }

  return {
    completedCount: 0,
    totalCount: 0,
    completedSetsCount: 0,
    percentage: 0,
    hasAnyCheck: false,
    isFullyCompleted: false,
    totalVolume: 0,
  };
}

export interface ExerciseLastLog {
  date: string;
  sets: Array<{ weight: number | null; reps: number | null }>;
}

export function getLastExercisePerformance(
  exerciseId: string,
  history: WorkoutSessionLog[]
): ExerciseLastLog | null {
  for (const session of history) {
    const match = session.exercises.find((ex) => ex.exerciseId === exerciseId);
    if (match && match.sets.length > 0) {
      return {
        date: session.date,
        sets: match.sets,
      };
    }
  }
  return null;
}

export interface ExercisePersonalRecord {
  maxWeight: number | null;
  bestVolume: number;
  bestEstimated1RM: number;
}

export function getExercisePersonalRecord(
  exerciseId: string,
  history: WorkoutSessionLog[]
): ExercisePersonalRecord {
  let maxWeight: number | null = null;
  let bestVolume = 0;
  let bestEstimated1RM = 0;

  for (const session of history) {
    const match = session.exercises.find((ex) => ex.exerciseId === exerciseId);
    if (!match) continue;
    if (match.totalVolume > bestVolume) {
      bestVolume = match.totalVolume;
    }
    for (const setItem of match.sets) {
      if (setItem.weight !== null) {
        if (maxWeight === null || setItem.weight > maxWeight) {
          maxWeight = setItem.weight;
        }
        if (setItem.reps !== null && setItem.reps > 0) {
          const e1rm = setItem.weight * (1 + setItem.reps / 30);
          if (e1rm > bestEstimated1RM) {
            bestEstimated1RM = Math.round(e1rm * 10) / 10;
          }
        }
      }
    }
  }

  return { maxWeight, bestVolume, bestEstimated1RM };
}

export function getCurrentWeekSessionCount(
  history: WorkoutSessionLog[],
  now: Date = new Date()
): number {
  const weekStart = getStartOfIsoWeek(now);
  const uniqueDates = new Set<string>();
  for (const session of history) {
    if (session.date >= weekStart) {
      uniqueDates.add(`${session.date}:${session.dayKey}`);
    }
  }
  return uniqueDates.size;
}

export function getLocalStorageUsageBytes(): number {
  try {
    let bytes = 0;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith('rutina_gym_')) continue;
      const v = window.localStorage.getItem(k) ?? '';
      bytes += (k.length + v.length) * 2;
    }
    return bytes;
  } catch {
    return 0;
  }
}

export interface FullBackupPayload {
  version: 1;
  exportedAt: string;
  programStartDate: string | null;
  profile: UserProfileSettings;
  bodyWeight: BodyWeightEntry[];
  history: WorkoutSessionLog[];
  notes: ExerciseNotesMap;
  weeklyProgress: WeeklyProgressMap;
  restDays?: string[];
}

export function createFullBackupPayload(params: {
  profile: UserProfileSettings;
  bodyWeight: BodyWeightEntry[];
  history: WorkoutSessionLog[];
  notes: ExerciseNotesMap;
  weeklyProgress: WeeklyProgressMap;
  restDays: string[];
}): FullBackupPayload {
  let programStartDate: string | null = null;
  try {
    programStartDate = window.localStorage.getItem(PROGRAM_START_STORAGE_KEY);
  } catch {
    programStartDate = null;
  }
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    programStartDate,
    ...params,
  };
}

export function parseAndValidateBackup(rawText: string): FullBackupPayload | null {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
      return null;
    }
    if (
      typeof parsed.programStartDate === 'string' &&
      parseLocalIsoDate(parsed.programStartDate)
    ) {
      window.localStorage.setItem(
        PROGRAM_START_STORAGE_KEY,
        parsed.programStartDate
      );
    }

    const weeklyProgress = createEmptyWeeklyProgress();
    if (parsed.weeklyProgress && typeof parsed.weeklyProgress === 'object') {
      const wp = parsed.weeklyProgress as Record<string, unknown>;
      for (const dayKey of VALID_DAY_KEYS) {
        if (wp[dayKey]) {
          weeklyProgress[dayKey] = normalizeDayProgress(wp[dayKey]);
        }
      }
    }

    const profileDefaults = createDefaultProfileSettings();
    const rawProfile =
      parsed.profile && typeof parsed.profile === 'object'
        ? (parsed.profile as Partial<UserProfileSettings>)
        : {};
    const profile: UserProfileSettings = {
      unit: rawProfile.unit === 'lb' ? 'lb' : 'kg',
      goalType:
        rawProfile.goalType === 'lose_fat' ||
        rawProfile.goalType === 'recomp' ||
        rawProfile.goalType === 'gain_muscle' ||
        rawProfile.goalType === 'maintain'
          ? rawProfile.goalType
          : profileDefaults.goalType,
      targetBodyWeight: normalizeFiniteNumber(rawProfile.targetBodyWeight),
      weeklyWorkoutTarget:
        typeof rawProfile.weeklyWorkoutTarget === 'number' &&
        rawProfile.weeklyWorkoutTarget >= 1 &&
        rawProfile.weeklyWorkoutTarget <= 7
          ? Math.round(rawProfile.weeklyWorkoutTarget)
          : profileDefaults.weeklyWorkoutTarget,
      keepScreenAwake: Boolean(rawProfile.keepScreenAwake),
      age:
        typeof rawProfile.age === 'number' &&
        rawProfile.age >= 12 &&
        rawProfile.age <= 100
          ? Math.round(rawProfile.age)
          : null,
      heightCm:
        typeof rawProfile.heightCm === 'number' &&
        rawProfile.heightCm >= 100 &&
        rawProfile.heightCm <= 240
          ? Math.round(rawProfile.heightCm)
          : null,
      biologicalSex:
        rawProfile.biologicalSex === 'male' ||
        rawProfile.biologicalSex === 'female'
          ? rawProfile.biologicalSex
          : null,
    };

    const bodyWeight: BodyWeightEntry[] = Array.isArray(parsed.bodyWeight)
      ? parsed.bodyWeight
          .filter(
            (item): item is BodyWeightEntry =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              typeof item.date === 'string' &&
              typeof item.weight === 'number' &&
              Number.isFinite(item.weight) &&
              item.weight > 0
          )
          .sort((a, b) => a.date.localeCompare(b.date))
      : [];

    const history: WorkoutSessionLog[] = Array.isArray(parsed.history)
      ? parsed.history
          .filter(
            (item): item is WorkoutSessionLog =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              typeof item.date === 'string' &&
              typeof item.dayKey === 'string' &&
              Array.isArray(item.exercises)
          )
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      : [];

    const notes: ExerciseNotesMap = {};
    if (parsed.notes && typeof parsed.notes === 'object') {
      for (const [k, v] of Object.entries(parsed.notes as Record<string, unknown>)) {
        if (typeof v === 'string' && v.trim().length > 0) {
          notes[k] = v;
        }
      }
    }

    const restDays = Array.isArray(parsed.restDays)
      ? parsed.restDays.filter(
          (item): item is string =>
            typeof item === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item)
        )
      : [];

    return {
      version: 1,
      exportedAt:
        typeof parsed.exportedAt === 'string'
          ? parsed.exportedAt
          : new Date().toISOString(),
      programStartDate:
        typeof parsed.programStartDate === 'string'
          ? parsed.programStartDate
          : null,
      profile,
      bodyWeight,
      history,
      notes,
      weeklyProgress,
      restDays,
    };
  } catch {
    return null;
  }
}
