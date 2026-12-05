import { ALL_EXERCISES_BY_ID, WEEKLY_ROUTINE } from '../data/routine';
import type {
  DayProgressState,
  DayRoutine,
  MuscleSlug,
  WorkoutSessionLog,
} from '../types/routine';
import { addDaysToIso, getStartOfIsoWeek, getTodayIsoDate } from './time';

export type MuscleTimeWindow = 'today' | 'week' | '30d' | 'all';

export interface MuscleInfoMeta {
  slug: MuscleSlug;
  label: string;
  group: string;
}

export const MUSCLE_META: Record<MuscleSlug, MuscleInfoMeta> = {
  chest: { slug: 'chest', label: 'Pecho', group: 'Pecho' },
  'upper-back' : { slug: 'upper-back', label: 'Dorsal y espalda alta', group: 'Espalda' },
  trapezius: { slug: 'trapezius', label: 'Trapecio', group: 'Espalda' },
  'lower-back' : { slug: 'lower-back', label: 'Espalda baja lumbar', group: 'Espalda' },
  'front-deltoids' : { slug: 'front-deltoids', label: 'Deltoides anterior / lateral', group: 'Hombros' },
  'back-deltoids' : { slug: 'back-deltoids', label: 'Deltoides posterior', group: 'Hombros' },
  biceps: { slug: 'biceps', label: 'Bíceps', group: 'Bíceps' },
  triceps: { slug: 'triceps', label: 'Tríceps', group: 'Tríceps' },
  forearm: { slug: 'forearm', label: 'Antebrazo', group: 'Brazos' },
  abs: { slug: 'abs', label: 'Abdomen recto abdominal', group: 'Core' },
  obliques: { slug: 'obliques', label: 'Oblicuos', group: 'Core' },
  quadriceps: { slug: 'quadriceps', label: 'Cuádriceps', group: 'Cuádriceps' },
  hamstring: { slug: 'hamstring', label: 'Isquiotibiales', group: 'Isquiotibiales' },
  gluteal: { slug: 'gluteal', label: 'Glúteos', group: 'Glúteos' },
  adductor: { slug: 'adductor', label: 'Aductores', group: 'Aductores' },
  abductors: { slug: 'abductors', label: 'Abductores / Glúteo medio', group: 'Glúteos' },
  calves: { slug: 'calves', label: 'Pantorrillas y gastrocnemio', group: 'Pantorrillas' },
  'left-soleus' : { slug: 'left-soleus', label: 'Sóleo de pantorrilla', group: 'Pantorrillas' },
  'right-soleus' : { slug: 'right-soleus', label: 'Sóleo de pantorrilla', group: 'Pantorrillas' },
};

export interface MuscleWorkloadStat {
  slug: MuscleSlug;
  label: string;
  effectiveSets: number;
  volume: number;
  exercises: string[];
  intensityLevel: number; // 0..5
}

function createEmptyMuscleStats(): Record<MuscleSlug, MuscleWorkloadStat> {
  const stats = {} as Record<MuscleSlug, MuscleWorkloadStat>;
  for (const slug of Object.keys(MUSCLE_META) as MuscleSlug[]) {
    stats[slug] = {
      slug,
      label: MUSCLE_META[slug].label,
      effectiveSets: 0,
      volume: 0,
      exercises: [],
      intensityLevel: 0,
    };
  }
  return stats;
}

function accumulateExerciseIntoStats(
  stats: Record<MuscleSlug, MuscleWorkloadStat>,
  exerciseId: string,
  setsDoneCount: number,
  volume: number
): void {
  if (setsDoneCount <= 0) return;
  const ex = ALL_EXERCISES_BY_ID[exerciseId];
  if (!ex) return;

  for (const slug of ex.primaryMuscles) {
    const target = stats[slug];
    target.effectiveSets += setsDoneCount;
    target.volume += volume;
    if (!target.exercises.includes(ex.name)) {
      target.exercises.push(ex.name);
    }
  }

  for (const slug of ex.secondaryMuscles) {
    const target = stats[slug];
    target.effectiveSets += setsDoneCount * 0.5;
    target.volume += Math.round(volume * 0.5);
    if (!target.exercises.includes(ex.name)) {
      target.exercises.push(ex.name);
    }
  }
}

function accumulateLiveDayIntoStats(
  stats: Record<MuscleSlug, MuscleWorkloadStat>,
  dayRoutine: DayRoutine,
  dayProgress: DayProgressState
): void {
  if (dayRoutine.category !== 'strength' || !dayRoutine.exercises) return;
  for (const ex of dayRoutine.exercises) {
    const effectiveId = dayProgress.swaps?.[ex.id] ?? ex.id;
    const list = dayProgress.sets[effectiveId];
    if (!list) continue;
    const doneSets = list.filter((s) => !s.isWarmup && s.done);
    const vol = doneSets.reduce(
      (acc, s) =>
        acc + (s.weight !== null && s.reps !== null ? s.weight * s.reps : 0),
      0
    );
    accumulateExerciseIntoStats(stats, effectiveId, doneSets.length, Math.round(vol));
  }
}

export function computeMuscleWorkload(params: {
  window: MuscleTimeWindow;
  history: WorkoutSessionLog[];
  currentDayRoutine: DayRoutine;
  currentDayProgress: DayProgressState;
  setsCount?: number;
  now?: Date;
}): Record<MuscleSlug, MuscleWorkloadStat> {
  const now = params.now ?? new Date();
  const todayIso = getTodayIsoDate(now);
  const weekStartIso = getStartOfIsoWeek(now);
  const thirtyDaysAgoIso = addDaysToIso(todayIso, -29);

  const stats = createEmptyMuscleStats();

  if (params.window === 'today') {
    accumulateLiveDayIntoStats(stats, params.currentDayRoutine, params.currentDayProgress);
    return finalizeMuscleStats(stats);
  }

  const filtered = params.history.filter((session) => {
    if (params.window === 'week') return session.date >= weekStartIso;
    if (params.window === '30d') return session.date >= thirtyDaysAgoIso;
    return true;
  });

  for (const session of filtered) {
    for (const exLog of session.exercises) {
      const workingSetsCount = exLog.sets.filter((s) => !s.isWarmup).length;
      accumulateExerciseIntoStats(
        stats,
        exLog.exerciseId,
        workingSetsCount,
        exLog.totalVolume
      );
    }
  }

  // Include live unsaved sets from today when looking at week/30d/all if today isn't saved yet
  const hasTodaySaved = params.history.some(
    (s) => s.date === todayIso && s.dayKey === params.currentDayRoutine.key
  );
  if (!hasTodaySaved) {
    accumulateLiveDayIntoStats(stats, params.currentDayRoutine, params.currentDayProgress);
  }

  return finalizeMuscleStats(stats);
}

export interface MuscleRecoveryStat {
  slug: MuscleSlug;
  label: string;
  recoveryPercent: number; // 0..100
  hoursSinceLastWorked: number | null;
  fatigueTier: number; // 0 = fresh (100%), 1..5 = higher fatigue
}

export function computeMuscleRecovery(params: {
  history: WorkoutSessionLog[];
  currentDayRoutine: DayRoutine;
  currentDayProgress: DayProgressState;
  setsCount?: number;
  now?: Date;
}): Record<MuscleSlug, MuscleRecoveryStat> {
  const now = params.now ?? new Date();
  const todayIso = getTodayIsoDate(now);
  const result = {} as Record<MuscleSlug, MuscleRecoveryStat>;
  const latestStimulus = new Map<
    MuscleSlug,
    { hoursAgo: number; weightedSets: number }
  >();

  for (const slug of Object.keys(MUSCLE_META) as MuscleSlug[]) {
    result[slug] = {
      slug,
      label: MUSCLE_META[slug].label,
      recoveryPercent: 100,
      hoursSinceLastWorked: null,
      fatigueTier: 0,
    };
  }

  const recordStimulus = (slug: MuscleSlug, hoursAgo: number, sets: number) => {
    if (sets <= 0) return;
    const existing = latestStimulus.get(slug);
    if (!existing || hoursAgo < existing.hoursAgo) {
      latestStimulus.set(slug, { hoursAgo, weightedSets: sets });
    } else if (Math.abs(hoursAgo - existing.hoursAgo) < 4) {
      existing.weightedSets += sets;
    }
  };

  // Live sets today only when today's session is not already in history (prevents double-counting)
  const hasTodaySaved = params.history.some(
    (s) => s.date === todayIso && s.dayKey === params.currentDayRoutine.key
  );
  if (
    !hasTodaySaved &&
    params.currentDayRoutine.category === 'strength' &&
    params.currentDayRoutine.exercises
  ) {
    for (const ex of params.currentDayRoutine.exercises) {
      const effectiveId = params.currentDayProgress.swaps?.[ex.id] ?? ex.id;
      const list = params.currentDayProgress.sets[effectiveId];
      if (!list) continue;
      const doneLen = list.filter((s) => !s.isWarmup && s.done).length;
      if (doneLen === 0) continue;
      const targetEx = ALL_EXERCISES_BY_ID[effectiveId] ?? ex;
      for (const m of targetEx.primaryMuscles) recordStimulus(m, 0.5, doneLen);
      for (const m of targetEx.secondaryMuscles) recordStimulus(m, 0.5, doneLen * 0.5);
    }
  }

  for (const session of params.history) {
    const created = new Date(session.createdAt);
    const hoursAgo = Math.max(
      0.5,
      (now.getTime() - created.getTime()) / (1000 * 60 * 60)
    );
    if (hoursAgo > 120) continue;
    for (const exLog of session.exercises) {
      const ex = ALL_EXERCISES_BY_ID[exLog.exerciseId];
      if (!ex) continue;
      const len = exLog.sets.filter((s) => !s.isWarmup).length;
      if (len === 0) continue;
      for (const m of ex.primaryMuscles) recordStimulus(m, hoursAgo, len);
      for (const m of ex.secondaryMuscles) recordStimulus(m, hoursAgo, len * 0.5);
    }
  }

  for (const [slug, stim] of latestStimulus.entries()) {
    const fullRecoveryHours = Math.min(72, Math.max(36, 32 + stim.weightedSets * 4));
    const pct = Math.min(
      100,
      Math.max(10, Math.round((stim.hoursAgo / fullRecoveryHours) * 100))
    );
    const fatigue = 100 - pct;
    const fatigueTier =
      fatigue <= 10
        ? 0
        : Math.min(5, Math.max(1, Math.ceil((fatigue / 90) * 5)));

    result[slug] = {
      slug,
      label: MUSCLE_META[slug].label,
      recoveryPercent: pct,
      hoursSinceLastWorked: Math.round(stim.hoursAgo),
      fatigueTier,
    };
  }

  return result;
}

export interface WeeklyMuscleGroupTarget {
  group: string;
  effectiveSets: number;
  targetMin: number;
  targetMax: number;
}

const WEEKLY_GROUP_TARGETS: Array<{
  group: string;
  slugs: MuscleSlug[];
  targetMin: number;
  targetMax: number;
}> = [
  { group: 'Pecho', slugs: ['chest'], targetMin: 10, targetMax: 16 },
  {
    group: 'Espalda',
    slugs: ['upper-back', 'trapezius', 'lower-back'],
    targetMin: 10,
    targetMax: 16,
  },
  {
    group: 'Hombros',
    slugs: ['front-deltoids', 'back-deltoids'],
    targetMin: 8,
    targetMax: 14,
  },
  { group: 'Cuádriceps', slugs: ['quadriceps'], targetMin: 8, targetMax: 14 },
  { group: 'Isquiotibiales', slugs: ['hamstring'], targetMin: 6, targetMax: 12 },
  {
    group: 'Glúteos',
    slugs: ['gluteal', 'abductors'],
    targetMin: 6,
    targetMax: 12,
  },
  { group: 'Bíceps', slugs: ['biceps'], targetMin: 6, targetMax: 12 },
  { group: 'Tríceps', slugs: ['triceps'], targetMin: 6, targetMax: 12 },
  {
    group: 'Pantorrillas',
    slugs: ['calves'],
    targetMin: 6,
    targetMax: 10,
  },
  { group: 'Core', slugs: ['abs', 'obliques'], targetMin: 6, targetMax: 10 },
];

export function computeWeeklyMuscleTargets(
  weekStats: Record<MuscleSlug, MuscleWorkloadStat>
): WeeklyMuscleGroupTarget[] {
  return WEEKLY_GROUP_TARGETS.map((item) => {
    const sum = item.slugs.reduce(
      (acc, slug) => acc + (weekStats[slug]?.effectiveSets ?? 0),
      0
    );
    return {
      group: item.group,
      effectiveSets: Math.round(sum * 10) / 10,
      targetMin: item.targetMin,
      targetMax: item.targetMax,
    };
  });
}

export type CalendarDayDotType = 'strength' | 'cardio' | 'rest';

export interface CalendarDayInfo {
  dateIso: string;
  type: CalendarDayDotType | null;
  sessions: WorkoutSessionLog[];
  isManualRest: boolean;
  isScheduledRest: boolean;
}

export interface ConsistencyAnalytics {
  byDate: Record<string, CalendarDayInfo>;
  currentStreakDays: number;
  bestStreakDays: number;
  thisWeekVolume: number;
  lastWeekVolume: number;
  thisWeekSessions: number;
  lastWeekSessions: number;
}

export function computeConsistencyAnalytics(
  history: WorkoutSessionLog[],
  manualRestDays: string[],
  now: Date = new Date(),
  weeklyRoutine: DayRoutine[] = WEEKLY_ROUTINE
): ConsistencyAnalytics {
  const todayIso = getTodayIsoDate(now);
  const manualSet = new Set(manualRestDays);
  const byDate: Record<string, CalendarDayInfo> = {};

  // Group history sessions by date
  for (const session of history) {
    const routineDay = weeklyRoutine.find((d) => d.key === session.dayKey);
    const sessionType: CalendarDayDotType =
      routineDay?.category === 'cardio' ? 'cardio' : 'strength';

    if (!byDate[session.date]) {
      byDate[session.date] = {
        dateIso: session.date,
        type: sessionType,
        sessions: [session],
        isManualRest: manualSet.has(session.date),
        isScheduledRest: false,
      };
    } else {
      byDate[session.date].sessions.push(session);
      if (sessionType === 'strength') {
        byDate[session.date].type = 'strength';
      }
    }
  }

  // Mark manual rest days
  for (const restIso of manualSet) {
    if (!byDate[restIso]) {
      byDate[restIso] = {
        dateIso: restIso,
        type: 'rest',
        sessions: [],
        isManualRest: true,
        isScheduledRest: false,
      };
    } else {
      byDate[restIso].isManualRest = true;
    }
  }

  // Mark scheduled rest days (Wed = 3, Sun = 0) within last 60 days up to today
  for (let offset = 0; offset < 60; offset += 1) {
    const d = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - offset
    );
    const iso = getTodayIsoDate(d);
    const jsDay = d.getDay();
    if (jsDay === 0 || jsDay === 3) {
      if (!byDate[iso]) {
        byDate[iso] = {
          dateIso: iso,
          type: 'rest',
          sessions: [],
          isManualRest: manualSet.has(iso),
          isScheduledRest: true,
        };
      } else {
        byDate[iso].isScheduledRest = true;
      }
    }
  }

  // Calculate active/rest streak (consecutive days up to today where user trained or had rest day)
  let currentStreakDays = 0;
  for (let offset = 0; offset < 90; offset += 1) {
    const iso = addDaysToIso(todayIso, -offset);
    const info = byDate[iso];
    if (info && (info.sessions.length > 0 || info.isManualRest)) {
      currentStreakDays += 1;
    } else if (info?.isScheduledRest && offset > 0) {
      // Scheduled rest day preserves streak only if surrounded by activity
      continue;
    } else if (offset === 0) {
      // Today not logged yet does not break yesterday's streak
      continue;
    } else {
      break;
    }
  }

  // Best streak of training sessions in history
  const activeDates = Array.from(
    new Set(history.map((h) => h.date).concat(manualRestDays))
  ).sort();
  let bestStreakDays = currentStreakDays;
  let running = 0;
  let prevDate: Date | null = null;
  for (const iso of activeDates) {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (prevDate) {
      const diff = Math.round(
        (dt.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      running = diff <= 2 ? running + 1 : 1;
    } else {
      running = 1;
    }
    if (running > bestStreakDays) bestStreakDays = running;
    prevDate = dt;
  }

  // Week-over-week comparison
  const thisWeekStart = getStartOfIsoWeek(now);
  const lastWeekStartDate = new Date(
    Number(thisWeekStart.slice(0, 4)),
    Number(thisWeekStart.slice(5, 7)) - 1,
    Number(thisWeekStart.slice(8, 10)) - 7
  );
  const lastWeekStart = getTodayIsoDate(lastWeekStartDate);

  let thisWeekVolume = 0;
  let lastWeekVolume = 0;
  let thisWeekSessions = 0;
  let lastWeekSessions = 0;

  for (const s of history) {
    if (s.date >= thisWeekStart && s.date <= todayIso) {
      thisWeekVolume += s.totalVolume;
      thisWeekSessions += 1;
    } else if (s.date >= lastWeekStart && s.date < thisWeekStart) {
      lastWeekVolume += s.totalVolume;
      lastWeekSessions += 1;
    }
  }

  return {
    byDate,
    currentStreakDays,
    bestStreakDays,
    thisWeekVolume: Math.round(thisWeekVolume),
    lastWeekVolume: Math.round(lastWeekVolume),
    thisWeekSessions,
    lastWeekSessions,
  };
}

export interface ExerciseProgressPoint {
  date: string;
  maxWeight: number;
  estimated1RM: number;
  totalVolume: number;
}

export function getExerciseProgressSeries(
  exerciseId: string,
  history: WorkoutSessionLog[]
): ExerciseProgressPoint[] {
  const points: ExerciseProgressPoint[] = [];
  const chronological = [...history].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  for (const session of chronological) {
    const ex = session.exercises.find((e) => e.exerciseId === exerciseId);
    if (!ex || ex.sets.length === 0) continue;

    let maxWeight = 0;
    let best1RM = 0;
    for (const s of ex.sets) {
      if (s.isWarmup) continue;
      if (s.weight !== null && s.weight > 0) {
        if (s.weight > maxWeight) maxWeight = s.weight;
        if (s.reps !== null && s.reps > 0) {
          const e1rm = s.weight * (1 + s.reps / 30);
          if (e1rm > best1RM) best1RM = e1rm;
        }
      }
    }

    points.push({
      date: session.date,
      maxWeight,
      estimated1RM: Math.round(best1RM * 10) / 10,
      totalVolume: ex.totalVolume,
    });
  }

  return points.slice(-15);
}

export interface WeekBounds {
  weekStartIso: string;
  weekEndIso: string;
  label: string;
  shortTitle: string;
  isCurrentWeek: boolean;
}

export function getWeekBounds(
  weekOffset: number = 0,
  now: Date = new Date()
): WeekBounds {
  const currentStartIso = getStartOfIsoWeek(now);
  const baseMonday = new Date(
    Number(currentStartIso.slice(0, 4)),
    Number(currentStartIso.slice(5, 7)) - 1,
    Number(currentStartIso.slice(8, 10)) + weekOffset * 7
  );
  const sunday = new Date(
    baseMonday.getFullYear(),
    baseMonday.getMonth(),
    baseMonday.getDate() + 6
  );

  const fmt = new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
  });
  const label = `${fmt.format(baseMonday)} – ${fmt.format(sunday)}`;
  const shortTitle =
    weekOffset === 0
      ? 'Esta semana'
      : weekOffset === -1
        ? 'Semana pasada'
        : `Hace ${Math.abs(weekOffset)} sem`;

  return {
    weekStartIso: getTodayIsoDate(baseMonday),
    weekEndIso: getTodayIsoDate(sunday),
    label,
    shortTitle,
    isCurrentWeek: weekOffset === 0,
  };
}

function finalizeMuscleStats(
  stats: Record<MuscleSlug, MuscleWorkloadStat>
): Record<MuscleSlug, MuscleWorkloadStat> {
  const maxSets = Math.max(
    1,
    ...Object.values(stats).map((s) => s.effectiveSets)
  );

  for (const slug of Object.keys(stats) as MuscleSlug[]) {
    const item = stats[slug];
    item.effectiveSets = Math.round(item.effectiveSets * 10) / 10;
    if (item.effectiveSets <= 0) {
      item.intensityLevel = 0;
    } else {
      const ratio = item.effectiveSets / maxSets;
      item.intensityLevel = Math.min(5, Math.max(1, Math.ceil(ratio * 5)));
    }
  }

  return stats;
}

export function computeMuscleWorkloadForRange(params: {
  weekStartIso: string;
  weekEndIso: string;
  history: WorkoutSessionLog[];
  currentDayRoutine?: DayRoutine;
  currentDayProgress?: DayProgressState;
  setsCount?: number;
  includeLiveToday?: boolean;
  now?: Date;
}): Record<MuscleSlug, MuscleWorkloadStat> {
  const now = params.now ?? new Date();
  const todayIso = getTodayIsoDate(now);
  const stats = createEmptyMuscleStats();

  const filtered = params.history.filter(
    (session) =>
      session.date >= params.weekStartIso && session.date <= params.weekEndIso
  );

  for (const session of filtered) {
    for (const exLog of session.exercises) {
      const workingSetsCount = exLog.sets.filter((s) => !s.isWarmup).length;
      accumulateExerciseIntoStats(
        stats,
        exLog.exerciseId,
        workingSetsCount,
        exLog.totalVolume
      );
    }
  }

  if (
    params.includeLiveToday &&
    params.currentDayRoutine &&
    params.currentDayProgress
  ) {
    const hasTodaySaved = params.history.some(
      (s) => s.date === todayIso && s.dayKey === params.currentDayRoutine!.key
    );
    if (!hasTodaySaved) {
      accumulateLiveDayIntoStats(stats, params.currentDayRoutine, params.currentDayProgress);
    }
  }

  return finalizeMuscleStats(stats);
}

export function computeWeeklyPRCount(
  history: WorkoutSessionLog[],
  weekStartIso: string,
  weekEndIso: string
): number {
  const priorMax = new Map<string, number>();
  for (const s of history) {
    if (s.date >= weekStartIso) continue;
    for (const ex of s.exercises) {
      for (const setItem of ex.sets) {
        if (setItem.isWarmup || setItem.weight === null) continue;
        const prev = priorMax.get(ex.exerciseId) ?? 0;
        if (setItem.weight > prev) priorMax.set(ex.exerciseId, setItem.weight);
      }
    }
  }

  const brokenExercises = new Set<string>();
  for (const s of history) {
    if (s.date < weekStartIso || s.date > weekEndIso) continue;
    for (const ex of s.exercises) {
      const prevMax = priorMax.get(ex.exerciseId);
      if (!prevMax || prevMax <= 0) continue;
      for (const setItem of ex.sets) {
        if (setItem.isWarmup || setItem.weight === null) continue;
        if (setItem.weight > prevMax) {
          brokenExercises.add(ex.exerciseId);
        }
      }
    }
  }
  return brokenExercises.size;
}

export function computeCoupleDuoStreak(params: {
  hendrickHistory: WorkoutSessionLog[];
  hendrickTarget: number;
  arianaHistory: WorkoutSessionLog[];
  arianaTarget: number;
  now?: Date;
}): number {
  const now = params.now ?? new Date();
  const countSessionsByWeek = (history: WorkoutSessionLog[]) => {
    const map = new Map<string, Set<string>>();
    for (const s of history) {
      const [y, m, d] = s.date.split('-').map(Number);
      if (!y || !m || !d) continue;
      const weekKey = getStartOfIsoWeek(new Date(y, m - 1, d));
      if (!map.has(weekKey)) map.set(weekKey, new Set());
      map.get(weekKey)!.add(`${s.date}:${s.dayKey}`);
    }
    return map;
  };

  const hWeeks = countSessionsByWeek(params.hendrickHistory);
  const aWeeks = countSessionsByWeek(params.arianaHistory);
  const currentWeekStart = getStartOfIsoWeek(now);

  let streak = 0;
  for (let offset = 0; offset < 52; offset += 1) {
    const weekStart = addDaysToIso(currentWeekStart, -offset * 7);
    const hMet = (hWeeks.get(weekStart)?.size ?? 0) >= Math.max(1, params.hendrickTarget);
    const aMet = (aWeeks.get(weekStart)?.size ?? 0) >= Math.max(1, params.arianaTarget);
    if (hMet && aMet) {
      streak += 1;
    } else if (offset === 0) {
      // Current week still in progress; don't break completed streak yet
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function getSessionDeltaVsPrevious(
  session: WorkoutSessionLog,
  history: WorkoutSessionLog[]
): { prevVolume: number; deltaVolume: number; deltaPct: number | null } | null {
  const previous = history.find(
    (s) =>
      s.id !== session.id &&
      s.dayKey === session.dayKey &&
      s.date < session.date &&
      s.totalVolume > 0
  );
  if (!previous) return null;
  const deltaVolume = Math.round(session.totalVolume - previous.totalVolume);
  const deltaPct =
    previous.totalVolume > 0
      ? Math.round((deltaVolume / previous.totalVolume) * 100)
      : null;
  return { prevVolume: previous.totalVolume, deltaVolume, deltaPct };
}

export interface WeeklyComparisonMetrics {
  sessionsCount: number;
  weeklyTarget: number;
  targetProgressPct: number;
  activeMinutes: number;
  totalVolume: number;
  strengthDays: number;
  cardioDays: number;
  currentStreakDays: number;
  prCount: number;
  prevWeekVolume: number;
}

export function computeWeeklyComparisonMetrics(params: {
  history: WorkoutSessionLog[];
  manualRestDays: string[];
  weeklyRoutine: DayRoutine[];
  weekStartIso: string;
  weekEndIso: string;
  weeklyTarget: number;
  now?: Date;
}): WeeklyComparisonMetrics {
  const now = params.now ?? new Date();
  const weekSessions = params.history.filter(
    (s) => s.date >= params.weekStartIso && s.date <= params.weekEndIso
  );
  const prevStartIso = addDaysToIso(params.weekStartIso, -7);
  const prevEndIso = addDaysToIso(params.weekStartIso, -1);

  const uniqueKeys = new Set<string>();
  let activeMinutes = 0;
  let totalVolume = 0;
  let strengthDays = 0;
  let cardioDays = 0;

  for (const s of weekSessions) {
    const k = `${s.date}:${s.dayKey}`;
    if (!uniqueKeys.has(k)) {
      uniqueKeys.add(k);
      const dayDef = params.weeklyRoutine.find((d) => d.key === s.dayKey);
      if (dayDef?.category === 'cardio') {
        cardioDays += 1;
      } else {
        strengthDays += 1;
      }
    }
    activeMinutes += s.durationMinutes ?? 0;
    totalVolume += s.totalVolume ?? 0;
  }

  let prevWeekVolume = 0;
  for (const s of params.history) {
    if (s.date >= prevStartIso && s.date <= prevEndIso) {
      prevWeekVolume += s.totalVolume ?? 0;
    }
  }

  const consistency = computeConsistencyAnalytics(
    params.history,
    params.manualRestDays,
    now,
    params.weeklyRoutine
  );

  const sessionsCount = uniqueKeys.size;
  const targetProgressPct = Math.min(
    100,
    Math.round((sessionsCount / Math.max(1, params.weeklyTarget)) * 100)
  );
  const prCount = computeWeeklyPRCount(
    params.history,
    params.weekStartIso,
    params.weekEndIso
  );

  return {
    sessionsCount,
    weeklyTarget: params.weeklyTarget,
    targetProgressPct,
    activeMinutes: Math.round(activeMinutes),
    totalVolume: Math.round(totalVolume),
    strengthDays,
    cardioDays,
    currentStreakDays: consistency.currentStreakDays,
    prCount,
    prevWeekVolume: Math.round(prevWeekVolume),
  };
}
