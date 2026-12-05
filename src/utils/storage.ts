import {
  PHASE_CONFIG,
  createEmptyDayProgress,
  createEmptyWeeklyProgress,
} from '../data/routine';
import type {
  BodyMeasurementEntry,
  BodyWeightEntry,
  DailyTimeMetrics,
  DailyTimeMetricsMap,
  DayKey,
  DayProgressState,
  DayRoutine,
  ExerciseEffort,
  ExerciseNotesMap,
  ExerciseOverridesMap,
  PartnerCheerNote,
  ProfileId,
  RestSecondsOption,
  SetPerformance,
  SetTuple,
  TrainingPhase,
  UserProfileSettings,
  WeeklyProgressMap,
  WeightUnit,
  WorkoutSessionLog,
} from '../types/routine';
import { convertWeight } from './calories';
import {
  getLocalIsoFromTimestamp,
  getStartOfIsoWeek,
  getTodayIsoDate,
} from './time';

const LEGACY_KEYS = {
  progress: 'rutina_gym_progress_v1',
  startDate: 'rutina_gym_start_date_v1',
  profile: 'rutina_gym_profile_v1',
  bodyweight: 'rutina_gym_bodyweight_v1',
  history: 'rutina_gym_history_v1',
  notes: 'rutina_gym_notes_v1',
  restDays: 'rutina_gym_rest_days_v1',
  dailyTimeMetrics: 'rutina_gym_daily_time_metrics_v1',
} as const;

const ACTIVE_PROFILE_STORAGE_KEY = 'rutina_gym_active_profile_v1';
const LEGACY_MIGRATED_FLAG_KEY = 'rutina_gym_legacy_migrated_v1';
const WEEK1_INIT_FLAG_KEY = 'rutina_gym_week1_init_v1';
const DISMISSED_CHEERS_STORAGE_KEY = 'rutina_gym_dismissed_cheers_v1';

type ProfileStorageSlot =
  | keyof typeof LEGACY_KEYS
  | 'progressWeek'
  | 'bwSeeded'
  | 'overrides'
  | 'measurements'
  | 'cheer';

function getProfileStorageKey(profileId: ProfileId, slot: ProfileStorageSlot): string {
  switch (slot) {
    case 'progress':
      return `rutina_gym_${profileId}_progress_v1`;
    case 'progressWeek':
      return `rutina_gym_${profileId}_progress_week_v1`;
    case 'startDate':
      return `rutina_gym_${profileId}_start_date_v1`;
    case 'profile':
      return `rutina_gym_${profileId}_profile_v1`;
    case 'bodyweight':
      return `rutina_gym_${profileId}_bodyweight_v1`;
    case 'bwSeeded':
      return `rutina_gym_${profileId}_bw_seeded_v1`;
    case 'history':
      return `rutina_gym_${profileId}_history_v1`;
    case 'notes':
      return `rutina_gym_${profileId}_notes_v1`;
    case 'restDays':
      return `rutina_gym_${profileId}_rest_days_v1`;
    case 'dailyTimeMetrics':
      return `rutina_gym_${profileId}_dailyTimeMetrics_v1`;
    case 'overrides':
      return `rutina_gym_${profileId}_overrides_v1`;
    case 'measurements':
      return `rutina_gym_${profileId}_measurements_v1`;
    case 'cheer':
      return `rutina_gym_${profileId}_cheer_v1`;
  }
}

const VALID_DAY_KEYS: DayKey[] = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];

export function isValidProfileId(val: unknown): val is ProfileId {
  return val === 'perfil-1' || val === 'perfil-2';
}

/**
 * Safely migrates any pre-existing un-namespaced localStorage keys into `perfil-1`
 * so existing user progress, notes, weights, and history are preserved intact.
 */
export function migrateLegacyStorageToPerfil1(): void {
  if (typeof window === 'undefined') return;
  try {
    const slots: Array<keyof typeof LEGACY_KEYS> = [
      'progress',
      'startDate',
      'profile',
      'bodyweight',
      'history',
      'notes',
      'restDays',
      'dailyTimeMetrics',
    ];

    for (const slot of slots) {
      const legacyKey = LEGACY_KEYS[slot];
      const targetKey = getProfileStorageKey('perfil-1', slot);
      const legacyValue = window.localStorage.getItem(legacyKey);
      if (legacyValue !== null && window.localStorage.getItem(targetKey) === null) {
        window.localStorage.setItem(targetKey, legacyValue);
        if (window.localStorage.getItem(targetKey) === legacyValue) {
          window.localStorage.removeItem(legacyKey);
        }
      } else if (
        legacyValue !== null &&
        window.localStorage.getItem(targetKey) !== null &&
        window.localStorage.getItem(LEGACY_MIGRATED_FLAG_KEY) === '1'
      ) {
        window.localStorage.removeItem(legacyKey);
      }
    }

    window.localStorage.setItem(LEGACY_MIGRATED_FLAG_KEY, '1');
  } catch {
    // Ignore storage quota or security errors
  }
}

export function hasSelectedProfile(): boolean {
  migrateLegacyStorageToPerfil1();
  try {
    const raw = window.localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY);
    return isValidProfileId(raw);
  } catch {
    return false;
  }
}

export function loadActiveProfileId(): ProfileId {
  migrateLegacyStorageToPerfil1();
  try {
    const raw = window.localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY);
    return isValidProfileId(raw) ? raw : 'perfil-1';
  } catch {
    return 'perfil-1';
  }
}

export function ensureWeek1StartForFreshProfiles(): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.localStorage.getItem(WEEK1_INIT_FLAG_KEY) === '1') return;
    const todayIso = getTodayIsoDate(toLocalDateMidnight(new Date()));
    for (const pid of ['perfil-1', 'perfil-2'] as const) {
      const historyRaw = window.localStorage.getItem(
        getProfileStorageKey(pid, 'history')
      );
      let hasHistory = false;
      if (historyRaw) {
        try {
          const parsed = JSON.parse(historyRaw);
          hasHistory = Array.isArray(parsed) && parsed.length > 0;
        } catch {
          hasHistory = false;
        }
      }
      if (!hasHistory) {
        window.localStorage.setItem(
          getProfileStorageKey(pid, 'startDate'),
          todayIso
        );
      }
    }
    window.localStorage.setItem(WEEK1_INIT_FLAG_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

export function saveActiveProfileId(profileId: ProfileId): void {
  try {
    window.localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, profileId);
  } catch {
    // Ignore storage errors
  }
}

export function createEmptySetPerformance(): SetPerformance {
  return { done: false, weight: null, reps: null };
}

export function createEmptySetTuple(length: number = 3): SetTuple {
  return Array.from({ length: Math.max(1, length) }, () =>
    createEmptySetPerformance()
  );
}

export function createDefaultProfileSettings(
  profileId: ProfileId = 'perfil-1'
): UserProfileSettings {
  if (profileId === 'perfil-2') {
    return {
      unit: 'kg',
      goalType: 'recomp',
      targetBodyWeight: null,
      weeklyWorkoutTarget: 5,
      keepScreenAwake: false,
      autoStartRestTimer: true,
      autoStartRoutineTimer: true,
      autoCollapseCompleted: false,
      age: null,
      heightCm: 165,
      biologicalSex: 'female',
    };
  }

  return {
    unit: 'kg',
    goalType: 'lose_fat',
    targetBodyWeight: null,
    weeklyWorkoutTarget: 5,
    keepScreenAwake: false,
    autoStartRestTimer: true,
    autoStartRoutineTimer: true,
    autoCollapseCompleted: false,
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
 * Initializes program start date to today (start of Week 1, 2 sets) when unset,
 * advancing automatically to Week 3 (3 active sets) after 14 days.
 */
export function getAutoProgramContext(
  profileId: ProfileId = 'perfil-1',
  now: Date = new Date()
): {
  weekNumber: number;
  phase: TrainingPhase;
  setsCount: number;
  startDateIso: string;
} {
  ensureWeek1StartForFreshProfiles();
  const startKey = getProfileStorageKey(profileId, 'startDate');
  const today = toLocalDateMidnight(now);
  let startDate: Date | null = null;

  try {
    const saved = window.localStorage.getItem(startKey);
    if (saved) {
      startDate = parseLocalIsoDate(saved);
    }
    if (!startDate) {
      startDate = new Date(today);
      window.localStorage.setItem(startKey, getTodayIsoDate(startDate));
    }
  } catch {
    startDate = new Date(today);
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

export function setProgramStartWeek(
  targetWeek: number,
  profileId: ProfileId = 'perfil-1',
  now: Date = new Date()
): void {
  const clampedWeek = Math.max(1, Math.min(52, Math.floor(targetWeek)));
  const today = toLocalDateMidnight(now);
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - (clampedWeek - 1) * 7);
  try {
    window.localStorage.setItem(
      getProfileStorageKey(profileId, 'startDate'),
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
    const item: SetPerformance = {
      done: Boolean(obj.done),
      weight: normalizeFiniteNumber(obj.weight),
      reps:
        typeof obj.reps === 'number' && Number.isFinite(obj.reps) && obj.reps >= 0
          ? Math.round(obj.reps)
          : null,
    };
    if (obj.isWarmup === true) {
      item.isWarmup = true;
    }
    return item;
  }
  return createEmptySetPerformance();
}

function normalizeSetList(raw: unknown): SetPerformance[] {
  if (!Array.isArray(raw)) {
    return createEmptySetTuple(2);
  }
  return raw.slice(0, 12).map((item) => normalizeSetItem(item));
}

function isValidEffort(val: unknown): val is ExerciseEffort {
  return val === 'easy' || val === 'solid' || val === 'limit';
}

function normalizeDayProgress(raw: unknown): DayProgressState {
  const empty = createEmptyDayProgress();
  if (!raw || typeof raw !== 'object') {
    return empty;
  }

  const record = raw as Record<string, unknown>;
  const startedAt = typeof record.startedAt === 'string' ? record.startedAt : null;
  const warmupDone = Boolean(record.warmupDone);
  const sets: Record<string, SetPerformance[]> = {};
  const setCounts: Record<string, number> = {};
  const efforts: Record<string, ExerciseEffort> = {};
  const swaps: Record<string, string> = {};
  const cardio: Record<string, boolean> = {};
  const collapsed: Record<string, boolean> = {};

  if (record.sets && typeof record.sets === 'object') {
    for (const [key, value] of Object.entries(record.sets as Record<string, unknown>)) {
      sets[key] = normalizeSetList(value);
    }
  }

  if (record.setCounts && typeof record.setCounts === 'object') {
    for (const [key, value] of Object.entries(record.setCounts as Record<string, unknown>)) {
      if (typeof value === 'number' && Number.isFinite(value) && value >= 1 && value <= 8) {
        setCounts[key] = Math.round(value);
      }
    }
  }

  if (record.efforts && typeof record.efforts === 'object') {
    for (const [key, value] of Object.entries(record.efforts as Record<string, unknown>)) {
      if (isValidEffort(value)) {
        efforts[key] = value;
      }
    }
  }

  if (record.swaps && typeof record.swaps === 'object') {
    for (const [key, value] of Object.entries(record.swaps as Record<string, unknown>)) {
      if (typeof value === 'string' && value.trim().length > 0) {
        swaps[key] = value;
      }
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

  return { startedAt, warmupDone, sets, setCounts, efforts, swaps, cardio, collapsed };
}

export function loadProgressWeekKey(
  profileId: ProfileId = 'perfil-1'
): string | null {
  try {
    const raw = window.localStorage.getItem(
      getProfileStorageKey(profileId, 'progressWeek')
    );
    return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function saveProgressWeekKey(
  weekKey: string,
  profileId: ProfileId = 'perfil-1'
): void {
  try {
    window.localStorage.setItem(
      getProfileStorageKey(profileId, 'progressWeek'),
      weekKey
    );
  } catch {
    // Ignore storage errors
  }
}

function getLatestStartedIsoInProgress(progress: WeeklyProgressMap): string | null {
  let latest: string | null = null;
  for (const dayKey of VALID_DAY_KEYS) {
    const datePart = getLocalIsoFromTimestamp(progress[dayKey]?.startedAt);
    if (datePart && (!latest || datePart > latest)) {
      latest = datePart;
    }
  }
  return latest;
}

export function loadWeeklyProgress(
  profileId: ProfileId = 'perfil-1',
  now: Date = new Date()
): WeeklyProgressMap {
  const base = createEmptyWeeklyProgress();
  const currentWeekStart = getStartOfIsoWeek(now);
  try {
    const storedWeekKey = loadProgressWeekKey(profileId);
    if (storedWeekKey && storedWeekKey !== currentWeekStart) {
      saveWeeklyProgress(base, profileId);
      saveProgressWeekKey(currentWeekStart, profileId);
      return base;
    }

    const raw = window.localStorage.getItem(
      getProfileStorageKey(profileId, 'progress')
    );
    if (!raw) {
      saveProgressWeekKey(currentWeekStart, profileId);
      return base;
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return base;
    for (const dayKey of VALID_DAY_KEYS) {
      if (parsed[dayKey]) {
        base[dayKey] = normalizeDayProgress(parsed[dayKey]);
      }
    }

    if (!storedWeekKey) {
      const latestStarted = getLatestStartedIsoInProgress(base);
      if (latestStarted && latestStarted < currentWeekStart) {
        const empty = createEmptyWeeklyProgress();
        saveWeeklyProgress(empty, profileId);
        saveProgressWeekKey(currentWeekStart, profileId);
        return empty;
      }
      saveProgressWeekKey(currentWeekStart, profileId);
    }
  } catch {
    return base;
  }
  return base;
}

export function saveWeeklyProgress(
  progress: WeeklyProgressMap,
  profileId: ProfileId = 'perfil-1'
): void {
  try {
    window.localStorage.setItem(
      getProfileStorageKey(profileId, 'progress'),
      JSON.stringify(progress)
    );
  } catch {
    // Ignore storage quota/security errors
  }
}

export function loadProfileSettings(
  profileId: ProfileId = 'perfil-1'
): UserProfileSettings {
  const defaults = createDefaultProfileSettings(profileId);
  try {
    const raw = window.localStorage.getItem(
      getProfileStorageKey(profileId, 'profile')
    );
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
      autoStartRestTimer:
        typeof parsed.autoStartRestTimer === 'boolean'
          ? parsed.autoStartRestTimer
          : defaults.autoStartRestTimer,
      autoStartRoutineTimer:
        typeof parsed.autoStartRoutineTimer === 'boolean'
          ? parsed.autoStartRoutineTimer
          : defaults.autoStartRoutineTimer,
      autoCollapseCompleted:
        typeof parsed.autoCollapseCompleted === 'boolean'
          ? parsed.autoCollapseCompleted
          : defaults.autoCollapseCompleted,
      age:
        typeof parsed.age === 'number' && parsed.age >= 12 && parsed.age <= 100
          ? Math.round(parsed.age)
          : null,
      heightCm:
        typeof parsed.heightCm === 'number' &&
        parsed.heightCm >= 100 &&
        parsed.heightCm <= 240
          ? Math.round(parsed.heightCm)
          : defaults.heightCm,
      biologicalSex:
        parsed.biologicalSex === 'male' || parsed.biologicalSex === 'female'
          ? parsed.biologicalSex
          : defaults.biologicalSex,
    };
  } catch {
    return defaults;
  }
}

export function saveProfileSettings(
  profile: UserProfileSettings,
  profileId: ProfileId = 'perfil-1'
): void {
  try {
    window.localStorage.setItem(
      getProfileStorageKey(profileId, 'profile'),
      JSON.stringify(profile)
    );
  } catch {
    // Ignore storage errors
  }
}

export function loadBodyWeightEntries(
  profileId: ProfileId = 'perfil-1'
): BodyWeightEntry[] {
  const storageKey = getProfileStorageKey(profileId, 'bodyweight');
  const seededKey = getProfileStorageKey(profileId, 'bwSeeded');
  const getInitialFallback = (): BodyWeightEntry[] => {
    if (profileId !== 'perfil-1') return [];
    return [
      {
        id: 'initial-120',
        date: getTodayIsoDate(),
        weight: 120,
        note: 'Peso inicial',
      },
    ];
  };

  try {
    const raw = window.localStorage.getItem(storageKey);
    const alreadySeeded = window.localStorage.getItem(seededKey) === '1';

    if (raw === null) {
      if (alreadySeeded) return [];
      const initial = getInitialFallback();
      if (initial.length > 0) {
        window.localStorage.setItem(storageKey, JSON.stringify(initial));
      }
      window.localStorage.setItem(seededKey, '1');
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

    if (!alreadySeeded) {
      window.localStorage.setItem(seededKey, '1');
    }
    return cleaned;
  } catch {
    return [];
  }
}

export function saveBodyWeightEntries(
  entries: BodyWeightEntry[],
  profileId: ProfileId = 'perfil-1'
): void {
  try {
    window.localStorage.setItem(
      getProfileStorageKey(profileId, 'bodyweight'),
      JSON.stringify(entries)
    );
  } catch {
    // Ignore storage errors
  }
}

export function loadWorkoutHistory(
  profileId: ProfileId = 'perfil-1'
): WorkoutSessionLog[] {
  try {
    const raw = window.localStorage.getItem(
      getProfileStorageKey(profileId, 'history')
    );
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
      .map((item) => ({
        ...item,
        createdAt:
          typeof item.createdAt === 'string'
            ? item.createdAt
            : `${item.date}T12:00:00.000Z`,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export function saveWorkoutHistory(
  history: WorkoutSessionLog[],
  profileId: ProfileId = 'perfil-1'
): void {
  try {
    window.localStorage.setItem(
      getProfileStorageKey(profileId, 'history'),
      JSON.stringify(history)
    );
  } catch {
    // Ignore storage errors
  }
}

export function loadExerciseNotes(
  profileId: ProfileId = 'perfil-1'
): ExerciseNotesMap {
  try {
    const raw = window.localStorage.getItem(
      getProfileStorageKey(profileId, 'notes')
    );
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

export function saveExerciseNotes(
  notes: ExerciseNotesMap,
  profileId: ProfileId = 'perfil-1'
): void {
  try {
    window.localStorage.setItem(
      getProfileStorageKey(profileId, 'notes'),
      JSON.stringify(notes)
    );
  } catch {
    // Ignore storage errors
  }
}

export function loadManualRestDays(
  profileId: ProfileId = 'perfil-1'
): string[] {
  try {
    const raw = window.localStorage.getItem(
      getProfileStorageKey(profileId, 'restDays')
    );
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

export function saveManualRestDays(
  dates: string[],
  profileId: ProfileId = 'perfil-1'
): void {
  try {
    window.localStorage.setItem(
      getProfileStorageKey(profileId, 'restDays'),
      JSON.stringify(dates)
    );
  } catch {
    // Ignore storage errors
  }
}

export interface SplitSetSlot {
  set: SetPerformance;
  storageIndex: number | null;
}

export function getTargetWorkingSetsCount(
  exerciseId: string,
  dayProgress: DayProgressState,
  defaultSetsCount: number,
  overrides?: ExerciseOverridesMap
): number {
  const raw =
    dayProgress.setCounts?.[exerciseId] ??
    overrides?.[exerciseId]?.targetSets ??
    defaultSetsCount;
  return Math.max(1, Math.min(8, Math.round(raw)));
}

function isSetTouched(setItem: SetPerformance): boolean {
  return setItem.done || setItem.weight !== null || setItem.reps !== null;
}

export function splitExerciseSets(
  rawSets: SetPerformance[] | undefined,
  targetWorkingSets: number
): {
  warmupSets: SplitSetSlot[];
  workingSets: SplitSetSlot[];
} {
  const list = rawSets ?? [];
  const warmupSets: SplitSetSlot[] = [];
  const workingRaw: SplitSetSlot[] = [];

  list.forEach((set, idx) => {
    if (set.isWarmup) {
      warmupSets.push({ set, storageIndex: idx });
    } else {
      workingRaw.push({ set, storageIndex: idx });
    }
  });

  let lastTouchedIdx = -1;
  for (let i = 0; i < workingRaw.length; i += 1) {
    if (isSetTouched(workingRaw[i].set)) {
      lastTouchedIdx = i;
    }
  }

  const totalWorking = Math.max(targetWorkingSets, lastTouchedIdx + 1);
  const workingSets: SplitSetSlot[] = [];
  for (let i = 0; i < totalWorking; i += 1) {
    if (i < workingRaw.length) {
      workingSets.push(workingRaw[i]);
    } else {
      workingSets.push({
        set: createEmptySetPerformance(),
        storageIndex: null,
      });
    }
  }

  return { warmupSets, workingSets };
}

export function isExerciseCompleted(
  sets: SetPerformance[] | undefined,
  activeSetsCount: number
): boolean {
  if (!sets) return false;
  let doneWorking = 0;
  for (const s of sets) {
    if (!s.isWarmup && s.done) {
      doneWorking += 1;
    }
  }
  return doneWorking >= Math.max(1, activeSetsCount);
}

export function calculateExerciseVolume(
  sets: SetPerformance[] | undefined,
  _activeSetsCount?: number
): number {
  if (!sets) return 0;
  let total = 0;
  for (const s of sets) {
    if (!s?.isWarmup && s?.done && s.weight !== null && s.reps !== null) {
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
  phase: TrainingPhase,
  overrides?: ExerciseOverridesMap
): DayCompletionStats {
  const defaultSetsCount = PHASE_CONFIG[phase].setsCount;

  if (day.category === 'strength' && day.exercises) {
    const totalCount = day.exercises.length;
    let completedCount = 0;
    let completedSetsCount = 0;
    let hasAnyCheck =
      dayProgress.warmupDone ||
      Boolean(
        day.optionalPostCardio && dayProgress.cardio[day.optionalPostCardio.id]
      );
    let totalVolume = 0;

    for (const exercise of day.exercises) {
      const effectiveId = dayProgress.swaps?.[exercise.id] ?? exercise.id;
      const sets = dayProgress.sets[effectiveId];
      const targetSets = getTargetWorkingSetsCount(
        effectiveId,
        dayProgress,
        defaultSetsCount,
        overrides
      );

      if (sets) {
        for (const item of sets) {
          if (item.isWarmup) {
            if (isSetTouched(item)) hasAnyCheck = true;
            continue;
          }
          if (item.done) {
            hasAnyCheck = true;
            completedSetsCount += 1;
            if (item.weight !== null && item.reps !== null) {
              totalVolume += item.weight * item.reps;
            }
          } else if (item.weight !== null || item.reps !== null) {
            hasAnyCheck = true;
          }
        }
      }

      if (isExerciseCompleted(sets, targetSets)) {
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
  effort?: ExerciseEffort;
  totalVolume: number;
}

export interface ExerciseHistoryQueryOptions {
  excludeDateIso?: string;
  excludeDayKey?: DayKey;
  targetUnit?: WeightUnit;
}

function shouldExcludeSession(
  session: WorkoutSessionLog,
  options?: ExerciseHistoryQueryOptions
): boolean {
  if (!options?.excludeDateIso) return false;
  if (session.date !== options.excludeDateIso) return false;
  if (!options.excludeDayKey) return true;
  return session.dayKey === options.excludeDayKey;
}

function normalizeLoggedWeight(
  weight: number | null,
  sessionUnit: WeightUnit | undefined,
  targetUnit: WeightUnit | undefined
): number | null {
  if (weight === null) return null;
  if (!sessionUnit || !targetUnit || sessionUnit === targetUnit) return weight;
  return convertWeight(weight, sessionUnit, targetUnit, 1);
}

export function getRecentExercisePerformances(
  exerciseId: string,
  history: WorkoutSessionLog[],
  limit: number = 3,
  options?: ExerciseHistoryQueryOptions
): ExerciseLastLog[] {
  const results: ExerciseLastLog[] = [];
  for (const session of history) {
    if (shouldExcludeSession(session, options)) continue;
    const match = session.exercises.find((ex) => ex.exerciseId === exerciseId);
    if (!match) continue;
    const workingSets = match.sets
      .filter((s) => !s.isWarmup)
      .map((s) => ({
        weight: normalizeLoggedWeight(s.weight, session.unit, options?.targetUnit),
        reps: s.reps,
      }));
    if (workingSets.length === 0) continue;
    const vol = workingSets.reduce(
      (acc, s) => acc + (s.weight !== null && s.reps !== null ? s.weight * s.reps : 0),
      0
    );
    results.push({
      date: session.date,
      sets: workingSets,
      effort: match.effort,
      totalVolume: Math.round(vol),
    });
    if (results.length >= limit) break;
  }
  return results;
}

export function getLastExercisePerformance(
  exerciseId: string,
  history: WorkoutSessionLog[],
  options?: ExerciseHistoryQueryOptions
): ExerciseLastLog | null {
  return getRecentExercisePerformances(exerciseId, history, 1, options)[0] ?? null;
}

export interface ExercisePersonalRecord {
  maxWeight: number | null;
  bestVolume: number;
  bestEstimated1RM: number;
}

export function getExercisePersonalRecord(
  exerciseId: string,
  history: WorkoutSessionLog[],
  options?: ExerciseHistoryQueryOptions
): ExercisePersonalRecord {
  let maxWeight: number | null = null;
  let bestVolume = 0;
  let bestEstimated1RM = 0;

  for (const session of history) {
    if (shouldExcludeSession(session, options)) continue;
    const match = session.exercises.find((ex) => ex.exerciseId === exerciseId);
    if (!match) continue;
    let sessionVolume = 0;
    for (const setItem of match.sets) {
      if (setItem.isWarmup) continue;
      const w = normalizeLoggedWeight(
        setItem.weight,
        session.unit,
        options?.targetUnit
      );
      if (w !== null) {
        if (maxWeight === null || w > maxWeight) {
          maxWeight = w;
        }
        if (setItem.reps !== null && setItem.reps > 0) {
          sessionVolume += w * setItem.reps;
          const e1rm = w * (1 + setItem.reps / 30);
          if (e1rm > bestEstimated1RM) {
            bestEstimated1RM = Math.round(e1rm * 10) / 10;
          }
        }
      }
    }
    if (Math.round(sessionVolume) > bestVolume) {
      bestVolume = Math.round(sessionVolume);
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
  profileId?: ProfileId;
  exportedAt: string;
  programStartDate: string | null;
  progressWeekKey?: string | null;
  profile: UserProfileSettings;
  bodyWeight: BodyWeightEntry[];
  history: WorkoutSessionLog[];
  notes: ExerciseNotesMap;
  weeklyProgress: WeeklyProgressMap;
  restDays?: string[];
  dailyTimeMetrics?: DailyTimeMetricsMap;
  overrides?: ExerciseOverridesMap;
  bodyMeasurements?: BodyMeasurementEntry[];
  outgoingCheer?: PartnerCheerNote | null;
}

const VALID_REST_SECONDS = new Set<RestSecondsOption>([60, 90, 120, 150]);

export function loadExerciseOverrides(
  profileId: ProfileId = 'perfil-1'
): ExerciseOverridesMap {
  try {
    const raw = window.localStorage.getItem(
      getProfileStorageKey(profileId, 'overrides')
    );
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    return normalizeExerciseOverrides(parsed);
  } catch {
    return {};
  }
}

export function saveExerciseOverrides(
  overrides: ExerciseOverridesMap,
  profileId: ProfileId = 'perfil-1'
): void {
  try {
    window.localStorage.setItem(
      getProfileStorageKey(profileId, 'overrides'),
      JSON.stringify(overrides)
    );
  } catch {
    // Ignore storage errors
  }
}

function normalizeExerciseOverrides(
  raw: Record<string, unknown>
): ExerciseOverridesMap {
  const result: ExerciseOverridesMap = {};
  for (const [exId, val] of Object.entries(raw)) {
    if (!val || typeof val !== 'object') continue;
    const obj = val as Record<string, unknown>;
    const clean: ExerciseOverridesMap[string] = {};
    if (typeof obj.reps === 'string' && obj.reps.trim()) {
      clean.reps = obj.reps.trim().slice(0, 20);
    }
    if (
      typeof obj.restSeconds === 'number' &&
      VALID_REST_SECONDS.has(obj.restSeconds as RestSecondsOption)
    ) {
      clean.restSeconds = obj.restSeconds as RestSecondsOption;
    }
    if (
      typeof obj.targetSets === 'number' &&
      Number.isFinite(obj.targetSets) &&
      obj.targetSets >= 1 &&
      obj.targetSets <= 8
    ) {
      clean.targetSets = Math.round(obj.targetSets);
    }
    if (Object.keys(clean).length > 0) {
      result[exId] = clean;
    }
  }
  return result;
}

export function loadBodyMeasurements(
  profileId: ProfileId = 'perfil-1'
): BodyMeasurementEntry[] {
  try {
    const raw = window.localStorage.getItem(
      getProfileStorageKey(profileId, 'measurements')
    );
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return normalizeBodyMeasurements(parsed);
  } catch {
    return [];
  }
}

export function saveBodyMeasurements(
  entries: BodyMeasurementEntry[],
  profileId: ProfileId = 'perfil-1'
): void {
  try {
    window.localStorage.setItem(
      getProfileStorageKey(profileId, 'measurements'),
      JSON.stringify(entries)
    );
  } catch {
    // Ignore storage errors
  }
}

function normalizeBodyMeasurements(raw: unknown[]): BodyMeasurementEntry[] {
  return raw
    .filter(
      (item): item is BodyMeasurementEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as BodyMeasurementEntry).id === 'string' &&
        typeof (item as BodyMeasurementEntry).date === 'string'
    )
    .map((item) => ({
      id: item.id,
      date: item.date,
      waistCm: normalizeFiniteNumber(item.waistCm),
      hipCm: normalizeFiniteNumber(item.hipCm),
      chestCm: normalizeFiniteNumber(item.chestCm),
      armCm: normalizeFiniteNumber(item.armCm),
      thighCm: normalizeFiniteNumber(item.thighCm),
      note: typeof item.note === 'string' && item.note.trim() ? item.note.trim() : undefined,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function normalizePartnerCheer(raw: unknown): PartnerCheerNote | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Partial<PartnerCheerNote>;
  if (
    typeof c.id !== 'string' ||
    !isValidProfileId(c.fromProfileId) ||
    typeof c.emoji !== 'string' ||
    typeof c.message !== 'string' ||
    typeof c.dateIso !== 'string' ||
    typeof c.createdAt !== 'string'
  ) {
    return null;
  }
  return {
    id: c.id,
    fromProfileId: c.fromProfileId,
    emoji: c.emoji.slice(0, 8),
    message: c.message.slice(0, 140),
    dateIso: c.dateIso,
    createdAt: c.createdAt,
  };
}

export function loadPartnerCheer(
  profileId: ProfileId = 'perfil-1'
): PartnerCheerNote | null {
  try {
    const raw = window.localStorage.getItem(
      getProfileStorageKey(profileId, 'cheer')
    );
    if (!raw) return null;
    return normalizePartnerCheer(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function savePartnerCheer(
  cheer: PartnerCheerNote | null,
  profileId: ProfileId = 'perfil-1'
): void {
  try {
    const key = getProfileStorageKey(profileId, 'cheer');
    if (!cheer) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(cheer));
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadDismissedCheerIds(): string[] {
  try {
    const raw = window.localStorage.getItem(DISMISSED_CHEERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').slice(-30)
      : [];
  } catch {
    return [];
  }
}

export function dismissCheerId(cheerId: string): string[] {
  const existing = loadDismissedCheerIds();
  if (existing.includes(cheerId)) return existing;
  const next = [...existing, cheerId].slice(-30);
  try {
    window.localStorage.setItem(
      DISMISSED_CHEERS_STORAGE_KEY,
      JSON.stringify(next)
    );
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function getDailyTimeMetricKey(date: string, dayKey: DayKey): string {
  return `${date}:${dayKey}`;
}

export function loadDailyTimeMetrics(
  profileId: ProfileId = 'perfil-1'
): DailyTimeMetricsMap {
  try {
    const raw = window.localStorage.getItem(
      getProfileStorageKey(profileId, 'dailyTimeMetrics')
    );
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const result: DailyTimeMetricsMap = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (!value || typeof value !== 'object') continue;
      const item = value as Partial<DailyTimeMetrics>;
      if (
        typeof item.date === 'string' &&
        typeof item.dayKey === 'string' &&
        VALID_DAY_KEYS.includes(item.dayKey as DayKey)
      ) {
        result[key] = {
          date: item.date,
          dayKey: item.dayKey as DayKey,
          activeSeconds:
            typeof item.activeSeconds === 'number' && Number.isFinite(item.activeSeconds)
              ? Math.max(0, Math.floor(item.activeSeconds))
              : 0,
          restSeconds:
            typeof item.restSeconds === 'number' && Number.isFinite(item.restSeconds)
              ? Math.max(0, Math.floor(item.restSeconds))
              : 0,
          isRunning: Boolean(item.isRunning),
          lastTickAt: typeof item.lastTickAt === 'string' ? item.lastTickAt : null,
          updatedAt:
            typeof item.updatedAt === 'string'
              ? item.updatedAt
              : new Date().toISOString(),
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveDailyTimeMetrics(
  metrics: DailyTimeMetricsMap,
  profileId: ProfileId = 'perfil-1'
): void {
  try {
    window.localStorage.setItem(
      getProfileStorageKey(profileId, 'dailyTimeMetrics'),
      JSON.stringify(metrics)
    );
  } catch {
    // Ignore storage errors
  }
}

export function createFullBackupPayload(params: {
  profileId?: ProfileId;
  profile: UserProfileSettings;
  bodyWeight: BodyWeightEntry[];
  history: WorkoutSessionLog[];
  notes: ExerciseNotesMap;
  weeklyProgress: WeeklyProgressMap;
  restDays: string[];
  dailyTimeMetrics?: DailyTimeMetricsMap;
  progressWeekKey?: string | null;
  overrides?: ExerciseOverridesMap;
  bodyMeasurements?: BodyMeasurementEntry[];
  outgoingCheer?: PartnerCheerNote | null;
}): FullBackupPayload {
  const targetProfileId: ProfileId = params.profileId ?? 'perfil-1';
  let programStartDate: string | null = null;
  let progressWeekKey = params.progressWeekKey ?? null;
  try {
    programStartDate = window.localStorage.getItem(
      getProfileStorageKey(targetProfileId, 'startDate')
    );
    if (!progressWeekKey) {
      progressWeekKey = loadProgressWeekKey(targetProfileId);
    }
  } catch {
    programStartDate = null;
  }
  return {
    version: 1,
    profileId: targetProfileId,
    exportedAt: new Date().toISOString(),
    programStartDate,
    progressWeekKey: progressWeekKey ?? getStartOfIsoWeek(),
    profile: params.profile,
    bodyWeight: params.bodyWeight,
    history: params.history,
    notes: params.notes,
    weeklyProgress: params.weeklyProgress,
    restDays: params.restDays,
    dailyTimeMetrics: params.dailyTimeMetrics,
    overrides: params.overrides,
    bodyMeasurements: params.bodyMeasurements,
    outgoingCheer: params.outgoingCheer ?? null,
  };
}

export function buildStoredBackupPayloadForProfile(
  profileId: ProfileId
): FullBackupPayload {
  return createFullBackupPayload({
    profileId,
    profile: loadProfileSettings(profileId),
    bodyWeight: loadBodyWeightEntries(profileId),
    history: loadWorkoutHistory(profileId),
    notes: loadExerciseNotes(profileId),
    weeklyProgress: loadWeeklyProgress(profileId),
    restDays: loadManualRestDays(profileId),
    dailyTimeMetrics: loadDailyTimeMetrics(profileId),
    progressWeekKey: loadProgressWeekKey(profileId),
    overrides: loadExerciseOverrides(profileId),
    bodyMeasurements: loadBodyMeasurements(profileId),
    outgoingCheer: loadPartnerCheer(profileId),
  });
}

export function applyBackupPayloadToProfile(
  payload: FullBackupPayload,
  targetProfileId: ProfileId
): void {
  try {
    if (
      typeof payload.programStartDate === 'string' &&
      parseLocalIsoDate(payload.programStartDate)
    ) {
      window.localStorage.setItem(
        getProfileStorageKey(targetProfileId, 'startDate'),
        payload.programStartDate
      );
    }
    if (payload.progressWeekKey) {
      saveProgressWeekKey(payload.progressWeekKey, targetProfileId);
    }
    window.localStorage.setItem(
      getProfileStorageKey(targetProfileId, 'bwSeeded'),
      '1'
    );
  } catch {
    // Ignore storage errors
  }

  saveProfileSettings(payload.profile, targetProfileId);
  saveBodyWeightEntries(payload.bodyWeight, targetProfileId);
  saveWorkoutHistory(payload.history, targetProfileId);
  saveExerciseNotes(payload.notes, targetProfileId);
  saveWeeklyProgress(payload.weeklyProgress, targetProfileId);
  saveManualRestDays(payload.restDays ?? [], targetProfileId);
  if (payload.dailyTimeMetrics) {
    saveDailyTimeMetrics(payload.dailyTimeMetrics, targetProfileId);
  }
  if (payload.overrides) {
    saveExerciseOverrides(payload.overrides, targetProfileId);
  }
  if (payload.bodyMeasurements) {
    saveBodyMeasurements(payload.bodyMeasurements, targetProfileId);
  }
  if (payload.outgoingCheer !== undefined) {
    savePartnerCheer(payload.outgoingCheer ?? null, targetProfileId);
  }
}

export function parseAndValidateBackup(
  rawText: string,
  targetProfileId: ProfileId = 'perfil-1'
): FullBackupPayload | null {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
      return null;
    }

    const programStartDate =
      typeof parsed.programStartDate === 'string' &&
      parseLocalIsoDate(parsed.programStartDate)
        ? parsed.programStartDate
        : null;

    const progressWeekKey =
      typeof parsed.progressWeekKey === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.progressWeekKey)
        ? parsed.progressWeekKey
        : null;

    const weeklyProgress = createEmptyWeeklyProgress();
    if (parsed.weeklyProgress && typeof parsed.weeklyProgress === 'object') {
      const wp = parsed.weeklyProgress as Record<string, unknown>;
      for (const dayKey of VALID_DAY_KEYS) {
        if (wp[dayKey]) {
          weeklyProgress[dayKey] = normalizeDayProgress(wp[dayKey]);
        }
      }
    }

    const profileDefaults = createDefaultProfileSettings(targetProfileId);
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
      autoStartRestTimer:
        typeof rawProfile.autoStartRestTimer === 'boolean'
          ? rawProfile.autoStartRestTimer
          : profileDefaults.autoStartRestTimer,
      autoStartRoutineTimer:
        typeof rawProfile.autoStartRoutineTimer === 'boolean'
          ? rawProfile.autoStartRoutineTimer
          : profileDefaults.autoStartRoutineTimer,
      autoCollapseCompleted:
        typeof rawProfile.autoCollapseCompleted === 'boolean'
          ? rawProfile.autoCollapseCompleted
          : profileDefaults.autoCollapseCompleted,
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
          : profileDefaults.heightCm,
      biologicalSex:
        rawProfile.biologicalSex === 'male' ||
        rawProfile.biologicalSex === 'female'
          ? rawProfile.biologicalSex
          : profileDefaults.biologicalSex,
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
          .map((item) => ({
            ...item,
            createdAt:
              typeof item.createdAt === 'string'
                ? item.createdAt
                : `${item.date}T12:00:00.000Z`,
          }))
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

    const dailyTimeMetrics: DailyTimeMetricsMap = {};
    if (parsed.dailyTimeMetrics && typeof parsed.dailyTimeMetrics === 'object') {
      for (const [k, v] of Object.entries(
        parsed.dailyTimeMetrics as Record<string, unknown>
      )) {
        if (!v || typeof v !== 'object') continue;
        const item = v as Partial<DailyTimeMetrics>;
        if (
          typeof item.date === 'string' &&
          typeof item.dayKey === 'string' &&
          VALID_DAY_KEYS.includes(item.dayKey as DayKey)
        ) {
          dailyTimeMetrics[k] = {
            date: item.date,
            dayKey: item.dayKey as DayKey,
            activeSeconds:
              typeof item.activeSeconds === 'number' && Number.isFinite(item.activeSeconds)
                ? Math.max(0, Math.floor(item.activeSeconds))
                : 0,
            restSeconds:
              typeof item.restSeconds === 'number' && Number.isFinite(item.restSeconds)
                ? Math.max(0, Math.floor(item.restSeconds))
                : 0,
            isRunning: false,
            lastTickAt: null,
            updatedAt:
              typeof item.updatedAt === 'string'
                ? item.updatedAt
                : new Date().toISOString(),
          };
        }
      }
    }

    const overrides =
      parsed.overrides && typeof parsed.overrides === 'object'
        ? normalizeExerciseOverrides(parsed.overrides as Record<string, unknown>)
        : {};

    const bodyMeasurements = Array.isArray(parsed.bodyMeasurements)
      ? normalizeBodyMeasurements(parsed.bodyMeasurements)
      : [];

    const outgoingCheer = normalizePartnerCheer(parsed.outgoingCheer);

    return {
      version: 1,
      profileId: isValidProfileId(parsed.profileId)
        ? parsed.profileId
        : targetProfileId,
      exportedAt:
        typeof parsed.exportedAt === 'string'
          ? parsed.exportedAt
          : new Date().toISOString(),
      programStartDate,
      progressWeekKey,
      profile,
      bodyWeight,
      history,
      notes,
      weeklyProgress,
      restDays,
      dailyTimeMetrics,
      overrides,
      bodyMeasurements,
      outgoingCheer,
    };
  } catch {
    return null;
  }
}

function scoreSessionCompleteness(s: WorkoutSessionLog): number {
  const setsCount = s.exercises.reduce((acc, e) => acc + e.sets.length, 0);
  return setsCount * 10 + (s.cardioCompletedCount ?? 0) * 5 + (s.postCardioDone ? 3 : 0);
}

function hasAnyDayActivity(day: DayProgressState): boolean {
  if (day.warmupDone || day.startedAt) return true;
  if (Object.values(day.cardio).some(Boolean)) return true;
  return Object.values(day.sets).some((list) =>
    list.some((s) => s.done || s.weight !== null || s.reps !== null)
  );
}

/**
 * Non-destructive merge between local and remote backups (by session key/ID,
 * body-weight ID, measurements ID, and timestamps) so syncing from Gist
 * recovers missing remote sessions without erasing recent local work.
 */
export function mergeBackupPayloads(
  local: FullBackupPayload,
  remote: FullBackupPayload,
  now: Date = new Date()
): FullBackupPayload {
  const historyMap = new Map<string, WorkoutSessionLog>();
  for (const s of [...remote.history, ...local.history]) {
    const key = `${s.date}:${s.dayKey}`;
    const existing = historyMap.get(key);
    if (!existing) {
      historyMap.set(key, s);
      continue;
    }
    const existingScore = scoreSessionCompleteness(existing);
    const nextScore = scoreSessionCompleteness(s);
    if (
      nextScore > existingScore ||
      (nextScore === existingScore && s.createdAt > existing.createdAt)
    ) {
      historyMap.set(key, s);
    }
  }
  const mergedHistory = Array.from(historyMap.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  const bwMap = new Map<string, BodyWeightEntry>();
  for (const entry of [...remote.bodyWeight, ...local.bodyWeight]) {
    bwMap.set(entry.id, entry);
  }
  const mergedBodyWeight = Array.from(bwMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const measMap = new Map<string, BodyMeasurementEntry>();
  for (const m of [
    ...(remote.bodyMeasurements ?? []),
    ...(local.bodyMeasurements ?? []),
  ]) {
    measMap.set(m.id, m);
  }
  const mergedMeasurements = Array.from(measMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const mergedRestDays = Array.from(
    new Set([...(remote.restDays ?? []), ...(local.restDays ?? [])])
  ).sort();

  const mergedMetrics: DailyTimeMetricsMap = {
    ...(remote.dailyTimeMetrics ?? {}),
  };
  for (const [k, localMetric] of Object.entries(local.dailyTimeMetrics ?? {})) {
    const remoteMetric = mergedMetrics[k];
    if (
      !remoteMetric ||
      localMetric.activeSeconds + localMetric.restSeconds >=
        remoteMetric.activeSeconds + remoteMetric.restSeconds
    ) {
      mergedMetrics[k] = localMetric;
    }
  }

  const currentWeekKey = getStartOfIsoWeek(now);
  const localWeek = local.progressWeekKey ?? currentWeekKey;
  const remoteWeek = remote.progressWeekKey ?? currentWeekKey;
  const mergedWeekly = createEmptyWeeklyProgress();

  if (remoteWeek > localWeek && remoteWeek === currentWeekKey) {
    for (const dayKey of VALID_DAY_KEYS) {
      mergedWeekly[dayKey] = remote.weeklyProgress[dayKey];
    }
  } else {
    for (const dayKey of VALID_DAY_KEYS) {
      const localDay = local.weeklyProgress[dayKey];
      const remoteDay = remote.weeklyProgress[dayKey];
      if (!hasAnyDayActivity(localDay) && hasAnyDayActivity(remoteDay) && remoteWeek === currentWeekKey) {
        mergedWeekly[dayKey] = remoteDay;
      } else {
        mergedWeekly[dayKey] = localDay;
      }
    }
  }

  const localHasData = local.history.length > 0 || local.bodyWeight.length > 1;
  const profile = localHasData ? local.profile : remote.profile;

  const outgoingCheer =
    local.outgoingCheer && remote.outgoingCheer
      ? local.outgoingCheer.createdAt >= remote.outgoingCheer.createdAt
        ? local.outgoingCheer
        : remote.outgoingCheer
      : local.outgoingCheer ?? remote.outgoingCheer ?? null;

  return {
    version: 1,
    profileId: local.profileId ?? remote.profileId,
    exportedAt: new Date(now).toISOString(),
    programStartDate: local.programStartDate ?? remote.programStartDate,
    progressWeekKey: currentWeekKey,
    profile,
    bodyWeight: mergedBodyWeight,
    history: mergedHistory,
    notes: { ...remote.notes, ...local.notes },
    weeklyProgress: mergedWeekly,
    restDays: mergedRestDays,
    dailyTimeMetrics: mergedMetrics,
    overrides: { ...(remote.overrides ?? {}), ...(local.overrides ?? {}) },
    bodyMeasurements: mergedMeasurements,
    outgoingCheer,
  };
}
