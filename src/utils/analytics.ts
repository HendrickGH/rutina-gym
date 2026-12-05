import { WEEKLY_ROUTINE } from '../data/routine';
import type {
  DayProgressState,
  DayRoutine,
  ExerciseItem,
  MuscleSlug,
  WorkoutSessionLog,
} from '../types/routine';
import { getStartOfIsoWeek, getTodayIsoDate } from './time';

export type MuscleTimeWindow = 'today' | 'week' | '30d' | 'all';

export interface MuscleInfoMeta {
  slug: MuscleSlug;
  label: string;
  group: string;
}

export const MUSCLE_META: Record<MuscleSlug, MuscleInfoMeta> = {
  chest: { slug: 'chest', label: 'Pecho', group: 'Pecho' },
  'upper-back': { slug: 'upper-back', label: 'Dorsal y espalda alta', group: 'Espalda' },
  trapezius: { slug: 'trapezius', label: 'Trapecio', group: 'Espalda' },
  'lower-back': { slug: 'lower-back', label: 'Espalda baja (lumbar)', group: 'Espalda' },
  'front-deltoids': { slug: 'front-deltoids', label: 'Deltoides anterior / lateral', group: 'Hombros' },
  'back-deltoids': { slug: 'back-deltoids', label: 'Deltoides posterior', group: 'Hombros' },
  biceps: { slug: 'biceps', label: 'Bíceps', group: 'Bíceps' },
  triceps: { slug: 'triceps', label: 'Tríceps', group: 'Tríceps' },
  forearm: { slug: 'forearm', label: 'Antebrazo', group: 'Brazos' },
  abs: { slug: 'abs', label: 'Abdomen (recto abdominal)', group: 'Core' },
  obliques: { slug: 'obliques', label: 'Oblicuos', group: 'Core' },
  quadriceps: { slug: 'quadriceps', label: 'Cuádriceps', group: 'Cuádriceps' },
  hamstring: { slug: 'hamstring', label: 'Isquiotibiales', group: 'Isquiotibiales' },
  gluteal: { slug: 'gluteal', label: 'Glúteos', group: 'Glúteos' },
  adductor: { slug: 'adductor', label: 'Aductores', group: 'Aductores' },
  abductors: { slug: 'abductors', label: 'Abductores / Glúteo medio', group: 'Glúteos' },
  calves: { slug: 'calves', label: 'Pantorrillas (gastrocnemio)', group: 'Pantorrillas' },
  'left-soleus': { slug: 'left-soleus', label: 'Sóleo (pantorrilla)', group: 'Pantorrillas' },
  'right-soleus': { slug: 'right-soleus', label: 'Sóleo (pantorrilla)', group: 'Pantorrillas' },
};

const ALL_EXERCISES_BY_ID: Record<string, ExerciseItem> = {};
for (const day of WEEKLY_ROUTINE) {
  if (!day.exercises) continue;
  for (const ex of day.exercises) {
    ALL_EXERCISES_BY_ID[ex.id] = ex;
  }
}

export interface MuscleWorkloadStat {
  slug: MuscleSlug;
  label: string;
  effectiveSets: number;
  volume: number;
  exercises: string[];
  intensityLevel: number; // 0..5
}

function addDaysIso(baseDate: Date, deltaDays: number): string {
  const copy = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + deltaDays
  );
  return getTodayIsoDate(copy);
}

export function computeMuscleWorkload(params: {
  window: MuscleTimeWindow;
  history: WorkoutSessionLog[];
  currentDayRoutine: DayRoutine;
  currentDayProgress: DayProgressState;
  setsCount: number;
  now?: Date;
}): Record<MuscleSlug, MuscleWorkloadStat> {
  const now = params.now ?? new Date();
  const todayIso = getTodayIsoDate(now);
  const weekStartIso = getStartOfIsoWeek(now);
  const thirtyDaysAgoIso = addDaysIso(now, -29);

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

  const accumulateExercise = (
    exerciseId: string,
    setsDoneCount: number,
    volume: number
  ) => {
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
  };

  if (params.window === 'today') {
    if (
      params.currentDayRoutine.category === 'strength' &&
      params.currentDayRoutine.exercises
    ) {
      for (const ex of params.currentDayRoutine.exercises) {
        const tuple = params.currentDayProgress.sets[ex.id];
        if (!tuple) continue;
        const doneSets = tuple.slice(0, params.setsCount).filter((s) => s.done);
        const vol = doneSets.reduce(
          (acc, s) =>
            acc + (s.weight !== null && s.reps !== null ? s.weight * s.reps : 0),
          0
        );
        accumulateExercise(ex.id, doneSets.length, Math.round(vol));
      }
    }
  } else {
    const filtered = params.history.filter((session) => {
      if (params.window === 'week') return session.date >= weekStartIso;
      if (params.window === '30d') return session.date >= thirtyDaysAgoIso;
      return true;
    });

    for (const session of filtered) {
      for (const exLog of session.exercises) {
        accumulateExercise(
          exLog.exerciseId,
          exLog.sets.length,
          exLog.totalVolume
        );
      }
    }

    // Include live unsaved sets from today when looking at week/30d/all if today isn't saved yet
    const hasTodaySaved = params.history.some(
      (s) => s.date === todayIso && s.dayKey === params.currentDayRoutine.key
    );
    if (
      !hasTodaySaved &&
      params.currentDayRoutine.category === 'strength' &&
      params.currentDayRoutine.exercises
    ) {
      for (const ex of params.currentDayRoutine.exercises) {
        const tuple = params.currentDayProgress.sets[ex.id];
        if (!tuple) continue;
        const doneSets = tuple.slice(0, params.setsCount).filter((s) => s.done);
        const vol = doneSets.reduce(
          (acc, s) =>
            acc + (s.weight !== null && s.reps !== null ? s.weight * s.reps : 0),
          0
        );
        accumulateExercise(ex.id, doneSets.length, Math.round(vol));
      }
    }
  }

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
  setsCount: number;
  now?: Date;
}): Record<MuscleSlug, MuscleRecoveryStat> {
  const now = params.now ?? new Date();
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
    const existing = latestStimulus.get(slug);
    if (!existing || hoursAgo < existing.hoursAgo) {
      latestStimulus.set(slug, { hoursAgo, weightedSets: sets });
    } else if (Math.abs(hoursAgo - existing.hoursAgo) < 4) {
      existing.weightedSets += sets;
    }
  };

  // Live sets today (0h ago)
  if (
    params.currentDayRoutine.category === 'strength' &&
    params.currentDayRoutine.exercises
  ) {
    for (const ex of params.currentDayRoutine.exercises) {
      const tuple = params.currentDayProgress.sets[ex.id];
      if (!tuple) continue;
      const doneLen = tuple.slice(0, params.setsCount).filter((s) => s.done).length;
      if (doneLen === 0) continue;
      for (const m of ex.primaryMuscles) recordStimulus(m, 0.5, doneLen);
      for (const m of ex.secondaryMuscles) recordStimulus(m, 0.5, doneLen * 0.5);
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
      const len = exLog.sets.length;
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
  now: Date = new Date()
): ConsistencyAnalytics {
  const todayIso = getTodayIsoDate(now);
  const manualSet = new Set(manualRestDays);
  const byDate: Record<string, CalendarDayInfo> = {};

  // Group history sessions by date
  for (const session of history) {
    const routineDay = WEEKLY_ROUTINE.find((d) => d.key === session.dayKey);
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
    const iso = addDaysIso(now, -offset);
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
