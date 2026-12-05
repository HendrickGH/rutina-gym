import { Sparkles, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CardioChecklist } from './components/CardioChecklist';
import { CooldownBanner } from './components/CooldownBanner';
import type { ComparisonUserDataset } from './components/CoupleComparisonPanel';
import { DayHeaderProgress, RoutinePinnedStatus } from './components/DayHeaderProgress';
import { DayNav } from './components/DayNav';
import { ExerciseCard, type SetSlotTarget } from './components/ExerciseCard';
import { ExerciseHistoryModal } from './components/ExerciseHistoryModal';
import {
  ImageZoomModal,
  type ZoomMediaTarget,
} from './components/ImageZoomModal';
import { PlateCalculatorModal } from './components/PlateCalculatorModal';
import { PostWorkoutCardioBanner } from './components/PostWorkoutCardioBanner';
import {
  ProfileMenuDrawer,
  type ProfileTab,
} from './components/ProfileMenuDrawer';
import { ProfileOnboardingGate } from './components/ProfileOnboardingGate';
import { RestTimerBar } from './components/RestTimerBar';
import { RestView } from './components/RestView';
import { WarmupBanner } from './components/WarmupBanner';
import { WorkoutSummaryModal } from './components/WorkoutSummaryModal';
import {
  ALL_EXERCISES_BY_ID,
  PHASE_CONFIG,
  PROFILES_LIST,
  TOTAL_EXTERNAL_MEDIA_COUNT,
  createEmptyDayProgress,
  createEmptyWeeklyProgress,
  getDayKeyFromDate,
  getRoutineByDayForProfile,
  getWeeklyRoutineForProfile,
} from './data/routine';
import { createMockTestState, type MockTestState } from './utils/mockTestData';
import { useGistSync } from './hooks/useGistSync';
import { useWorkoutTimers } from './hooks/useWorkoutTimers';
import type {
  BodyMeasurementEntry,
  BodyWeightEntry,
  CompletedExerciseLog,
  DayKey,
  DayProgressState,
  ExerciseEffort,
  ExerciseItem,
  ExerciseNotesMap,
  ExerciseOverride,
  ExerciseOverridesMap,
  PartnerCheerNote,
  ProfileId,
  SetPerformance,
  UserProfileSettings,
  WeeklyProgressMap,
  WeightUnit,
  WorkoutSessionLog,
} from './types/routine';
import {
  computeWeeklyCalorieSummary,
  convertWeight,
  estimateSessionCalories,
  toKg,
} from './utils/calories';
import {
  inspectOfflineMediaCache,
  warmAllOfflineMedia,
  type OfflineCacheStatus,
} from './utils/offlineCache';
import { getEffectiveDayExercises } from './utils/routineOverrides';
import {
  calculateExerciseVolume,
  createEmptySetPerformance,
  createFullBackupPayload,
  dismissCheerId,
  getAutoProgramContext,
  getCurrentWeekSessionCount,
  getDailyTimeMetricKey,
  getDayStats,
  getExercisePersonalRecord,
  getRecentExercisePerformances,
  getLocalStorageUsageBytes,
  hasSelectedProfile,
  isExerciseCompleted,
  loadActiveProfileId,
  loadBodyMeasurements,
  loadBodyWeightEntries,
  loadDismissedCheerIds,
  loadExerciseNotes,
  loadExerciseOverrides,
  loadManualRestDays,
  loadPartnerCheer,
  loadProfileSettings,
  loadProgressWeekKey,
  loadWeeklyProgress,
  loadWorkoutHistory,
  parseAndValidateBackup,
  saveActiveProfileId,
  saveBodyMeasurements,
  saveBodyWeightEntries,
  saveExerciseNotes,
  saveExerciseOverrides,
  saveManualRestDays,
  savePartnerCheer,
  saveProfileSettings,
  saveProgressWeekKey,
  saveWeeklyProgress,
  saveWorkoutHistory,
  setProgramStartWeek,
  type FullBackupPayload,
} from './utils/storage';
import {
  addDaysToIso,
  getLocalIsoFromTimestamp,
  getStartOfIsoWeek,
  getTodayIsoDate,
} from './utils/time';
import { useWakeLock } from './utils/wakeLock';

function resolveSessionMinutes(params: {
  manualMinutes?: number;
  activeSeconds: number;
  startedAt?: string | null;
  category: 'strength'|'cardio'|'rest';
  completedSetsCount: number;
}): number {
  if (params.manualMinutes !== undefined) return params.manualMinutes;
  if (params.activeSeconds >= 60) {
    return Math.max(10, Math.min(240, Math.round(params.activeSeconds / 60)));
  }
  if (params.startedAt) {
    const elapsedMin = Math.round(
      (Date.now() - new Date(params.startedAt).getTime()) / 60000
    );
    if (elapsedMin >= 15 && elapsedMin <= 180) {
      return elapsedMin;
    }
  }
  if (params.category === 'cardio') return 55;
  return Math.max(
    25,
    Math.min(75, Math.max(1, params.completedSetsCount) * 3 + 12)
  );
}

function updateExerciseSetsCollection(
  rawSets: SetPerformance[] | undefined,
  targetWorkingSets: number,
  mutator: (warmups: SetPerformance[], workings: SetPerformance[]) => void
): SetPerformance[] {
  const list = (rawSets ?? []).map((s) => ({ ...s }));
  const warmups = list.filter((s) => s.isWarmup);
  const workings = list.filter((s) => !s.isWarmup);
  while (workings.length < targetWorkingSets) {
    workings.push(createEmptySetPerformance());
  }
  mutator(warmups, workings);
  return [...warmups, ...workings];
}

export function App({ mockMode = false }: { mockMode?: boolean }) {
  const mockStoreRef = useRef<MockTestState | null>(null);
  if (mockMode && !mockStoreRef.current) {
    mockStoreRef.current = createMockTestState();
  }

  const profileLabels = useMemo<Record<ProfileId, string>>(
    () =>
      mockMode
        ? {'perfil-1' : 'Usuario 3','perfil-2' : 'Usuario 4'}
        : {'perfil-1' : 'Hendrick','perfil-2' : 'Ariana'},
    [mockMode]
  );

  const [needsOnboarding, setNeedsOnboarding] = useState<boolean>(() =>
    mockMode ? false : !hasSelectedProfile()
  );
  const [activeProfileId, setActiveProfileId] = useState<ProfileId>(() =>
    mockMode ? 'perfil-1' : loadActiveProfileId()
  );
  const loadedProfileRef = useRef<ProfileId>(activeProfileId);

  const [nowDate, setNowDate] = useState<Date>(() => new Date());
  const todayIsoDate = useMemo(() => getTodayIsoDate(nowDate), [nowDate]);
  const todayKey = useMemo(() => getDayKeyFromDate(nowDate), [nowDate]);
  const currentWeekKey = useMemo(() => getStartOfIsoWeek(nowDate), [nowDate]);

  const [selectedDay, setSelectedDay] = useState<DayKey>(() =>
    getDayKeyFromDate()
  );
  const [programContext, setProgramContext] = useState(() =>
    mockMode && mockStoreRef.current
      ? {
          weekNumber: mockStoreRef.current['perfil-1'].weekNumber,
          phase: 'complete' as const,
          setsCount: PHASE_CONFIG.complete.setsCount,
          startDateIso: mockStoreRef.current['perfil-1'].startDateIso,
        }
      : getAutoProgramContext(activeProfileId)
  );
  const [weeklyProgress, setWeeklyProgress] = useState<WeeklyProgressMap>(() =>
    mockMode && mockStoreRef.current
      ? mockStoreRef.current['perfil-1'].weeklyProgress
      : loadWeeklyProgress(activeProfileId)
  );
  const [profile, setProfile] = useState<UserProfileSettings>(() =>
    mockMode && mockStoreRef.current
      ? mockStoreRef.current['perfil-1'].profile
      : loadProfileSettings(activeProfileId)
  );
  const [bodyWeightEntries, setBodyWeightEntries] = useState<BodyWeightEntry[]>(
    () =>
      mockMode && mockStoreRef.current
        ? mockStoreRef.current['perfil-1'].bodyWeightEntries
        : loadBodyWeightEntries(activeProfileId)
  );
  const [bodyMeasurements, setBodyMeasurements] = useState<
    BodyMeasurementEntry[]
  >(() =>
    mockMode && mockStoreRef.current
      ? mockStoreRef.current['perfil-1'].bodyMeasurements
      : loadBodyMeasurements(activeProfileId)
  );
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutSessionLog[]>(() =>
    mockMode && mockStoreRef.current
      ? mockStoreRef.current['perfil-1'].workoutHistory
      : loadWorkoutHistory(activeProfileId)
  );
  const [exerciseNotes, setExerciseNotes] = useState<ExerciseNotesMap>(() =>
    mockMode && mockStoreRef.current
      ? mockStoreRef.current['perfil-1'].exerciseNotes
      : loadExerciseNotes(activeProfileId)
  );
  const [exerciseOverrides, setExerciseOverrides] =
    useState<ExerciseOverridesMap>(() =>
      mockMode && mockStoreRef.current
        ? mockStoreRef.current['perfil-1'].exerciseOverrides
        : loadExerciseOverrides(activeProfileId)
    );
  const [manualRestDays, setManualRestDays] = useState<string[]>(() =>
    mockMode && mockStoreRef.current
      ? mockStoreRef.current['perfil-1'].manualRestDays
      : loadManualRestDays(activeProfileId)
  );
  const [outgoingCheer, setOutgoingCheer] = useState<PartnerCheerNote | null>(
    () =>
      mockMode && mockStoreRef.current
        ? mockStoreRef.current['perfil-1'].outgoingCheer
        : loadPartnerCheer(activeProfileId)
  );
  const [dismissedCheerIds, setDismissedCheerIds] = useState<string[]>(() =>
    mockMode ? [] : loadDismissedCheerIds()
  );

  const [savedSummarySession, setSavedSummarySession] =
    useState<WorkoutSessionLog | null>(null);
  const [manualDurationByDay, setManualDurationByDay] = useState<
    Partial<Record<DayKey, number>>
  >({});

  const [menuState, setMenuState] = useState<{
    isOpen: boolean;
    tab: ProfileTab;
  }>({ isOpen: false, tab: 'weight'});

  const [historyExercise, setHistoryExercise] = useState<ExerciseItem | null>(
    null
  );
  const [plateCalcState, setPlateCalcState] = useState<{
    exercise: ExerciseItem;
    initialWeight: number | null;
  } | null>(null);
  const [zoomState, setZoomState] = useState<ZoomMediaTarget | null>(null);

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [offlineStatus, setOfflineStatus] = useState<OfflineCacheStatus>({
    supported: typeof window !== 'undefined' && 'caches' in window,
    cachedCount: 0,
    totalCount: TOTAL_EXTERNAL_MEDIA_COUNT,
    isSyncing: false,
    isReady: false,
  });
  const syncingOfflineRef = useRef(false);

  const wakeLock = useWakeLock(profile.keepScreenAwake);

  const {
    dailyTimeMetrics,
    setDailyTimeMetrics,
    currentDailyTimeMetric,
    activeTimer,
    reloadTimersForProfile,
    toggleRoutineTimer,
    ensureRoutineTimerStarted,
    resetRoutineTimer,
    startRestTimer,
    toggleRestPause,
    adjustRestSeconds,
    restartRestTimer,
    dismissRestTimer,
  } = useWorkoutTimers({
    activeProfileId,
    todayIsoDate,
    selectedDay,
    persist: !mockMode,
    initialDailyTimeMetrics:
      mockMode && mockStoreRef.current
        ? mockStoreRef.current['perfil-1'].dailyTimeMetrics
        : undefined,
  });

  // Persist profile-scoped states when active profile matches loaded ref
  useEffect(() => {
    if (loadedProfileRef.current !== activeProfileId) return;
    if (mockMode && mockStoreRef.current) {
      mockStoreRef.current[activeProfileId].weeklyProgress = weeklyProgress;
      return;
    }
    saveWeeklyProgress(weeklyProgress, activeProfileId);
  }, [weeklyProgress, activeProfileId, mockMode]);

  useEffect(() => {
    if (loadedProfileRef.current !== activeProfileId) return;
    if (mockMode && mockStoreRef.current) {
      mockStoreRef.current[activeProfileId].profile = profile;
      return;
    }
    saveProfileSettings(profile, activeProfileId);
  }, [profile, activeProfileId, mockMode]);

  useEffect(() => {
    if (loadedProfileRef.current !== activeProfileId) return;
    if (mockMode && mockStoreRef.current) {
      mockStoreRef.current[activeProfileId].bodyWeightEntries = bodyWeightEntries;
      return;
    }
    saveBodyWeightEntries(bodyWeightEntries, activeProfileId);
  }, [bodyWeightEntries, activeProfileId, mockMode]);

  useEffect(() => {
    if (loadedProfileRef.current !== activeProfileId) return;
    if (mockMode && mockStoreRef.current) {
      mockStoreRef.current[activeProfileId].bodyMeasurements = bodyMeasurements;
      return;
    }
    saveBodyMeasurements(bodyMeasurements, activeProfileId);
  }, [bodyMeasurements, activeProfileId, mockMode]);

  useEffect(() => {
    if (loadedProfileRef.current !== activeProfileId) return;
    if (mockMode && mockStoreRef.current) {
      mockStoreRef.current[activeProfileId].workoutHistory = workoutHistory;
      return;
    }
    saveWorkoutHistory(workoutHistory, activeProfileId);
  }, [workoutHistory, activeProfileId, mockMode]);

  useEffect(() => {
    if (loadedProfileRef.current !== activeProfileId) return;
    if (mockMode && mockStoreRef.current) {
      mockStoreRef.current[activeProfileId].exerciseNotes = exerciseNotes;
      return;
    }
    saveExerciseNotes(exerciseNotes, activeProfileId);
  }, [exerciseNotes, activeProfileId, mockMode]);

  useEffect(() => {
    if (loadedProfileRef.current !== activeProfileId) return;
    if (mockMode && mockStoreRef.current) {
      mockStoreRef.current[activeProfileId].exerciseOverrides = exerciseOverrides;
      return;
    }
    saveExerciseOverrides(exerciseOverrides, activeProfileId);
  }, [exerciseOverrides, activeProfileId, mockMode]);

  useEffect(() => {
    if (loadedProfileRef.current !== activeProfileId) return;
    if (mockMode && mockStoreRef.current) {
      mockStoreRef.current[activeProfileId].manualRestDays = manualRestDays;
      return;
    }
    saveManualRestDays(manualRestDays, activeProfileId);
  }, [manualRestDays, activeProfileId, mockMode]);

  useEffect(() => {
    if (loadedProfileRef.current !== activeProfileId) return;
    if (mockMode && mockStoreRef.current) {
      mockStoreRef.current[activeProfileId].outgoingCheer = outgoingCheer;
      return;
    }
    savePartnerCheer(outgoingCheer, activeProfileId);
  }, [outgoingCheer, activeProfileId, mockMode]);

  // Keep today's date & automatic ISO week reset updated if PWA remains open overnight
  useEffect(() => {
    const checkDateRollover = () => {
      const nextNow = new Date();
      const nextIso = getTodayIsoDate(nextNow);
      if (nextIso === todayIsoDate) return;

      const prevTodayKey = todayKey;
      const nextTodayKey = getDayKeyFromDate(nextNow);
      const nextWeekKey = getStartOfIsoWeek(nextNow);
      const storedWeekKey = loadProgressWeekKey(activeProfileId);

      setNowDate(nextNow);
      setProgramContext(getAutoProgramContext(activeProfileId, nextNow));

      if (storedWeekKey && storedWeekKey !== nextWeekKey) {
        setWeeklyProgress(createEmptyWeeklyProgress());
        saveProgressWeekKey(nextWeekKey, activeProfileId);
        setManualDurationByDay({});
      }

      setSelectedDay((cur) => (cur === prevTodayKey ? nextTodayKey : cur));
    };

    const intervalId = window.setInterval(checkDateRollover, 60_000);
    const handleVis = () => {
      if (document.visibilityState === 'visible') {
        checkDateRollover();
      }
    };
    document.addEventListener('visibilitychange', handleVis);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVis);
    };
  }, [todayIsoDate, todayKey, activeProfileId]);

  const reloadProfileState = useCallback(
    (targetProfileId: ProfileId) => {
      loadedProfileRef.current = targetProfileId;
      if (mockMode && mockStoreRef.current) {
        const bundle = mockStoreRef.current[targetProfileId];
        setProgramContext({
          weekNumber: bundle.weekNumber,
          phase: 'complete',
          setsCount: PHASE_CONFIG.complete.setsCount,
          startDateIso: bundle.startDateIso,
        });
        setWeeklyProgress(bundle.weeklyProgress);
        setProfile(bundle.profile);
        setBodyWeightEntries(bundle.bodyWeightEntries);
        setBodyMeasurements(bundle.bodyMeasurements);
        setWorkoutHistory(bundle.workoutHistory);
        setExerciseNotes(bundle.exerciseNotes);
        setExerciseOverrides(bundle.exerciseOverrides);
        setManualRestDays(bundle.manualRestDays);
        setOutgoingCheer(bundle.outgoingCheer);
        reloadTimersForProfile(targetProfileId, bundle.dailyTimeMetrics);
        setManualDurationByDay({});
        return;
      }
      setProgramContext(getAutoProgramContext(targetProfileId));
      setWeeklyProgress(loadWeeklyProgress(targetProfileId));
      setProfile(loadProfileSettings(targetProfileId));
      setBodyWeightEntries(loadBodyWeightEntries(targetProfileId));
      setBodyMeasurements(loadBodyMeasurements(targetProfileId));
      setWorkoutHistory(loadWorkoutHistory(targetProfileId));
      setExerciseNotes(loadExerciseNotes(targetProfileId));
      setExerciseOverrides(loadExerciseOverrides(targetProfileId));
      setManualRestDays(loadManualRestDays(targetProfileId));
      setOutgoingCheer(loadPartnerCheer(targetProfileId));
      reloadTimersForProfile(targetProfileId);
      setManualDurationByDay({});
    },
    [reloadTimersForProfile, mockMode]
  );

  const buildActivePayload = useCallback(
    (): FullBackupPayload =>
      createFullBackupPayload({
        profileId: activeProfileId,
        profile,
        bodyWeight: bodyWeightEntries,
        history: workoutHistory,
        notes: exerciseNotes,
        weeklyProgress,
        restDays: manualRestDays,
        dailyTimeMetrics,
        progressWeekKey: currentWeekKey,
        overrides: exerciseOverrides,
        bodyMeasurements,
        outgoingCheer,
      }),
    [
      activeProfileId,
      profile,
      bodyWeightEntries,
      workoutHistory,
      exerciseNotes,
      weeklyProgress,
      manualRestDays,
      dailyTimeMetrics,
      currentWeekKey,
      exerciseOverrides,
      bodyMeasurements,
      outgoingCheer,
    ]
  );

  const handleApplyMergedActivePayload = useCallback(
    (merged: FullBackupPayload) => {
      setProfile(merged.profile);
      setBodyWeightEntries(merged.bodyWeight);
      setBodyMeasurements(merged.bodyMeasurements ?? []);
      setWorkoutHistory(merged.history);
      setExerciseNotes(merged.notes);
      setExerciseOverrides(merged.overrides ?? {});
      setWeeklyProgress(merged.weeklyProgress);
      setManualRestDays(merged.restDays ?? []);
      if (merged.dailyTimeMetrics) {
        setDailyTimeMetrics(merged.dailyTimeMetrics);
      }
      if (merged.outgoingCheer !== undefined) {
        setOutgoingCheer(merged.outgoingCheer ?? null);
      }
      setProgramContext(getAutoProgramContext(activeProfileId));
    },
    [activeProfileId, setDailyTimeMetrics]
  );

  const {
    gistConfig,
    setGistConfig,
    hasActivePendingGistSync,
    isGistSyncing,
    isRefreshingPartner,
    partnerSyncError,
    partnerDataVersion,
    gistFeedback,
    markLocalMutation,
    handleCreateGist,
    handlePushActiveProfile,
    handlePullGist,
    handleRefreshPartner,
  } = useGistSync({
    activeProfileId,
    isOnline,
    buildActivePayload,
    onApplyMergedActivePayload: handleApplyMergedActivePayload,
  });

  const handleCompleteOnboarding = useCallback(
    (chosenProfileId: ProfileId) => {
      saveActiveProfileId(chosenProfileId);
      setActiveProfileId(chosenProfileId);
      reloadProfileState(chosenProfileId);
      setNeedsOnboarding(false);
    },
    [reloadProfileState]
  );

  const handleSwitchDeviceProfile = useCallback(
    (nextProfileId: ProfileId) => {
      if (!mockMode) {
        saveActiveProfileId(nextProfileId);
      }
      setActiveProfileId(nextProfileId);
      reloadProfileState(nextProfileId);
    },
    [reloadProfileState, mockMode]
  );

  const handleSyncOffline = useCallback(async () => {
    if (syncingOfflineRef.current || !navigator.onLine) return;
    syncingOfflineRef.current = true;
    setOfflineStatus((prev) => ({ ...prev, isSyncing: true }));
    try {
      const res = await warmAllOfflineMedia((cachedCount, totalCount) => {
        setOfflineStatus({
          supported: true,
          cachedCount,
          totalCount,
          isSyncing: cachedCount < totalCount,
          isReady: cachedCount >= totalCount,
        });
      });
      setOfflineStatus({
        supported: true,
        cachedCount: res.cachedCount,
        totalCount: res.totalCount,
        isSyncing: false,
        isReady: res.cachedCount >= res.totalCount,
      });
    } finally {
      syncingOfflineRef.current = false;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const handleOnline = () => {
      setIsOnline(true);
      void handleSyncOffline();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    void inspectOfflineMediaCache().then((info) => {
      if (cancelled) return;
      setOfflineStatus({
        supported: info.supported,
        cachedCount: info.cachedCount,
        totalCount: info.totalCount,
        isSyncing: false,
        isReady: info.supported && info.cachedCount >= info.totalCount,
      });
      if (
        info.supported &&
        info.cachedCount < info.totalCount &&
        navigator.onLine
      ) {
        window.setTimeout(() => {
          if (!cancelled) {
            void handleSyncOffline();
          }
        }, 800);
      }
    });

    return () => {
      cancelled = true;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [handleSyncOffline]);

  const activeWeeklyRoutine = useMemo(
    () => getWeeklyRoutineForProfile(activeProfileId),
    [activeProfileId]
  );
  const activeRoutineByDay = useMemo(
    () => getRoutineByDayForProfile(activeProfileId),
    [activeProfileId]
  );

  const { weekNumber, phase, setsCount } = programContext;
  const currentRoutine = activeRoutineByDay[selectedDay];
  const currentDayProgress = weeklyProgress[selectedDay];
  const todayRoutine = activeRoutineByDay[todayKey];
  const todayProgress = weeklyProgress[todayKey];

  const effectiveExercises = useMemo(
    () =>
      getEffectiveDayExercises(
        currentRoutine,
        currentDayProgress,
        exerciseOverrides
      ),
    [currentRoutine, currentDayProgress, exerciseOverrides]
  );

  const dayStats = useMemo(
    () =>
      getDayStats(
        currentRoutine,
        currentDayProgress,
        phase,
        exerciseOverrides
      ),
    [currentRoutine, currentDayProgress, phase, exerciseOverrides]
  );

  const weeklySessionsDone = useMemo(
    () => getCurrentWeekSessionCount(workoutHistory, nowDate),
    [workoutHistory, nowDate]
  );

  const latestWeightKg = useMemo(() => {
    if (bodyWeightEntries.length === 0) return null;
    const latest = bodyWeightEntries[bodyWeightEntries.length - 1];
    return toKg(latest.weight, profile.unit);
  }, [bodyWeightEntries, profile.unit]);

  const activeMinutes = useMemo(
    () =>
      resolveSessionMinutes({
        manualMinutes: manualDurationByDay[selectedDay],
        activeSeconds: currentDailyTimeMetric.activeSeconds,
        startedAt: currentDayProgress.startedAt,
        category: currentRoutine.category,
        completedSetsCount: dayStats.completedSetsCount,
      }),
    [
      manualDurationByDay,
      selectedDay,
      currentDailyTimeMetric.activeSeconds,
      currentDayProgress.startedAt,
      currentRoutine.category,
      dayStats.completedSetsCount,
    ]
  );

  const postCardioDone = Boolean(
    currentRoutine.optionalPostCardio &&
      currentDayProgress.cardio[currentRoutine.optionalPostCardio.id]
  );

  const calorieEstimate = useMemo(
    () =>
      estimateSessionCalories({
        day: currentRoutine,
        activeMinutes,
        completedSetsCount: dayStats.completedSetsCount,
        totalVolumeKg: toKg(dayStats.totalVolume, profile.unit),
        latestWeightKg,
        profile,
        weeklyRoutine: activeWeeklyRoutine,
        postCardioDone,
      }),
    [
      currentRoutine,
      activeMinutes,
      dayStats.completedSetsCount,
      dayStats.totalVolume,
      profile,
      latestWeightKg,
      activeWeeklyRoutine,
      postCardioDone,
    ]
  );

  const weeklyCalories = useMemo(
    () =>
      computeWeeklyCalorieSummary(
        workoutHistory,
        latestWeightKg,
        profile,
        nowDate
      ),
    [workoutHistory, latestWeightKg, profile, nowDate]
  );

  const storageBytesUsed = useMemo(
    () => getLocalStorageUsageBytes(),
    [
      weeklyProgress,
      profile,
      bodyWeightEntries,
      bodyMeasurements,
      workoutHistory,
      exerciseNotes,
      exerciseOverrides,
      manualRestDays,
      dailyTimeMetrics,
    ]
  );

  const resolveTargetSessionDate = useCallback(
    (dayState: DayProgressState): string => {
      if (selectedDay === todayKey) return todayIsoDate;
      const startedDate = getLocalIsoFromTimestamp(dayState.startedAt);
      if (startedDate && startedDate >= currentWeekKey) {
        return startedDate;
      }
      return todayIsoDate;
    },
    [selectedDay, todayKey, todayIsoDate, currentWeekKey]
  );

  const buildSessionLogSnapshot = useCallback(
    (nextDayState: DayProgressState, overrideMinutes?: number): WorkoutSessionLog | null => {
      const targetDate = resolveTargetSessionDate(nextDayState);
      const statsForNext = getDayStats(
        currentRoutine,
        nextDayState,
        phase,
        exerciseOverrides
      );
      const dayEffective = getEffectiveDayExercises(
        currentRoutine,
        nextDayState,
        exerciseOverrides
      );

      const exerciseLogs: CompletedExerciseLog[] = [];
      let totalVolume = 0;

      if (currentRoutine.category === 'strength') {
        for (const item of dayEffective) {
          const ex = item.activeExercise;
          const list = nextDayState.sets[ex.id];
          if (!list) continue;
          const loggedSets = list
            .filter((s) => s.done || s.weight !== null || s.reps !== null)
            .map((s) => ({
              weight: s.weight,
              reps: s.reps,
              ...(s.isWarmup ? { isWarmup: true } : {}),
            }));

          if (loggedSets.length > 0) {
            const exVol = calculateExerciseVolume(list);
            totalVolume += exVol;
            exerciseLogs.push({
              exerciseId: ex.id,
              name: ex.name,
              sets: loggedSets,
              ...(nextDayState.efforts?.[ex.id]
                ? { effort: nextDayState.efforts[ex.id] }
                : {}),
              totalVolume: exVol,
            });
          }
        }
      }

      const cardioCount =
        currentRoutine.category === 'cardio' && currentRoutine.cardioBlocks
          ? currentRoutine.cardioBlocks.filter(
              (b) => nextDayState.cardio[b.id]
            ).length
          : undefined;

      const isPostCardioDone = Boolean(
        currentRoutine.optionalPostCardio &&
          nextDayState.cardio[currentRoutine.optionalPostCardio.id]
      );

      const hasLoggableWork =
        exerciseLogs.length > 0 || (cardioCount ?? 0) > 0 || isPostCardioDone;
      if (!hasLoggableWork) return null;

      const metricKey = getDailyTimeMetricKey(targetDate, currentRoutine.key);
      const dayMetric = dailyTimeMetrics[metricKey] ?? currentDailyTimeMetric;

      const nextActiveMinutes = resolveSessionMinutes({
        manualMinutes: overrideMinutes ?? manualDurationByDay[selectedDay],
        activeSeconds: dayMetric.activeSeconds,
        startedAt: nextDayState.startedAt,
        category: currentRoutine.category,
        completedSetsCount: statsForNext.completedSetsCount,
      });

      const restMinutes =
        dayMetric.restSeconds >= 30
          ? Math.round(dayMetric.restSeconds / 60)
          : undefined;

      const nextCalorieEstimate = estimateSessionCalories({
        day: currentRoutine,
        activeMinutes: nextActiveMinutes,
        completedSetsCount: statsForNext.completedSetsCount,
        totalVolumeKg: toKg(Math.round(totalVolume), profile.unit),
        latestWeightKg,
        profile,
        weeklyRoutine: activeWeeklyRoutine,
        postCardioDone: isPostCardioDone,
      });

      return {
        id: `auto-${targetDate}-${currentRoutine.key}`,
        date: targetDate,
        dayKey: currentRoutine.key,
        dayTitle: `${currentRoutine.fullLabel} — ${currentRoutine.title}`,
        weekNumber,
        warmupDone: nextDayState.warmupDone,
        exercises: exerciseLogs,
        cardioCompletedCount: cardioCount,
        ...(isPostCardioDone ? { postCardioDone: true } : {}),
        unit: profile.unit,
        totalVolume: Math.round(totalVolume),
        durationMinutes: nextCalorieEstimate.activeMinutes,
        ...(restMinutes !== undefined ? { restMinutes } : {}),
        activeCalories: nextCalorieEstimate.activeCalories,
        restingUntilNextCalories: nextCalorieEstimate.restingUntilNextCalories,
        createdAt: new Date().toISOString(),
      };
    },
    [
      resolveTargetSessionDate,
      currentRoutine,
      phase,
      exerciseOverrides,
      dailyTimeMetrics,
      currentDailyTimeMetric,
      manualDurationByDay,
      selectedDay,
      profile,
      latestWeightKg,
      activeWeeklyRoutine,
      weekNumber,
    ]
  );

  const upsertAutoSessionLog = useCallback(
    (nextDayState: DayProgressState, overrideMinutes?: number) => {
      const nextLog = buildSessionLogSnapshot(nextDayState, overrideMinutes);
      if (!nextLog) return;

      setWorkoutHistory((prev) => {
        const existingIdx = prev.findIndex(
          (s) =>
            s.id === nextLog.id ||
            (s.date === nextLog.date && s.dayKey === nextLog.dayKey)
        );
        const existing = existingIdx >= 0 ? prev[existingIdx] : null;
        const mergedLog: WorkoutSessionLog = {
          ...nextLog,
          id: existing?.id ?? nextLog.id,
          createdAt: existing?.createdAt ?? nextLog.createdAt,
        };

        if (existingIdx >= 0) {
          const updated = [...prev];
          updated[existingIdx] = mergedLog;
          return updated;
        }
        return [mergedLog, ...prev];
      });
    },
    [buildSessionLogSnapshot]
  );

  const getTargetSetsForExercise = useCallback(
    (exerciseId: string, dayState: DayProgressState) =>
      Math.max(
        1,
        Math.min(
          8,
          dayState.setCounts?.[exerciseId] ??
            exerciseOverrides[exerciseId]?.targetSets ??
            setsCount
        )
      ),
    [exerciseOverrides, setsCount]
  );

  const handleToggleWarmup = () => {
    markLocalMutation();
    if (profile.autoStartRoutineTimer !== false && selectedDay === todayKey) {
      ensureRoutineTimerStarted(selectedDay);
    }
    const dayState = weeklyProgress[selectedDay];
    const nextDayState: DayProgressState = {
      ...dayState,
      startedAt: dayState.startedAt ?? new Date().toISOString(),
      warmupDone: !dayState.warmupDone,
    };
    setWeeklyProgress((prev) => ({
      ...prev,
      [selectedDay]: nextDayState,
    }));
    upsertAutoSessionLog(nextDayState);
  };

  const handleToggleSet = (
    exerciseId: string,
    slot: SetSlotTarget,
    suggestedWeight: number | null,
    suggestedReps: number | null
  ) => {
    markLocalMutation();
    if (profile.autoStartRoutineTimer !== false && selectedDay === todayKey) {
      ensureRoutineTimerStarted(selectedDay);
    }

    const dayState = weeklyProgress[selectedDay];
    const targetWorkingSets = getTargetSetsForExercise(exerciseId, dayState);
    let becameDoneWorking = false;

    const nextList = updateExerciseSetsCollection(
      dayState.sets[exerciseId],
      targetWorkingSets,
      (warmups, workings) => {
        const target =
          slot.kind === 'warmup'
            ? warmups[slot.warmupIndex]
            : workings[slot.workingIndex];
        if (!target) return;
        const nextDone = !target.done;
        target.done = nextDone;
        if (nextDone) {
          if (target.weight === null && suggestedWeight !== null) {
            target.weight = suggestedWeight;
          }
          if (target.reps === null && suggestedReps !== null) {
            target.reps = suggestedReps;
          }
          if (slot.kind === 'working') {
            becameDoneWorking = true;
          }
        }
      }
    );

    const completedNow = isExerciseCompleted(nextList, targetWorkingSets);
    const nextCollapsed = { ...dayState.collapsed };
    if (completedNow && profile.autoCollapseCompleted) {
      nextCollapsed[exerciseId] = true;
    } else if (!completedNow) {
      nextCollapsed[exerciseId] = false;
    }

    const nextDayState: DayProgressState = {
      ...dayState,
      startedAt: dayState.startedAt ?? new Date().toISOString(),
      sets: {
        ...dayState.sets,
        [exerciseId]: nextList,
      },
      collapsed: nextCollapsed,
    };

    setWeeklyProgress((prev) => ({
      ...prev,
      [selectedDay]: nextDayState,
    }));
    upsertAutoSessionLog(nextDayState);

    if (becameDoneWorking && profile.autoStartRestTimer !== false) {
      const activeEx =
        effectiveExercises.find((item) => item.activeExercise.id === exerciseId)
          ?.activeExercise ?? ALL_EXERCISES_BY_ID[exerciseId];
      if (activeEx) {
        startRestTimer(activeEx);
      }
    }
  };

  const handleUpdateSetField = (
    exerciseId: string,
    slot: SetSlotTarget,
    field: 'weight'|'reps',
    value: number | null
  ) => {
    markLocalMutation();
    const dayState = weeklyProgress[selectedDay];
    const targetWorkingSets = getTargetSetsForExercise(exerciseId, dayState);

    const nextList = updateExerciseSetsCollection(
      dayState.sets[exerciseId],
      targetWorkingSets,
      (warmups, workings) => {
        const target =
          slot.kind === 'warmup'
            ? warmups[slot.warmupIndex]
            : workings[slot.workingIndex];
        if (!target) return;
        target[field] = value;

        if (
          slot.kind === 'working' &&
          field === 'weight' &&
          slot.workingIndex === 0 &&
          value !== null
        ) {
          for (let i = 1; i < workings.length; i += 1) {
            if (!workings[i].done && workings[i].weight === null) {
              workings[i].weight = value;
            }
          }
        }
      }
    );

    const nextDayState: DayProgressState = {
      ...dayState,
      startedAt: dayState.startedAt ?? new Date().toISOString(),
      sets: {
        ...dayState.sets,
        [exerciseId]: nextList,
      },
    };

    setWeeklyProgress((prev) => ({
      ...prev,
      [selectedDay]: nextDayState,
    }));
    upsertAutoSessionLog(nextDayState);
  };

  const handleApplySuggestion = (
    exerciseId: string,
    weight: number | null,
    reps: number
  ) => {
    markLocalMutation();
    const dayState = weeklyProgress[selectedDay];
    const targetWorkingSets = getTargetSetsForExercise(exerciseId, dayState);

    const nextList = updateExerciseSetsCollection(
      dayState.sets[exerciseId],
      targetWorkingSets,
      (_warmups, workings) => {
        for (let i = 0; i < workings.length; i += 1) {
          if (!workings[i].done) {
            if (weight !== null) workings[i].weight = weight;
            workings[i].reps = reps;
          }
        }
      }
    );

    const nextDayState: DayProgressState = {
      ...dayState,
      sets: {
        ...dayState.sets,
        [exerciseId]: nextList,
      },
    };

    setWeeklyProgress((prev) => ({
      ...prev,
      [selectedDay]: nextDayState,
    }));
    upsertAutoSessionLog(nextDayState);
  };

  const handleAddWorkingSet = (exerciseId: string, currentCount: number) => {
    markLocalMutation();
    const dayState = weeklyProgress[selectedDay];
    const nextCount = Math.min(6, currentCount + 1);
    const nextList = updateExerciseSetsCollection(
      dayState.sets[exerciseId],
      nextCount,
      () => undefined
    );
    setWeeklyProgress((prev) => ({
      ...prev,
      [selectedDay]: {
        ...dayState,
        sets: { ...dayState.sets, [exerciseId]: nextList },
        setCounts: { ...(dayState.setCounts ?? {}), [exerciseId]: nextCount },
      },
    }));
  };

  const handleRemoveWorkingSet = (exerciseId: string, currentCount: number) => {
    markLocalMutation();
    const dayState = weeklyProgress[selectedDay];
    const baseSets = exerciseOverrides[exerciseId]?.targetSets ?? setsCount;
    const nextCount = Math.max(baseSets, currentCount - 1);
    const nextList = updateExerciseSetsCollection(
      dayState.sets[exerciseId],
      nextCount,
      (_warmups, workings) => {
        if (workings.length > nextCount) {
          workings.splice(nextCount);
        }
      }
    );
    const nextDayState: DayProgressState = {
      ...dayState,
      sets: { ...dayState.sets, [exerciseId]: nextList },
      setCounts: { ...(dayState.setCounts ?? {}), [exerciseId]: nextCount },
    };
    setWeeklyProgress((prev) => ({
      ...prev,
      [selectedDay]: nextDayState,
    }));
    upsertAutoSessionLog(nextDayState);
  };

  const handleAddWarmupSet = (exerciseId: string) => {
    markLocalMutation();
    const dayState = weeklyProgress[selectedDay];
    const targetWorkingSets = getTargetSetsForExercise(exerciseId, dayState);
    const nextList = updateExerciseSetsCollection(
      dayState.sets[exerciseId],
      targetWorkingSets,
      (warmups) => {
        if (warmups.length < 3) {
          warmups.push({
            ...createEmptySetPerformance(),
            isWarmup: true,
          });
        }
      }
    );
    setWeeklyProgress((prev) => ({
      ...prev,
      [selectedDay]: {
        ...dayState,
        sets: { ...dayState.sets, [exerciseId]: nextList },
      },
    }));
  };

  const handleRemoveWarmupSet = (exerciseId: string) => {
    markLocalMutation();
    const dayState = weeklyProgress[selectedDay];
    const targetWorkingSets = getTargetSetsForExercise(exerciseId, dayState);
    const nextList = updateExerciseSetsCollection(
      dayState.sets[exerciseId],
      targetWorkingSets,
      (warmups) => {
        warmups.pop();
      }
    );
    const nextDayState: DayProgressState = {
      ...dayState,
      sets: { ...dayState.sets, [exerciseId]: nextList },
    };
    setWeeklyProgress((prev) => ({
      ...prev,
      [selectedDay]: nextDayState,
    }));
    upsertAutoSessionLog(nextDayState);
  };

  const handleSetEffort = (
    exerciseId: string,
    effort: ExerciseEffort | null
  ) => {
    markLocalMutation();
    const dayState = weeklyProgress[selectedDay];
    const nextEfforts = { ...(dayState.efforts ?? {}) };
    if (effort) {
      nextEfforts[exerciseId] = effort;
    } else {
      delete nextEfforts[exerciseId];
    }
    const nextDayState: DayProgressState = {
      ...dayState,
      efforts: nextEfforts,
    };
    setWeeklyProgress((prev) => ({
      ...prev,
      [selectedDay]: nextDayState,
    }));
    upsertAutoSessionLog(nextDayState);
  };

  const handleSwapExercise = (
    baseExerciseId: string,
    targetExerciseId: string | null
  ) => {
    markLocalMutation();
    const dayState = weeklyProgress[selectedDay];
    const nextSwaps = { ...(dayState.swaps ?? {}) };
    if (targetExerciseId) {
      nextSwaps[baseExerciseId] = targetExerciseId;
    } else {
      delete nextSwaps[baseExerciseId];
    }
    setWeeklyProgress((prev) => ({
      ...prev,
      [selectedDay]: {
        ...dayState,
        swaps: nextSwaps,
      },
    }));
  };

  const handleUpdateOverride = (
    exerciseId: string,
    next: ExerciseOverride | null
  ) => {
    markLocalMutation();
    setExerciseOverrides((prev) => {
      const updated = { ...prev };
      if (!next) {
        delete updated[exerciseId];
      } else {
        updated[exerciseId] = next;
      }
      return updated;
    });
  };

  const handleChangeNote = (exerciseId: string, value: string) => {
    markLocalMutation();
    setExerciseNotes((prev) => {
      const next = { ...prev };
      if (value.trim() === '') {
        delete next[exerciseId];
      } else {
        next[exerciseId] = value;
      }
      return next;
    });
  };

  const handleToggleCollapse = (exerciseId: string) => {
    markLocalMutation();
    setWeeklyProgress((prev) => {
      const dayState = prev[selectedDay];
      const currentlyCollapsed = Boolean(dayState.collapsed[exerciseId]);
      return {
        ...prev,
        [selectedDay]: {
          ...dayState,
          collapsed: {
            ...dayState.collapsed,
            [exerciseId]: !currentlyCollapsed,
          },
        },
      };
    });
  };

  const handleToggleCardioBlock = (blockId: string) => {
    markLocalMutation();
    if (profile.autoStartRoutineTimer !== false && selectedDay === todayKey) {
      ensureRoutineTimerStarted(selectedDay);
    }
    const dayState = weeklyProgress[selectedDay];
    const nextValue = !dayState.cardio[blockId];
    const nextDayState: DayProgressState = {
      ...dayState,
      startedAt: dayState.startedAt ?? new Date().toISOString(),
      cardio: {
        ...dayState.cardio,
        [blockId]: nextValue,
      },
    };
    setWeeklyProgress((prev) => ({
      ...prev,
      [selectedDay]: nextDayState,
    }));
    upsertAutoSessionLog(nextDayState);
  };

  const handleResetDay = () => {
    markLocalMutation();
    setManualDurationByDay((prev) => {
      const next = { ...prev };
      delete next[selectedDay];
      return next;
    });
    setWeeklyProgress((prev) => ({
      ...prev,
      [selectedDay]: createEmptyDayProgress(),
    }));
  };

  const handleOpenSummary = () => {
    const targetDate = resolveTargetSessionDate(currentDayProgress);
    const saved = workoutHistory.find(
      (s) => s.date === targetDate && s.dayKey === currentRoutine.key
    );
    const snapshot = saved ?? buildSessionLogSnapshot(currentDayProgress);
    if (snapshot) {
      setSavedSummarySession(snapshot);
    }
  };

  const handleAddBodyWeight = (entry: Omit<BodyWeightEntry,'id'>) => {
    markLocalMutation();
    const newEntry: BodyWeightEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setBodyWeightEntries((prev) =>
      [...prev, newEntry].sort((a, b) => a.date.localeCompare(b.date))
    );
  };

  const handleDeleteBodyWeight = (id: string) => {
    markLocalMutation();
    setBodyWeightEntries((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddBodyMeasurement = (
    entry: Omit<BodyMeasurementEntry,'id'>
  ) => {
    markLocalMutation();
    const newEntry: BodyMeasurementEntry = {
      ...entry,
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setBodyMeasurements((prev) =>
      [...prev, newEntry].sort((a, b) => a.date.localeCompare(b.date))
    );
  };

  const handleDeleteBodyMeasurement = (id: string) => {
    markLocalMutation();
    setBodyMeasurements((prev) => prev.filter((item) => item.id !== id));
  };

  const handleDeleteHistorySession = (id: string) => {
    markLocalMutation();
    setWorkoutHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleManualRestDay = (dateIso: string) => {
    markLocalMutation();
    setManualRestDays((prev) =>
      prev.includes(dateIso)
        ? prev.filter((d) => d !== dateIso)
        : [...prev, dateIso].sort()
    );
  };

  const handleChangeWeekNumber = (targetWeek: number) => {
    markLocalMutation();
    if (mockMode && mockStoreRef.current) {
      mockStoreRef.current[activeProfileId].weekNumber = targetWeek;
      setProgramContext((prev) => ({
        ...prev,
        weekNumber: targetWeek,
        phase: targetWeek <= 2 ? 'readaptation' : 'complete',
        setsCount:
          targetWeek <= 2
            ? PHASE_CONFIG.readaptation.setsCount
            : PHASE_CONFIG.complete.setsCount,
      }));
      return;
    }
    setProgramStartWeek(targetWeek, activeProfileId);
    setProgramContext(getAutoProgramContext(activeProfileId));
  };

  const handleUpdateProfile = (nextProfile: UserProfileSettings) => {
    markLocalMutation();
    setProfile(nextProfile);
  };

  const handleChangeUnit = (nextUnit: WeightUnit) => {
    if (nextUnit === profile.unit) return;
    const prevUnit = profile.unit;
    markLocalMutation();

    setBodyWeightEntries((prev) =>
      prev.map((entry) => ({
        ...entry,
        weight: convertWeight(entry.weight, prevUnit, nextUnit, 1),
      }))
    );

    setProfile((prev) => ({
      ...prev,
      unit: nextUnit,
      targetBodyWeight:
        prev.targetBodyWeight !== null
          ? convertWeight(prev.targetBodyWeight, prevUnit, nextUnit, 1)
          : null,
    }));
  };

  const handleSendCheer = (emoji: string, message: string) => {
    markLocalMutation();
    setOutgoingCheer({
      id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      fromProfileId: activeProfileId,
      emoji,
      message,
      dateIso: todayIsoDate,
      createdAt: new Date().toISOString(),
    });
  };

  const handleDismissIncomingCheer = (cheerId: string) => {
    setDismissedCheerIds(dismissCheerId(cheerId));
  };

  const handleExportBackup = () => {
    const payload = buildActivePayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rutina-gym-${activeProfileId}-respaldo-${getTodayIsoDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (jsonText: string) => {
    const restored = parseAndValidateBackup(jsonText, activeProfileId);
    if (!restored) {
      return {
        ok: false,
        message: 'El archivo no tiene un formato de respaldo válido.',
      };
    }
    markLocalMutation();
    if (restored.programStartDate) {
      try {
        window.localStorage.setItem(
          `rutina_gym_${activeProfileId}_start_date_v1`,
          restored.programStartDate
        );
      } catch {
        // Ignore storage errors
      }
    }
    handleApplyMergedActivePayload(restored);

    return {
      ok: true,
      message: `Respaldo restaurado en ${PROFILES_LIST.find((p) => p.id === activeProfileId)?.label ?? activeProfileId} con ${restored.history.length} sesiones y ${restored.bodyWeight.length} registros de peso.`,
    };
  };

  const buildComparisonDataset = useCallback(
    (pid: ProfileId): ComparisonUserDataset => {
      const label = profileLabels[pid];
      if (pid === activeProfileId) {
        return {
          profileId: pid,
          label,
          profile,
          history: workoutHistory,
          bodyWeightEntries,
          manualRestDays,
          currentDayRoutine: todayRoutine,
          currentDayProgress: todayProgress,
          setsCount,
          hasAnySyncedData:
            workoutHistory.length > 0 || bodyWeightEntries.length > 0,
        };
      }

      if (mockMode && mockStoreRef.current) {
        const mockPartner = mockStoreRef.current[pid];
        const partnerRoutineByDay = getRoutineByDayForProfile(pid);
        return {
          profileId: pid,
          label,
          profile: mockPartner.profile,
          history: mockPartner.workoutHistory,
          bodyWeightEntries: mockPartner.bodyWeightEntries,
          manualRestDays: mockPartner.manualRestDays,
          currentDayRoutine: partnerRoutineByDay[todayKey],
          currentDayProgress: mockPartner.weeklyProgress[todayKey],
          setsCount: PHASE_CONFIG.complete.setsCount,
          hasAnySyncedData: true,
        };
      }

      const partnerProfile = loadProfileSettings(pid);
      const partnerHistory = loadWorkoutHistory(pid);
      const partnerBodyWeight = loadBodyWeightEntries(pid);
      const partnerRestDays = loadManualRestDays(pid);
      const partnerProgress = loadWeeklyProgress(pid);
      const partnerProgram = getAutoProgramContext(pid);
      const partnerRoutineByDay = getRoutineByDayForProfile(pid);
      const partnerTodayRoutine = partnerRoutineByDay[todayKey];

      return {
        profileId: pid,
        label,
        profile: partnerProfile,
        history: partnerHistory,
        bodyWeightEntries: partnerBodyWeight,
        manualRestDays: partnerRestDays,
        currentDayRoutine: partnerTodayRoutine,
        currentDayProgress: partnerProgress[todayKey],
        setsCount: partnerProgram.setsCount,
        hasAnySyncedData:
          partnerHistory.length > 0 ||
          (pid === 'perfil-2' && partnerBodyWeight.length > 0),
      };
    },
    [
      activeProfileId,
      profile,
      workoutHistory,
      bodyWeightEntries,
      manualRestDays,
      todayRoutine,
      todayProgress,
      setsCount,
      todayKey,
      partnerDataVersion,
      mockMode,
      profileLabels,
    ]
  );

  const hendrickComparison = useMemo(
    () => buildComparisonDataset('perfil-1'),
    [buildComparisonDataset]
  );
  const arianaComparison = useMemo(
    () => buildComparisonDataset('perfil-2'),
    [buildComparisonDataset]
  );

  const partnerId: ProfileId =
    activeProfileId === 'perfil-1' ? 'perfil-2' : 'perfil-1';
  const basePartnerMeta =
    PROFILES_LIST.find((p) => p.id === partnerId) ?? PROFILES_LIST[1];
  const partnerMeta = {
    ...basePartnerMeta,
    label: profileLabels[partnerId],
  };
  const partnerDataset =
    partnerId === 'perfil-1' ? hendrickComparison : arianaComparison;

  const partnerPulse = useMemo(() => {
    const trainedToday = partnerDataset.history.some(
      (s) => s.date === todayIsoDate
    );
    const liveToday =
      getLocalIsoFromTimestamp(
        partnerDataset.currentDayProgress?.startedAt
      ) === todayIsoDate;
    if (!trainedToday && !liveToday) return null;
    const planTitle = partnerDataset.currentDayRoutine?.title ?? 'Entrenando';
    const shortTitle = planTitle.split('(')[0].trim();
    return {
      label: partnerMeta.label,
      detail: `${partnerMeta.label} · ${shortTitle}`,
      dotClass: partnerMeta.accentDotClass,
    };
  }, [partnerDataset, partnerMeta, todayIsoDate]);

  const incomingCheer = useMemo(() => {
    const raw =
      mockMode && mockStoreRef.current
        ? mockStoreRef.current[partnerId].outgoingCheer
        : loadPartnerCheer(partnerId);
    if (!raw) return null;
    const yesterdayIso = addDaysToIso(todayIsoDate, -1);
    if (raw.dateIso < yesterdayIso) return null;
    if (dismissedCheerIds.includes(raw.id)) return null;
    return raw;
  }, [partnerId, todayIsoDate, dismissedCheerIds, partnerDataVersion, mockMode]);

  const nextRestTrainingDay = useMemo(() => {
    const nextKey: DayKey = selectedDay === 'mie' ? 'jue' : 'lun';
    const nextDay = activeRoutineByDay[nextKey];
    return {
      key: nextKey,
      label: `${nextDay.fullLabel} — ${nextDay.title}`,
    };
  }, [activeRoutineByDay, selectedDay]);

  const activeProfileLabel = profileLabels[activeProfileId];

  if (needsOnboarding) {
    return <ProfileOnboardingGate onSelectProfile={handleCompleteOnboarding} />;
  }

  return (
    <div className="min-h-svh bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <DayNav
        days={activeWeeklyRoutine}
        selectedDay={selectedDay}
        todayKey={todayKey}
        phase={phase}
        weeklyProgress={weeklyProgress}
        partnerPulse={partnerPulse}
        onSelectDay={setSelectedDay}
        onOpenMenu={() => setMenuState({ isOpen: true, tab: 'weight' })}
        onOpenCompare={() => setMenuState({ isOpen: true, tab: 'compare' })}
      />

      {currentRoutine.category !== 'rest' && dayStats.totalCount > 0 && (
        <div className="sticky top-0 z-30 bg-[#F8F8F6]/95 backdrop-blur-md">
          <div className="mx-auto w-full max-w-2xl px-4 py-2.5 sm:px-6 lg:max-w-5xl">
            <RoutinePinnedStatus
              day={currentRoutine}
              stats={dayStats}
              dailyTimeMetric={currentDailyTimeMetric}
              isRestTimerRunning={activeTimer?.status === 'running'}
              onToggleRoutineTimer={toggleRoutineTimer}
              onResetRoutineTimer={resetRoutineTimer}
            />
          </div>
        </div>
      )}

      <main
        id="main-content"
        className={[
          'mx-auto w-full max-w-2xl space-y-6 px-4 pt-6 sm:px-6 lg:max-w-5xl',
          activeTimer ? 'pb-40 sm:pb-32' : 'pb-14',
        ].join(' ')}
      >
        {mockMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div className="pl-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C25E00]">
                Vista Mock · /test
              </p>
              <p className="text-[13px] text-[var(--ink-secondary)]">
                Historial simulado de 3 meses (13 semanas) sin tocar tus datos reales
              </p>
            </div>
            <div className="flex items-center gap-2">
              {(['perfil-1','perfil-2'] as const).map((pid) => {
                const isActive = activeProfileId === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleSwitchDeviceProfile(pid)}
                    className={[
                      'tactile-btn min-h-[44px] rounded-lg px-3 text-[13px] font-semibold transition-colors',
                      isActive
                        ? 'border border-[#111315] bg-[#111315] text-white'
                        : 'btn-ghost',
                    ].join(' ')}
                  >
                    {profileLabels[pid]}
                  </button>
                );
              })}
              <a
                href="/"
                className="tactile-btn btn-ghost min-h-[44px] px-2.5 text-[12px] font-medium"
              >
                Salir
              </a>
            </div>
          </div>
        )}

        {incomingCheer && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 pb-4"
          >
            <button
              type="button"
              onClick={() => setMenuState({ isOpen: true, tab: 'compare'})}
              className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2.5 pl-3 text-left"
            >
              <span className="text-[18px] leading-none" aria-hidden="true">
                {incomingCheer.emoji}
              </span>
              <span className="min-w-0 text-[13px] text-[var(--ink-primary)]">
                <strong className="font-semibold text-[#C25E00]">
                  {partnerMeta.label}:
                </strong>{''}
                {incomingCheer.message}
              </span>
              <Sparkles
                className="h-3.5 w-3.5 shrink-0 text-[#C25E00]"
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={() => handleDismissIncomingCheer(incomingCheer.id)}
              aria-label="Cerrar mensaje de pareja"
              className="tactile-btn btn-ghost h-11 w-11 shrink-0 text-[#C25E00]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <DayHeaderProgress
          day={currentRoutine}
          isToday={selectedDay === todayKey}
          todayDayLabel={todayRoutine.fullLabel}
          stats={dayStats}
          unit={profile.unit}
          activeMinutes={activeMinutes}
          calorieEstimate={calorieEstimate}
          hasBodyWeightLogged={latestWeightKg !== null}
          isOnline={isOnline}
          hasPendingGistSync={hasActivePendingGistSync}
          onChangeActiveMinutes={(mins) => {
            markLocalMutation();
            setManualDurationByDay((prev) => ({
              ...prev,
              [selectedDay]: mins,
            }));
            upsertAutoSessionLog(currentDayProgress, mins);
          }}
          onOpenSummary={handleOpenSummary}
          onResetDay={handleResetDay}
        />

        {currentRoutine.category === 'strength' && (
          <>
            {currentRoutine.warmupNote && (
              <WarmupBanner
                text={currentRoutine.warmupNote}
                examples={currentRoutine.warmupExamples}
                isDone={currentDayProgress.warmupDone}
                onToggleDone={handleToggleWarmup}
                onZoomExample={(example) =>
                  setZoomState({
                    kind: 'example',
                    title: example.label,
                    subtitle: 'Calentamiento previo',
                    example,
                  })
                }
              />
            )}

            <section
              aria-label="Ejercicios del día"
              className="grid grid-cols-1 gap-y-12 lg:grid-cols-2 lg:items-start lg:gap-x-10 lg:gap-y-12"
            >
              {effectiveExercises.map((item, index) => {
                const { baseExercise, activeExercise, isSwapped } = item;
                const sets = currentDayProgress.sets[activeExercise.id] ?? [];
                const targetWorkingSets = getTargetSetsForExercise(
                  activeExercise.id,
                  currentDayProgress
                );
                const completed = isExerciseCompleted(sets, targetWorkingSets);
                const collapsed = Boolean(
                  currentDayProgress.collapsed[activeExercise.id]
                );
                const historyOptions = {
                  excludeDateIso: todayIsoDate,
                  excludeDayKey: currentRoutine.key,
                  targetUnit: profile.unit,
                };
                const recentLogs = getRecentExercisePerformances(
                  activeExercise.id,
                  workoutHistory,
                  3,
                  historyOptions
                );

                return (
                  <ExerciseCard
                    key={`${baseExercise.id}:${activeExercise.id}`}
                    index={index}
                    baseExerciseId={baseExercise.id}
                    exercise={activeExercise}
                    isSwapped={isSwapped}
                    override={exerciseOverrides[activeExercise.id]}
                    sets={sets}
                    targetWorkingSets={targetWorkingSets}
                    isCompleted={completed}
                    isCollapsed={collapsed}
                    unit={profile.unit}
                    note={exerciseNotes[activeExercise.id] ?? ''}
                    effort={currentDayProgress.efforts?.[activeExercise.id]}
                    lastLog={recentLogs[0] ?? null}
                    recentLogs={recentLogs}
                    personalRecord={getExercisePersonalRecord(
                      activeExercise.id,
                      workoutHistory,
                      historyOptions
                    )}
                    activeTimer={
                      activeTimer
                        ? {
                            exerciseId: activeTimer.exerciseId,
                            remainingSeconds: activeTimer.remainingSeconds,
                            status: activeTimer.status,
                          }
                        : null
                    }
                    onToggleSet={handleToggleSet}
                    onUpdateSetField={handleUpdateSetField}
                    onApplySuggestion={handleApplySuggestion}
                    onAddWorkingSet={handleAddWorkingSet}
                    onRemoveWorkingSet={handleRemoveWorkingSet}
                    onAddWarmupSet={handleAddWarmupSet}
                    onRemoveWarmupSet={handleRemoveWarmupSet}
                    onSetEffort={handleSetEffort}
                    onSwapExercise={handleSwapExercise}
                    onUpdateOverride={handleUpdateOverride}
                    onOpenPlateCalc={(ex, weight) =>
                      setPlateCalcState({ exercise: ex, initialWeight: weight })
                    }
                    onChangeNote={handleChangeNote}
                    onToggleCollapse={handleToggleCollapse}
                    onStartRest={startRestTimer}
                    onOpenZoom={(ex, initialMode) =>
                      setZoomState({
                        kind: 'exercise',
                        exercise: ex,
                        initialMode,
                      })
                    }
                    onOpenHistory={(ex) => setHistoryExercise(ex)}
                  />
                );
              })}
            </section>

            {currentRoutine.optionalPostCardio && (
              <PostWorkoutCardioBanner
                item={currentRoutine.optionalPostCardio}
                isDone={Boolean(
                  currentDayProgress.cardio[
                    currentRoutine.optionalPostCardio.id
                  ]
                )}
                onToggleDone={() =>
                  handleToggleCardioBlock(currentRoutine.optionalPostCardio!.id)
                }
                onZoomExample={(example) =>
                  setZoomState({
                    kind: 'example',
                    title: example.label,
                    subtitle: currentRoutine.optionalPostCardio!.title,
                    example,
                  })
                }
              />
            )}

            {currentRoutine.cooldownNote &&
              currentRoutine.cooldownExamples && (
                <CooldownBanner
                  text={currentRoutine.cooldownNote}
                  examples={currentRoutine.cooldownExamples}
                  onZoomExample={(example) =>
                    setZoomState({
                      kind: 'example',
                      title: example.label,
                      subtitle: 'Enfriamiento y estiramientos',
                      example,
                    })
                  }
                />
              )}
          </>
        )}

        {currentRoutine.category === 'cardio' && currentRoutine.cardioBlocks && (
          <CardioChecklist
            blocks={currentRoutine.cardioBlocks}
            checkedMap={currentDayProgress.cardio}
            onToggleBlock={handleToggleCardioBlock}
            onZoomExample={(example, contextTitle) =>
              setZoomState({
                kind: 'example',
                title: example.label,
                subtitle: contextTitle,
                example,
              })
            }
          />
        )}

        {currentRoutine.category === 'rest' && currentRoutine.restGuidance && (
          <RestView
            guidance={currentRoutine.restGuidance}
            nextTrainingDay={nextRestTrainingDay}
            onSelectDay={setSelectedDay}
          />
        )}

        <footer className="pt-2 text-center text-[13px] text-[var(--ink-secondary)]">
          Progreso local · Fotos vía{''}
          <a
            href="https://github.com/yuhonas/free-exercise-db"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-[#CBD2DC] underline-offset-2 hover:text-[#111418]"
          >
            free-exercise-db
          </a>{''}
          y GIFs vía{''}
          <a
            href="https://github.com/hasaneyldrm/exercises-dataset"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-[#CBD2DC] underline-offset-2 hover:text-[#111418]"
          >
            exercises-dataset
          </a>
        </footer>
      </main>

      {activeTimer && (
        <RestTimerBar
          timer={activeTimer}
          onTogglePause={toggleRestPause}
          onAdjustSeconds={adjustRestSeconds}
          onRestart={restartRestTimer}
          onDismiss={dismissRestTimer}
        />
      )}

      <ImageZoomModal
        target={zoomState}
        onClose={() => setZoomState(null)}
      />

      <ExerciseHistoryModal
        exercise={historyExercise}
        history={workoutHistory}
        unit={profile.unit}
        onClose={() => setHistoryExercise(null)}
      />

      <PlateCalculatorModal
        isOpen={plateCalcState !== null}
        exerciseName={plateCalcState?.exercise.name ?? ''}
        exerciseDbId={plateCalcState?.exercise.dbId ?? ''}
        initialWeight={plateCalcState?.initialWeight ?? null}
        unit={profile.unit}
        onClose={() => setPlateCalcState(null)}
      />

      <ProfileMenuDrawer
        isOpen={menuState.isOpen}
        initialTab={menuState.tab}
        activeProfileId={activeProfileId}
        profileLabels={mockMode ? profileLabels : undefined}
        todayKey={todayKey}
        weeklyRoutine={activeWeeklyRoutine}
        profile={profile}
        weekNumber={weekNumber}
        weeklySessionsDone={weeklySessionsDone}
        weeklyCalories={weeklyCalories}
        bodyWeightEntries={bodyWeightEntries}
        bodyMeasurements={bodyMeasurements}
        workoutHistory={workoutHistory}
        manualRestDays={manualRestDays}
        todayRoutine={todayRoutine}
        todayProgress={todayProgress}
        setsCount={setsCount}
        storageBytesUsed={storageBytesUsed}
        wakeLockSupported={wakeLock.supported}
        wakeLockActive={wakeLock.isActive}
        offlineStatus={offlineStatus}
        gistConfig={gistConfig}
        isOnline={isOnline}
        hasPendingGistSync={hasActivePendingGistSync}
        isGistSyncing={isGistSyncing}
        gistFeedback={gistFeedback}
        hendrickComparison={hendrickComparison}
        arianaComparison={arianaComparison}
        incomingCheer={incomingCheer}
        outgoingCheer={outgoingCheer}
        isRefreshingPartner={isRefreshingPartner}
        partnerSyncError={partnerSyncError}
        onClose={() => setMenuState((prev) => ({ ...prev, isOpen: false }))}
        onChangeUnit={handleChangeUnit}
        onUpdateProfile={handleUpdateProfile}
        onAddBodyWeight={handleAddBodyWeight}
        onDeleteBodyWeight={handleDeleteBodyWeight}
        onAddBodyMeasurement={handleAddBodyMeasurement}
        onDeleteBodyMeasurement={handleDeleteBodyMeasurement}
        onDeleteHistorySession={handleDeleteHistorySession}
        onToggleManualRestDay={handleToggleManualRestDay}
        onChangeWeekNumber={handleChangeWeekNumber}
        onSwitchDeviceProfile={handleSwitchDeviceProfile}
        onSendCheer={handleSendCheer}
        onDismissIncomingCheer={handleDismissIncomingCheer}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onUpdateGistConfig={setGistConfig}
        onCreateGist={handleCreateGist}
        onPushActiveProfile={handlePushActiveProfile}
        onPullGist={handlePullGist}
        onRefreshPartner={handleRefreshPartner}
        onRetryOfflineCache={() => void handleSyncOffline()}
      />

      <WorkoutSummaryModal
        session={savedSummarySession}
        dayRoutine={currentRoutine}
        dayProgress={currentDayProgress}
        setsCount={setsCount}
        unit={profile.unit}
        history={workoutHistory}
        profileLabel={activeProfileLabel}
        onOpenCalendar={() => {
          setSavedSummarySession(null);
          setMenuState({ isOpen: true, tab: 'calendar'});
        }}
        onOpenBodyMap={() => {
          setSavedSummarySession(null);
          setMenuState({ isOpen: true, tab: 'body'});
        }}
        onClose={() => setSavedSummarySession(null)}
      />
    </div>
  );
}

export default App;
