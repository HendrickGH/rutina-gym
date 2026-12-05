import test from 'node:test';
import assert from 'node:assert/strict';
import { createJiti } from 'jiti';

const jiti = createJiti(import.meta.url);

// Minimal localStorage mock for browser-free unit testing of storage utilities
function createStorageMock() {
  const store = new Map();
  return {
    get length() {
      return store.size;
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, val) {
      store.set(key, String(val));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
}

globalThis.window = {
  localStorage: createStorageMock(),
};

const {
  TOTAL_EXTERNAL_MEDIA_COUNT,
  WEEKLY_ROUTINE,
  PROFILE_2_WEEKLY_ROUTINE,
  getAllExternalMediaEntries,
} = jiti('../src/data/routine.ts');
const {
  calculateExerciseVolume,
  createFullBackupPayload,
  getDayStats,
  getExercisePersonalRecord,
  getLastExercisePerformance,
  getRecentExercisePerformances,
  isExerciseCompleted,
  loadBodyWeightEntries,
  loadWeeklyProgress,
  mergeBackupPayloads,
  parseAndValidateBackup,
  saveBodyWeightEntries,
  saveProgressWeekKey,
  saveWeeklyProgress,
  splitExerciseSets,
} = jiti('../src/utils/storage.ts');
const {
  computeOverloadSuggestion,
  getWeightIncrement,
  parseRepRange,
} = jiti('../src/utils/progression.ts');
const { convertWeight, estimateSessionCalories } = jiti(
  '../src/utils/calories.ts'
);
const {
  computeCoupleDuoStreak,
  computeMuscleRecovery,
  computeMuscleWorkload,
  computeWeeklyPRCount,
  getSessionDeltaVsPrevious,
} = jiti('../src/utils/analytics.ts');
const { calculatePlatesPerSide } = jiti('../src/utils/plates.ts');
const { getLocalIsoFromTimestamp, getStartOfIsoWeek, getTodayIsoDate } = jiti(
  '../src/utils/time.ts'
);

test('parseAndValidateBackup has zero localStorage side effects', () => {
  window.localStorage.clear();
  const raw = JSON.stringify({
    version: 1,
    programStartDate: '2026-01-05',
    profile: { unit: 'kg', goalType: 'lose_fat', weeklyWorkoutTarget: 5 },
    bodyWeight: [{ id: 'w1', date: '2026-01-05', weight: 118 }],
    history: [],
    notes: { 'mar-incline-dumbbell-press': 'Asiento 4' },
    weeklyProgress: {},
    dailyTimeMetrics: {
      '2026-01-05:mar': {
        date: '2026-01-05',
        dayKey: 'mar',
        activeSeconds: 2400,
        restSeconds: 600,
        isRunning: true,
        updatedAt: '2026-01-05T10:00:00Z',
      },
    },
  });

  const parsed = parseAndValidateBackup(raw, 'perfil-1');
  assert.ok(parsed);
  assert.equal(parsed.programStartDate, '2026-01-05');
  assert.equal(
    window.localStorage.getItem('rutina_gym_perfil-1_start_date_v1'),
    null
  );
  assert.equal(parsed.dailyTimeMetrics['2026-01-05:mar'].activeSeconds, 2400);
  assert.equal(parsed.dailyTimeMetrics['2026-01-05:mar'].isRunning, false);
});

test('loadBodyWeightEntries seeds 120 kg once and does not re-seed after user deletes all', () => {
  window.localStorage.clear();
  const initial = loadBodyWeightEntries('perfil-1');
  assert.equal(initial.length, 1);
  assert.equal(initial[0].weight, 120);

  saveBodyWeightEntries([], 'perfil-1');
  const afterDelete = loadBodyWeightEntries('perfil-1');
  assert.equal(afterDelete.length, 0);
});

test('loadWeeklyProgress resets automatically when ISO week changes', () => {
  window.localStorage.clear();
  const monWeek1 = new Date(2026, 10, 23); // 2026-11-23
  const monWeek2 = new Date(2026, 10, 30); // 2026-11-30

  const progress = loadWeeklyProgress('perfil-1', monWeek1);
  progress.mar.warmupDone = true;
  saveWeeklyProgress(progress, 'perfil-1');
  saveProgressWeekKey(getStartOfIsoWeek(monWeek1), 'perfil-1');

  const sameWeek = loadWeeklyProgress('perfil-1', new Date(2026, 10, 25));
  assert.equal(sameWeek.mar.warmupDone, true);

  const nextWeek = loadWeeklyProgress('perfil-1', monWeek2);
  assert.equal(nextWeek.mar.warmupDone, false);
});

test('getLastExercisePerformance and PR exclude today live session and warmup sets', () => {
  const todayIso = '2026-12-04';
  const prevIso = '2026-11-27';
  const exId = 'mar-incline-dumbbell-press';
  const history = [
    {
      id: `auto-${todayIso}-mar`,
      date: todayIso,
      dayKey: 'mar',
      dayTitle: 'Martes — Torso',
      weekNumber: 4,
      warmupDone: true,
      totalVolume: 300,
      createdAt: `${todayIso}T12:00:00Z`,
      exercises: [
        {
          exerciseId: exId,
          name: 'Incline Dumbbell Press',
          sets: [{ weight: 30, reps: 10 }],
          totalVolume: 300,
        },
      ],
    },
    {
      id: `auto-${prevIso}-mar`,
      date: prevIso,
      dayKey: 'mar',
      dayTitle: 'Martes — Torso',
      weekNumber: 3,
      warmupDone: true,
      totalVolume: 750,
      createdAt: `${prevIso}T12:00:00Z`,
      exercises: [
        {
          exerciseId: exId,
          name: 'Incline Dumbbell Press',
          sets: [
            { weight: 12, reps: 10, isWarmup: true },
            { weight: 25, reps: 10 },
            { weight: 25, reps: 10 },
            { weight: 25, reps: 10 },
          ],
          effort: 'solid',
          totalVolume: 750,
        },
      ],
    },
  ];

  const last = getLastExercisePerformance(exId, history, {
    excludeDateIso: todayIso,
    excludeDayKey: 'mar',
  });
  assert.ok(last);
  assert.equal(last.date, prevIso);
  assert.equal(last.sets.length, 3);
  assert.equal(last.sets[0].weight, 25);

  const pr = getExercisePersonalRecord(exId, history, {
    excludeDateIso: todayIso,
    excludeDayKey: 'mar',
  });
  assert.equal(pr.maxWeight, 25);
});

test('warmup sets are excluded from volume, completion, and overload progression', () => {
  const sets = [
    { done: true, weight: 20, reps: 10, isWarmup: true },
    { done: true, weight: 60, reps: 10 },
    { done: true, weight: 60, reps: 10 },
    { done: false, weight: null, reps: null },
  ];
  assert.equal(isExerciseCompleted(sets, 2), true);
  assert.equal(isExerciseCompleted(sets, 3), false);
  assert.equal(calculateExerciseVolume(sets), 1200);

  const split = splitExerciseSets(sets, 2);
  assert.equal(split.warmupSets.length, 1);
  assert.equal(split.workingSets.length, 2);
});

test('computeOverloadSuggestion handles increase_weight, consolidate, and deload', () => {
  const ex = WEEKLY_ROUTINE[1].exercises[0]; // Incline Dumbbell Press (8-10 reps)

  const readyToJump = computeOverloadSuggestion(
    ex,
    {
      date: '2026-11-27',
      sets: [
        { weight: 25, reps: 10 },
        { weight: 25, reps: 10 },
        { weight: 25, reps: 10 },
      ],
      effort: 'solid',
      totalVolume: 750,
    },
    3,
    'kg'
  );
  assert.equal(readyToJump.type, 'increase_weight');
  assert.equal(readyToJump.targetWeight, 27.5);
  assert.equal(readyToJump.targetReps, 8);

  const consolidateAtLimit = computeOverloadSuggestion(
    ex,
    {
      date: '2026-11-27',
      sets: [
        { weight: 25, reps: 10 },
        { weight: 25, reps: 10 },
        { weight: 25, reps: 10 },
      ],
      effort: 'limit',
      totalVolume: 750,
    },
    3,
    'kg'
  );
  assert.equal(consolidateAtLimit.type, 'consolidate');
  assert.equal(consolidateAtLimit.targetWeight, 25);

  const stalled = [
    {
      date: '2026-12-01',
      sets: [
        { weight: 30, reps: 8 },
        { weight: 30, reps: 8 },
        { weight: 30, reps: 8 },
      ],
      effort: 'limit',
      totalVolume: 720,
    },
    {
      date: '2026-11-24',
      sets: [
        { weight: 30, reps: 8 },
        { weight: 30, reps: 8 },
        { weight: 30, reps: 8 },
      ],
      effort: 'limit',
      totalVolume: 720,
    },
    {
      date: '2026-11-17',
      sets: [
        { weight: 30, reps: 8 },
        { weight: 30, reps: 8 },
        { weight: 30, reps: 8 },
      ],
      effort: 'solid',
      totalVolume: 720,
    },
  ];
  const deload = computeOverloadSuggestion(ex, stalled[0], 3, 'kg', stalled);
  assert.equal(deload.type, 'deload');
  assert.equal(deload.targetWeight, 27.5);
});

test('computeMuscleRecovery does not double-count live today sets when today is saved in history', () => {
  const now = new Date(2026, 11, 4, 18, 0, 0);
  const todayIso = '2026-12-04';
  const marRoutine = WEEKLY_ROUTINE[1];
  const ex = marRoutine.exercises[0]; // chest primary

  const dayProgress = {
    startedAt: `${todayIso}T17:30:00`,
    warmupDone: true,
    sets: {
      [ex.id]: [
        { done: true, weight: 25, reps: 10 },
        { done: true, weight: 25, reps: 10 },
        { done: true, weight: 25, reps: 10 },
      ],
    },
    cardio: {},
    collapsed: {},
  };

  const history = [
    {
      id: `auto-${todayIso}-mar`,
      date: todayIso,
      dayKey: 'mar',
      dayTitle: 'Martes — Torso',
      weekNumber: 3,
      warmupDone: true,
      totalVolume: 750,
      createdAt: new Date(2026, 11, 4, 17, 30, 0).toISOString(),
      exercises: [
        {
          exerciseId: ex.id,
          name: ex.name,
          sets: [
            { weight: 25, reps: 10 },
            { weight: 25, reps: 10 },
            { weight: 25, reps: 10 },
          ],
          totalVolume: 750,
        },
      ],
    },
  ];

  const withHistory = computeMuscleRecovery({
    history,
    currentDayRoutine: marRoutine,
    currentDayProgress: dayProgress,
    now,
  });
  const withoutLiveSets = computeMuscleRecovery({
    history,
    currentDayRoutine: marRoutine,
    currentDayProgress: { warmupDone: false, sets: {}, cardio: {}, collapsed: {} },
    now,
  });

  assert.equal(
    withHistory.chest.recoveryPercent,
    withoutLiveSets.chest.recoveryPercent
  );
});

test('estimateSessionCalories counts optional post-workout cardio on strength days', () => {
  const arianaLegs = PROFILE_2_WEEKLY_ROUTINE[1];
  const profile = {
    unit: 'kg',
    goalType: 'recomp',
    targetBodyWeight: null,
    weeklyWorkoutTarget: 5,
    keepScreenAwake: false,
    heightCm: 165,
    biologicalSex: 'female',
  };

  const base = estimateSessionCalories({
    day: arianaLegs,
    activeMinutes: 45,
    completedSetsCount: 12,
    totalVolumeKg: 4000,
    latestWeightKg: 65,
    profile,
    weeklyRoutine: PROFILE_2_WEEKLY_ROUTINE,
    postCardioDone: false,
  });

  const withCardio = estimateSessionCalories({
    day: arianaLegs,
    activeMinutes: 45,
    completedSetsCount: 12,
    totalVolumeKg: 4000,
    latestWeightKg: 65,
    profile,
    weeklyRoutine: PROFILE_2_WEEKLY_ROUTINE,
    postCardioDone: true,
  });

  assert.ok(withCardio.postCardioCalories > 0);
  assert.equal(
    withCardio.activeCalories,
    base.activeCalories + withCardio.postCardioCalories
  );
});

test('mergeBackupPayloads preserves remote and local sessions without overwriting', () => {
  const baseProfile = {
    unit: 'kg',
    goalType: 'lose_fat',
    targetBodyWeight: 95,
    weeklyWorkoutTarget: 5,
    keepScreenAwake: false,
  };

  const emptyWeekly = loadWeeklyProgress('perfil-1');
  const local = createFullBackupPayload({
    profileId: 'perfil-1',
    profile: baseProfile,
    bodyWeight: [{ id: 'bw-1', date: '2026-12-01', weight: 119 }],
    history: [
      {
        id: 'auto-2026-12-03-jue',
        date: '2026-12-03',
        dayKey: 'jue',
        dayTitle: 'Jueves',
        weekNumber: 3,
        warmupDone: true,
        exercises: [],
        totalVolume: 2000,
        createdAt: '2026-12-03T18:00:00Z',
      },
    ],
    notes: { 'mar-incline-dumbbell-press': 'Nota local' },
    weeklyProgress: emptyWeekly,
    restDays: ['2026-12-02'],
  });

  const remote = createFullBackupPayload({
    profileId: 'perfil-1',
    profile: baseProfile,
    bodyWeight: [{ id: 'bw-2', date: '2026-12-04', weight: 118.5 }],
    history: [
      {
        id: 'auto-2026-12-01-mar',
        date: '2026-12-01',
        dayKey: 'mar',
        dayTitle: 'Martes',
        weekNumber: 3,
        warmupDone: true,
        exercises: [],
        totalVolume: 3000,
        createdAt: '2026-12-01T18:00:00Z',
      },
    ],
    notes: { 'jue-leg-press': 'Asiento 3' },
    weeklyProgress: emptyWeekly,
    restDays: ['2026-11-30'],
  });

  const merged = mergeBackupPayloads(local, remote);
  assert.equal(merged.history.length, 2);
  assert.equal(merged.bodyWeight.length, 2);
  assert.equal(merged.restDays.length, 2);
  assert.equal(merged.notes['jue-leg-press'], 'Asiento 3');
  assert.equal(merged.notes['mar-incline-dumbbell-press'], 'Nota local');
});

test('couple analytics: duo streak, PR count, delta, and plates calculator', () => {
  const makeSession = (date, dayKey, volume) => ({
    id: `auto-${date}-${dayKey}`,
    date,
    dayKey,
    dayTitle: dayKey,
    weekNumber: 1,
    warmupDone: true,
    exercises: [
      {
        exerciseId: 'mar-incline-dumbbell-press',
        name: 'Incline Dumbbell Press',
        sets: [{ weight: date > '2026-11-29' ? 30 : 25, reps: 10 }],
        totalVolume: volume,
      },
    ],
    totalVolume: volume,
    createdAt: `${date}T12:00:00Z`,
  });

  const hHistory = [
    makeSession('2026-12-01', 'mar', 1000),
    makeSession('2026-12-03', 'jue', 1000),
    makeSession('2026-11-24', 'mar', 800),
    makeSession('2026-11-26', 'jue', 800),
  ];
  const aHistory = [
    makeSession('2026-12-01', 'mar', 600),
    makeSession('2026-12-03', 'jue', 600),
    makeSession('2026-11-24', 'mar', 500),
    makeSession('2026-11-26', 'jue', 500),
  ];

  const streak = computeCoupleDuoStreak({
    hendrickHistory: hHistory,
    hendrickTarget: 2,
    arianaHistory: aHistory,
    arianaTarget: 2,
    now: new Date(2026, 11, 4),
  });
  assert.equal(streak, 2);

  const prs = computeWeeklyPRCount(hHistory, '2026-11-30', '2026-12-06');
  assert.equal(prs, 1);

  const delta = getSessionDeltaVsPrevious(hHistory[0], hHistory);
  assert.equal(delta.deltaVolume, 200);
  assert.equal(delta.deltaPct, 25);

  const plates = calculatePlatesPerSide(100, 'kg', 20);
  assert.equal(plates.achievedTotal, 100);
  assert.deepEqual(plates.perSide, [
    { plate: 25, count: 1 },
    { plate: 15, count: 1 },
  ]);

  assert.equal(convertWeight(100, 'kg', 'lb', 1), 220.5);
  assert.equal(convertWeight(220.5, 'lb', 'kg', 1), 100);
});

test('getDayStats and computeMuscleWorkload resolve swapped exercises cleanly', () => {
  const marRoutine = WEEKLY_ROUTINE[1];
  const baseId = marRoutine.exercises[0].id;
  const swapTargetId = 'sab-machine-bench-press';
  const progress = {
    startedAt: '2026-12-04T10:00:00Z',
    warmupDone: false,
    sets: {
      [swapTargetId]: [
        { done: true, weight: 50, reps: 10 },
        { done: true, weight: 50, reps: 10 },
      ],
    },
    swaps: { [baseId]: swapTargetId },
    cardio: {},
    collapsed: {},
  };

  const stats = getDayStats(marRoutine, progress, 'readaptation');
  assert.equal(stats.completedCount, 1);
  assert.equal(stats.totalVolume, 1000);

  const workload = computeMuscleWorkload({
    window: 'today',
    history: [],
    currentDayRoutine: marRoutine,
    currentDayProgress: progress,
  });
  assert.equal(workload.chest.effectiveSets, 2);
});

test('getLocalIsoFromTimestamp converts UTC evening ISO timestamps to local date', () => {
  const localEvening = new Date(2026, 11, 4, 22, 30, 0);
  const expectedLocal = getTodayIsoDate(localEvening);
  const resolved = getLocalIsoFromTimestamp(localEvening.toISOString());
  assert.equal(resolved, expectedLocal);
});

test('external media registry includes warmup, cardio, cooldown, and strength GIFs without duplicates', () => {
  const entries = getAllExternalMediaEntries();
  const urls = entries.map((e) => e.url);
  assert.equal(entries.length, TOTAL_EXTERNAL_MEDIA_COUNT);
  assert.equal(new Set(urls).size, entries.length);

  const photos = entries.filter((e) => e.cacheName === 'exercise-photos-v1');
  const gifs = entries.filter((e) => e.cacheName === 'exercise-gifs-v1');
  assert.equal(photos.length, 54);
  assert.ok(gifs.length >= 43);

  for (const routine of [WEEKLY_ROUTINE, PROFILE_2_WEEKLY_ROUTINE]) {
    for (const day of routine) {
      if (day.category === 'strength') {
        assert.ok(
          Array.isArray(day.warmupExamples) && day.warmupExamples.length >= 3,
          `Missing warmupExamples on ${day.key}`
        );
        assert.ok(
          Array.isArray(day.cooldownExamples) && day.cooldownExamples.length >= 4,
          `Missing cooldownExamples on ${day.key}`
        );
      }
      if (day.category === 'cardio') {
        assert.ok(
          Array.isArray(day.cardioBlocks) && day.cardioBlocks.length === 2
        );
        for (const block of day.cardioBlocks) {
          assert.ok(
            Array.isArray(block.examples) && block.examples.length >= 3,
            `Missing examples on cardio block ${block.id}`
          );
        }
      }
    }
  }
});

test('every strength day orders compound exercises before isolation exercises with valid rep ranges', () => {
  for (const [label, routine] of [
    ['Hendrick', WEEKLY_ROUTINE],
    ['Ariana', PROFILE_2_WEEKLY_ROUTINE],
  ]) {
    for (const day of routine) {
      if (day.category !== 'strength') continue;
      assert.ok(day.exercises && day.exercises.length > 0);

      let seenIsolation = false;
      assert.equal(
        day.exercises[0].mechanic,
        'compound',
        `${label} ${day.key} must start with a compound exercise`
      );

      for (const ex of day.exercises) {
        assert.ok(
          ex.mechanic === 'compound' || ex.mechanic === 'isolation',
          `Invalid mechanic on ${ex.id}`
        );
        if (ex.mechanic === 'isolation') {
          seenIsolation = true;
          assert.equal(ex.restSeconds, 90, `Isolation ${ex.id} should rest 90s`);
        } else {
          assert.equal(
            seenIsolation,
            false,
            `Compound ${ex.id} appears after an isolation exercise on ${label} ${day.key}`
          );
          assert.ok(
            ex.restSeconds >= 150,
            `Heavy compound ${ex.id} should rest >= 150s`
          );
        }

        const range = parseRepRange(ex.reps);
        assert.ok(
          range.min < range.max,
          `Exercise ${ex.id} should use a rep range instead of fixed '${ex.reps}'`
        );
      }
    }
  }
});

test('getWeightIncrement distinguishes compound vs isolation jumps including lower-body machines', () => {
  for (const compoundId of [
    'sab-hack-squat',
    'p2-mar-barbell-hip-thrust',
    'sab-dumbbell-incline-row',
    'p2-sab-dumbbell-rear-lunge',
    'p2-jue-dumbbell-shoulder-press',
  ]) {
    assert.equal(getWeightIncrement(compoundId, 'kg'), 2.5, compoundId);
    assert.equal(getWeightIncrement(compoundId, 'lb'), 5, compoundId);
  }

  for (const isolationId of [
    'jue-leg-extensions',
    'jue-seated-leg-curl',
    'jue-thigh-adductor',
    'jue-thigh-abductor',
    'p2-mar-leg-extensions',
    'p2-mar-thigh-adductor',
    'p2-sab-seated-leg-curl',
    'p2-sab-thigh-abductor',
    'mar-cable-crossover',
    'sab-hammer-curls',
  ]) {
    assert.equal(getWeightIncrement(isolationId, 'kg'), 1.5, isolationId);
    assert.equal(getWeightIncrement(isolationId, 'lb'), 2.5, isolationId);
  }
});

