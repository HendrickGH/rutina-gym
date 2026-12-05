import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CardioChecklist } from './components/CardioChecklist';
import { DayHeaderProgress } from './components/DayHeaderProgress';
import { DayNav } from './components/DayNav';
import { ExerciseCard } from './components/ExerciseCard';
import { ExerciseHistoryModal } from './components/ExerciseHistoryModal';
import { ImageZoomModal } from './components/ImageZoomModal';
import {
  ProfileMenuDrawer,
  type ProfileTab,
} from './components/ProfileMenuDrawer';
import {
  RestTimerBar,
  type ActiveRestTimerState,
} from './components/RestTimerBar';
import { RestView } from './components/RestView';
import { WarmupBanner } from './components/WarmupBanner';
import { WorkoutSummaryModal } from './components/WorkoutSummaryModal';
import {
  ROUTINE_BY_DAY,
  WEEKLY_ROUTINE,
  createEmptyDayProgress,
  getDayKeyFromDate,
} from './data/routine';
import type {
  BodyWeightEntry,
  CompletedExerciseLog,
  DayKey,
  ExerciseItem,
  ExerciseMediaMode,
  ExerciseNotesMap,
  SetTuple,
  UserProfileSettings,
  WeeklyProgressMap,
  WorkoutSessionLog,
} from './types/routine';
import {
  computeWeeklyCalorieSummary,
  estimateSessionCalories,
  toKg,
} from './utils/calories';
import {
  playRestCompleteChime,
  primeAudioContext,
  triggerVibration,
} from './utils/feedback';
import {
  inspectOfflineMediaCache,
  warmAllOfflineMedia,
  type OfflineCacheStatus,
} from './utils/offlineCache';
import {
  calculateExerciseVolume,
  createEmptySetTuple,
  createFullBackupPayload,
  getAutoProgramContext,
  getCurrentWeekSessionCount,
  getDayStats,
  getExercisePersonalRecord,
  getLastExercisePerformance,
  getLocalStorageUsageBytes,
  isExerciseCompleted,
  loadBodyWeightEntries,
  loadExerciseNotes,
  loadManualRestDays,
  loadProfileSettings,
  loadWeeklyProgress,
  loadWorkoutHistory,
  parseAndValidateBackup,
  saveBodyWeightEntries,
  saveExerciseNotes,
  saveManualRestDays,
  saveProfileSettings,
  saveWeeklyProgress,
  saveWorkoutHistory,
  setProgramStartWeek,
} from './utils/storage';
import { getTodayIsoDate } from './utils/time';
import { useWakeLock } from './utils/wakeLock';

const NEXT_TRAINING_BY_REST_DAY: Record<'mie' | 'dom', { key: DayKey; label: string }> = {
  mie: { key: 'jue', label: 'Jueves — Pierna y Core' },
  dom: { key: 'lun', label: 'Lunes — Cardio Zona 2' },
};

export function App() {
  const [todayKey] = useState<DayKey>(() => getDayKeyFromDate());
  const [selectedDay, setSelectedDay] = useState<DayKey>(() => getDayKeyFromDate());
  const [programContext, setProgramContext] = useState(() =>
    getAutoProgramContext()
  );
  const [weeklyProgress, setWeeklyProgress] = useState<WeeklyProgressMap>(() =>
    loadWeeklyProgress()
  );
  const [profile, setProfile] = useState<UserProfileSettings>(() =>
    loadProfileSettings()
  );
  const [bodyWeightEntries, setBodyWeightEntries] = useState<BodyWeightEntry[]>(
    () => loadBodyWeightEntries()
  );
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutSessionLog[]>(() =>
    loadWorkoutHistory()
  );
  const [exerciseNotes, setExerciseNotes] = useState<ExerciseNotesMap>(() =>
    loadExerciseNotes()
  );
  const [manualRestDays, setManualRestDays] = useState<string[]>(() =>
    loadManualRestDays()
  );
  const [savedSummarySession, setSavedSummarySession] =
    useState<WorkoutSessionLog | null>(null);

  const [manualDurationByDay, setManualDurationByDay] = useState<
    Partial<Record<DayKey, number>>
  >({});

  const [menuState, setMenuState] = useState<{
    isOpen: boolean;
    tab: ProfileTab;
  }>({ isOpen: false, tab: 'weight' });

  const [historyExercise, setHistoryExercise] = useState<ExerciseItem | null>(
    null
  );
  const [justSavedSession, setJustSavedSession] = useState(false);

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [offlineStatus, setOfflineStatus] = useState<OfflineCacheStatus>({
    supported: true,
    cachedCount: 0,
    totalCount: 72,
    isSyncing: false,
    isReady: false,
  });

  const [zoomState, setZoomState] = useState<{
    exercise: ExerciseItem;
    initialMode: ExerciseMediaMode;
  } | null>(null);

  const [activeTimer, setActiveTimer] = useState<ActiveRestTimerState | null>(
    null
  );
  const timerAlertSentRef = useRef(false);
  const syncingRef = useRef(false);

  const wakeLock = useWakeLock(profile.keepScreenAwake);

  useEffect(() => {
    saveWeeklyProgress(weeklyProgress);
  }, [weeklyProgress]);

  useEffect(() => {
    saveProfileSettings(profile);
  }, [profile]);

  useEffect(() => {
    saveBodyWeightEntries(bodyWeightEntries);
  }, [bodyWeightEntries]);

  useEffect(() => {
    saveWorkoutHistory(workoutHistory);
  }, [workoutHistory]);

  useEffect(() => {
    saveExerciseNotes(exerciseNotes);
  }, [exerciseNotes]);

  useEffect(() => {
    saveManualRestDays(manualRestDays);
  }, [manualRestDays]);

  useEffect(() => {
    setJustSavedSession(false);
  }, [selectedDay]);

  const handleSyncOffline = useCallback(async () => {
    if (syncingRef.current || !navigator.onLine) {
      return;
    }
    syncingRef.current = true;
    setOfflineStatus((prev) => ({ ...prev, isSyncing: true }));

    try {
      const result = await warmAllOfflineMedia((cachedCount, totalCount) => {
        setOfflineStatus({
          supported: true,
          cachedCount,
          totalCount,
          isSyncing: cachedCount < totalCount,
          isReady: totalCount > 0 && cachedCount >= totalCount,
        });
      });

      setOfflineStatus({
        supported: true,
        cachedCount: result.cachedCount,
        totalCount: result.totalCount,
        isSyncing: false,
        isReady: result.totalCount > 0 && result.cachedCount >= result.totalCount,
      });
    } finally {
      syncingRef.current = false;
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
        isReady: info.totalCount > 0 && info.cachedCount >= info.totalCount,
      });

      if (info.supported && info.cachedCount < info.totalCount && navigator.onLine) {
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

  useEffect(() => {
    if (!activeTimer || activeTimer.status !== 'running') {
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveTimer((current) => {
        if (!current || current.status !== 'running') {
          return current;
        }
        if (current.remainingSeconds <= 1) {
          return {
            ...current,
            remainingSeconds: 0,
            status: 'done',
          };
        }
        return {
          ...current,
          remainingSeconds: current.remainingSeconds - 1,
        };
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [activeTimer?.status]);

  useEffect(() => {
    if (activeTimer?.status === 'done' && !timerAlertSentRef.current) {
      timerAlertSentRef.current = true;
      triggerVibration([200, 100, 200]);
      playRestCompleteChime();
    } else if (activeTimer?.status !== 'done') {
      timerAlertSentRef.current = false;
    }
  }, [activeTimer?.status]);

  const { weekNumber, phase, setsCount } = programContext;
  const currentRoutine = ROUTINE_BY_DAY[selectedDay];
  const currentDayProgress = weeklyProgress[selectedDay];

  const dayStats = useMemo(
    () => getDayStats(currentRoutine, currentDayProgress, phase),
    [currentRoutine, currentDayProgress, phase]
  );

  const weeklySessionsDone = useMemo(
    () => getCurrentWeekSessionCount(workoutHistory),
    [workoutHistory]
  );

  const latestWeightKg = useMemo(() => {
    if (bodyWeightEntries.length === 0) return null;
    const latest = bodyWeightEntries[bodyWeightEntries.length - 1];
    return toKg(latest.weight, profile.unit);
  }, [bodyWeightEntries, profile.unit]);

  const activeMinutes = useMemo(() => {
    const manual = manualDurationByDay[selectedDay];
    if (manual !== undefined) return manual;

    if (currentDayProgress.startedAt) {
      const elapsedMin = Math.round(
        (Date.now() - new Date(currentDayProgress.startedAt).getTime()) / 60000
      );
      if (elapsedMin >= 15 && elapsedMin <= 180) {
        return elapsedMin;
      }
    }

    if (currentRoutine.category === 'cardio') return 55;
    return Math.max(25, Math.min(75, Math.max(1, dayStats.completedSetsCount) * 3 + 12));
  }, [
    manualDurationByDay,
    selectedDay,
    currentDayProgress.startedAt,
    currentRoutine.category,
    dayStats.completedSetsCount,
  ]);

  const calorieEstimate = useMemo(
    () =>
      estimateSessionCalories({
        day: currentRoutine,
        activeMinutes,
        completedSetsCount: dayStats.completedSetsCount,
        totalVolumeKg: toKg(dayStats.totalVolume, profile.unit),
        latestWeightKg,
        profile,
      }),
    [
      currentRoutine,
      activeMinutes,
      dayStats.completedSetsCount,
      dayStats.totalVolume,
      profile,
      latestWeightKg,
    ]
  );

  const weeklyCalories = useMemo(
    () => computeWeeklyCalorieSummary(workoutHistory, latestWeightKg, profile),
    [workoutHistory, latestWeightKg, profile]
  );

  const storageBytesUsed = useMemo(() => getLocalStorageUsageBytes(), [
    weeklyProgress,
    profile,
    bodyWeightEntries,
    workoutHistory,
    exerciseNotes,
    manualRestDays,
  ]);

  const handleToggleWarmup = () => {
    setJustSavedSession(false);
    setWeeklyProgress((prev) => {
      const dayState = prev[selectedDay];
      const nextWarmup = !dayState.warmupDone;
      return {
        ...prev,
        [selectedDay]: {
          ...dayState,
          startedAt: dayState.startedAt ?? new Date().toISOString(),
          warmupDone: nextWarmup,
        },
      };
    });
  };

  const handleToggleSet = (
    exerciseId: string,
    setIndex: number,
    suggestedWeight: number | null,
    suggestedReps: number | null
  ) => {
    setJustSavedSession(false);
    setWeeklyProgress((prev) => {
      const dayState = prev[selectedDay];
      const existing = dayState.sets[exerciseId] ?? createEmptySetTuple();
      const nextSets: SetTuple = existing.map((s) => ({ ...s })) as SetTuple;
      const target = nextSets[setIndex];

      const nextDone = !target.done;
      target.done = nextDone;
      if (nextDone) {
        if (target.weight === null && suggestedWeight !== null) {
          target.weight = suggestedWeight;
        }
        if (target.reps === null && suggestedReps !== null) {
          target.reps = suggestedReps;
        }
      }

      const completedNow = isExerciseCompleted(nextSets, setsCount);
      const nextCollapsed = { ...dayState.collapsed };
      if (!completedNow) {
        nextCollapsed[exerciseId] = false;
      }

      return {
        ...prev,
        [selectedDay]: {
          ...dayState,
          startedAt: dayState.startedAt ?? new Date().toISOString(),
          sets: {
            ...dayState.sets,
            [exerciseId]: nextSets,
          },
          collapsed: nextCollapsed,
        },
      };
    });
  };

  const handleUpdateSetField = (
    exerciseId: string,
    setIndex: number,
    field: 'weight' | 'reps',
    value: number | null
  ) => {
    setJustSavedSession(false);
    setWeeklyProgress((prev) => {
      const dayState = prev[selectedDay];
      const existing = dayState.sets[exerciseId] ?? createEmptySetTuple();
      const nextSets: SetTuple = existing.map((s) => ({ ...s })) as SetTuple;
      nextSets[setIndex][field] = value;

      if (field === 'weight' && setIndex === 0 && value !== null) {
        for (let i = 1; i < setsCount; i += 1) {
          if (!nextSets[i].done && nextSets[i].weight === null) {
            nextSets[i].weight = value;
          }
        }
      }

      return {
        ...prev,
        [selectedDay]: {
          ...dayState,
          startedAt: dayState.startedAt ?? new Date().toISOString(),
          sets: {
            ...dayState.sets,
            [exerciseId]: nextSets,
          },
        },
      };
    });
  };

  const handleApplySuggestion = (
    exerciseId: string,
    weight: number | null,
    reps: number
  ) => {
    setJustSavedSession(false);
    setWeeklyProgress((prev) => {
      const dayState = prev[selectedDay];
      const existing = dayState.sets[exerciseId] ?? createEmptySetTuple();
      const nextSets: SetTuple = existing.map((s) => ({ ...s })) as SetTuple;

      for (let i = 0; i < setsCount; i += 1) {
        if (!nextSets[i].done) {
          if (weight !== null) nextSets[i].weight = weight;
          nextSets[i].reps = reps;
        }
      }

      return {
        ...prev,
        [selectedDay]: {
          ...dayState,
          sets: {
            ...dayState.sets,
            [exerciseId]: nextSets,
          },
        },
      };
    });
  };

  const handleChangeNote = (exerciseId: string, value: string) => {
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
    setJustSavedSession(false);
    setWeeklyProgress((prev) => {
      const dayState = prev[selectedDay];
      const nextValue = !dayState.cardio[blockId];
      return {
        ...prev,
        [selectedDay]: {
          ...dayState,
          startedAt: dayState.startedAt ?? new Date().toISOString(),
          cardio: {
            ...dayState.cardio,
            [blockId]: nextValue,
          },
        },
      };
    });
  };

  const handleSaveSession = () => {
    const todayIso = getTodayIsoDate();
    const exerciseLogs: CompletedExerciseLog[] = [];
    let totalVolume = 0;

    if (currentRoutine.category === 'strength' && currentRoutine.exercises) {
      for (const ex of currentRoutine.exercises) {
        const tuple = currentDayProgress.sets[ex.id];
        if (!tuple) continue;
        const loggedSets = tuple
          .slice(0, setsCount)
          .filter((s) => s.done || s.weight !== null || s.reps !== null)
          .map((s) => ({ weight: s.weight, reps: s.reps }));

        if (loggedSets.length > 0) {
          const exVol = calculateExerciseVolume(tuple, setsCount);
          totalVolume += exVol;
          exerciseLogs.push({
            exerciseId: ex.id,
            name: ex.name,
            sets: loggedSets,
            totalVolume: exVol,
          });
        }
      }
    }

    const cardioCount =
      currentRoutine.category === 'cardio' && currentRoutine.cardioBlocks
        ? currentRoutine.cardioBlocks.filter((b) => currentDayProgress.cardio[b.id])
            .length
        : undefined;

    const newLog: WorkoutSessionLog = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: todayIso,
      dayKey: currentRoutine.key,
      dayTitle: `${currentRoutine.fullLabel} — ${currentRoutine.title}`,
      weekNumber,
      warmupDone: currentDayProgress.warmupDone,
      exercises: exerciseLogs,
      cardioCompletedCount: cardioCount,
      totalVolume: Math.round(totalVolume),
      durationMinutes: calorieEstimate.activeMinutes,
      activeCalories: calorieEstimate.activeCalories,
      restingUntilNextCalories: calorieEstimate.restingUntilNextCalories,
      createdAt: new Date().toISOString(),
    };

    setWorkoutHistory((prev) => [newLog, ...prev]);
    setJustSavedSession(true);
    setSavedSummarySession(newLog);
  };

  const handleResetDay = () => {
    setJustSavedSession(false);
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

  const handleStartRest = (exercise: ExerciseItem) => {
    primeAudioContext();
    timerAlertSentRef.current = false;
    setActiveTimer({
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      totalSeconds: exercise.restSeconds,
      remainingSeconds: exercise.restSeconds,
      status: 'running',
    });
  };

  const handleToggleTimerPause = () => {
    setActiveTimer((prev) => {
      if (!prev || prev.status === 'done') return prev;
      return {
        ...prev,
        status: prev.status === 'running' ? 'paused' : 'running',
      };
    });
  };

  const handleAdjustTimer = (delta: number) => {
    setActiveTimer((prev) => {
      if (!prev) return prev;
      const nextSeconds = Math.max(5, prev.remainingSeconds + delta);
      return {
        ...prev,
        totalSeconds: Math.max(prev.totalSeconds, nextSeconds),
        remainingSeconds: nextSeconds,
        status: prev.status === 'done' ? 'running' : prev.status,
      };
    });
  };

  const handleRestartTimer = () => {
    primeAudioContext();
    timerAlertSentRef.current = false;
    setActiveTimer((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        remainingSeconds: prev.totalSeconds,
        status: 'running',
      };
    });
  };

  const handleAddBodyWeight = (entry: Omit<BodyWeightEntry, 'id'>) => {
    const newEntry: BodyWeightEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setBodyWeightEntries((prev) =>
      [...prev, newEntry].sort((a, b) => a.date.localeCompare(b.date))
    );
  };

  const handleDeleteBodyWeight = (id: string) => {
    setBodyWeightEntries((prev) => prev.filter((item) => item.id !== id));
  };

  const handleDeleteHistorySession = (id: string) => {
    setWorkoutHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleManualRestDay = (dateIso: string) => {
    setManualRestDays((prev) =>
      prev.includes(dateIso)
        ? prev.filter((d) => d !== dateIso)
        : [...prev, dateIso].sort()
    );
  };

  const handleChangeWeekNumber = (targetWeek: number) => {
    setProgramStartWeek(targetWeek);
    setProgramContext(getAutoProgramContext());
  };

  const handleExportBackup = () => {
    const payload = createFullBackupPayload({
      profile,
      bodyWeight: bodyWeightEntries,
      history: workoutHistory,
      notes: exerciseNotes,
      weeklyProgress,
      restDays: manualRestDays,
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rutina-gym-respaldo-${getTodayIsoDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (jsonText: string) => {
    const restored = parseAndValidateBackup(jsonText);
    if (!restored) {
      return {
        ok: false,
        message: 'El archivo no tiene un formato de respaldo válido.',
      };
    }
    setProfile(restored.profile);
    setBodyWeightEntries(restored.bodyWeight);
    setWorkoutHistory(restored.history);
    setExerciseNotes(restored.notes);
    setWeeklyProgress(restored.weeklyProgress);
    setManualRestDays(restored.restDays ?? []);
    setProgramContext(getAutoProgramContext());

    return {
      ok: true,
      message: `Respaldo restaurado (${restored.history.length} sesiones, ${restored.bodyWeight.length} registros de peso).`,
    };
  };

  return (
    <div className="min-h-svh bg-[#F6F7F9] text-[#111418]">
      <DayNav
        days={WEEKLY_ROUTINE}
        selectedDay={selectedDay}
        todayKey={todayKey}
        weekNumber={weekNumber}
        setsCount={setsCount}
        phase={phase}
        weeklyProgress={weeklyProgress}
        isOnline={isOnline}
        offlineStatus={offlineStatus}
        onSelectDay={setSelectedDay}
        onSyncOffline={() => void handleSyncOffline()}
        onOpenMenu={() => setMenuState({ isOpen: true, tab: 'weight' })}
      />

      <main
        id="main-content"
        className={[
          'mx-auto w-full max-w-2xl space-y-4 px-3 pt-4 sm:px-5 lg:max-w-5xl',
          activeTimer ? 'pb-40 sm:pb-32' : 'pb-12',
        ].join(' ')}
      >
        <DayHeaderProgress
          day={currentRoutine}
          isToday={selectedDay === todayKey}
          stats={dayStats}
          unit={profile.unit}
          activeMinutes={activeMinutes}
          calorieEstimate={calorieEstimate}
          hasBodyWeightLogged={latestWeightKg !== null}
          justSavedSession={justSavedSession}
          onChangeActiveMinutes={(mins) =>
            setManualDurationByDay((prev) => ({ ...prev, [selectedDay]: mins }))
          }
          onSaveSession={handleSaveSession}
          onResetDay={handleResetDay}
          onOpenHistory={() => setMenuState({ isOpen: true, tab: 'calendar' })}
        />

        {currentRoutine.category === 'strength' && (
          <>
            {currentRoutine.warmupNote && (
              <WarmupBanner
                text={currentRoutine.warmupNote}
                isDone={currentDayProgress.warmupDone}
                onToggleDone={handleToggleWarmup}
              />
            )}

            <section
              aria-label="Ejercicios del día"
              className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start"
            >
              {currentRoutine.exercises?.map((exercise, index) => {
                const sets = currentDayProgress.sets[exercise.id] ?? createEmptySetTuple();
                const completed = isExerciseCompleted(sets, setsCount);
                const collapsed = Boolean(currentDayProgress.collapsed[exercise.id]);

                return (
                  <ExerciseCard
                    key={exercise.id}
                    index={index}
                    exercise={exercise}
                    sets={sets}
                    activeSetsCount={setsCount}
                    isCompleted={completed}
                    isCollapsed={collapsed}
                    unit={profile.unit}
                    note={exerciseNotes[exercise.id] ?? ''}
                    lastLog={getLastExercisePerformance(exercise.id, workoutHistory)}
                    personalRecord={getExercisePersonalRecord(
                      exercise.id,
                      workoutHistory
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
                    onChangeNote={handleChangeNote}
                    onToggleCollapse={handleToggleCollapse}
                    onStartRest={handleStartRest}
                    onOpenZoom={(ex, initialMode) =>
                      setZoomState({ exercise: ex, initialMode })
                    }
                    onOpenHistory={(ex) => setHistoryExercise(ex)}
                  />
                );
              })}
            </section>
          </>
        )}

        {currentRoutine.category === 'cardio' && currentRoutine.cardioBlocks && (
          <CardioChecklist
            blocks={currentRoutine.cardioBlocks}
            checkedMap={currentDayProgress.cardio}
            onToggleBlock={handleToggleCardioBlock}
          />
        )}

        {currentRoutine.category === 'rest' && currentRoutine.restGuidance && (
          <RestView
            guidance={currentRoutine.restGuidance}
            nextTrainingDay={
              NEXT_TRAINING_BY_REST_DAY[selectedDay === 'mie' ? 'mie' : 'dom']
            }
            onSelectDay={setSelectedDay}
          />
        )}

        <footer className="pt-2 text-center text-[13px] text-[#525B68]">
          Progreso local · Fotos vía{' '}
          <a
            href="https://github.com/yuhonas/free-exercise-db"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-[#CBD2DC] underline-offset-2 hover:text-[#111418]"
          >
            free-exercise-db
          </a>{' '}
          y GIFs vía{' '}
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
          onTogglePause={handleToggleTimerPause}
          onAdjustSeconds={handleAdjustTimer}
          onRestart={handleRestartTimer}
          onDismiss={() => setActiveTimer(null)}
        />
      )}

      <ImageZoomModal
        exercise={zoomState?.exercise ?? null}
        initialMode={zoomState?.initialMode ?? 'start'}
        onClose={() => setZoomState(null)}
      />

      <ExerciseHistoryModal
        exercise={historyExercise}
        history={workoutHistory}
        unit={profile.unit}
        onClose={() => setHistoryExercise(null)}
      />

      <ProfileMenuDrawer
        isOpen={menuState.isOpen}
        initialTab={menuState.tab}
        profile={profile}
        weekNumber={weekNumber}
        weeklySessionsDone={weeklySessionsDone}
        weeklyCalories={weeklyCalories}
        bodyWeightEntries={bodyWeightEntries}
        workoutHistory={workoutHistory}
        manualRestDays={manualRestDays}
        currentDayRoutine={currentRoutine}
        currentDayProgress={currentDayProgress}
        setsCount={setsCount}
        storageBytesUsed={storageBytesUsed}
        wakeLockSupported={wakeLock.supported}
        wakeLockActive={wakeLock.isActive}
        onClose={() => setMenuState((prev) => ({ ...prev, isOpen: false }))}
        onUpdateProfile={setProfile}
        onAddBodyWeight={handleAddBodyWeight}
        onDeleteBodyWeight={handleDeleteBodyWeight}
        onDeleteHistorySession={handleDeleteHistorySession}
        onToggleManualRestDay={handleToggleManualRestDay}
        onChangeWeekNumber={handleChangeWeekNumber}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
      />

      <WorkoutSummaryModal
        session={savedSummarySession}
        dayRoutine={currentRoutine}
        dayProgress={currentDayProgress}
        setsCount={setsCount}
        unit={profile.unit}
        history={workoutHistory}
        onOpenCalendar={() => {
          setSavedSummarySession(null);
          setMenuState({ isOpen: true, tab: 'calendar' });
        }}
        onOpenBodyMap={() => {
          setSavedSummarySession(null);
          setMenuState({ isOpen: true, tab: 'body' });
        }}
        onClose={() => setSavedSummarySession(null)}
      />
    </div>
  );
}

export default App;
