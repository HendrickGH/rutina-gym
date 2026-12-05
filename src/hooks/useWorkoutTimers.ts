import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  DailyTimeMetrics,
  DailyTimeMetricsMap,
  DayKey,
  ProfileId,
} from '../types/routine';
import {
  playRestCompleteChime,
  primeAudioContext,
  triggerVibration,
} from '../utils/feedback';
import {
  getDailyTimeMetricKey,
  loadDailyTimeMetrics,
  saveDailyTimeMetrics,
} from '../utils/storage';

export interface ActiveRestTimerState {
  exerciseId: string;
  exerciseName: string;
  totalSeconds: number;
  remainingSeconds: number;
  status: 'running'|'paused'|'done';
  endsAt: number | null;
}

const MAX_BACKGROUND_DELTA_SECONDS = 4 * 3600;

export function useWorkoutTimers(params: {
  activeProfileId: ProfileId;
  todayIsoDate: string;
  selectedDay: DayKey;
  persist?: boolean;
  initialDailyTimeMetrics?: DailyTimeMetricsMap;
}) {
  const {
    activeProfileId,
    todayIsoDate,
    selectedDay,
    persist = true,
    initialDailyTimeMetrics,
  } = params;
  const loadedProfileRef = useRef<ProfileId>(activeProfileId);

  const [dailyTimeMetrics, setDailyTimeMetrics] = useState<DailyTimeMetricsMap>(
    () => initialDailyTimeMetrics ?? loadDailyTimeMetrics(activeProfileId)
  );
  const [activeTimer, setActiveTimer] = useState<ActiveRestTimerState | null>(
    null
  );
  const timerAlertSentRef = useRef(false);
  const restWindowRef = useRef<{ startedAt: number; endsAt: number } | null>(
    null
  );

  const reloadTimersForProfile = useCallback(
    (targetProfileId: ProfileId, overrideMetrics?: DailyTimeMetricsMap) => {
      loadedProfileRef.current = targetProfileId;
      setDailyTimeMetrics(overrideMetrics ?? loadDailyTimeMetrics(targetProfileId));
      setActiveTimer(null);
      restWindowRef.current = null;
    },
    []
  );

  useEffect(() => {
    if (!persist) return;
    if (loadedProfileRef.current !== activeProfileId) return;
    saveDailyTimeMetrics(dailyTimeMetrics, activeProfileId);
  }, [dailyTimeMetrics, activeProfileId, persist]);

  const currentDailyMetricKey = getDailyTimeMetricKey(todayIsoDate, selectedDay);
  const currentDailyTimeMetric: DailyTimeMetrics = dailyTimeMetrics[
    currentDailyMetricKey
  ] ?? {
    date: todayIsoDate,
    dayKey: selectedDay,
    activeSeconds: 0,
    restSeconds: 0,
    isRunning: false,
    lastTickAt: null,
    updatedAt: new Date().toISOString(),
  };

  // Sync rest timer using wall-clock timestamp so screen lock / backgrounding never freezes countdown
  const syncRestTimer = useCallback(() => {
    setActiveTimer((current) => {
      if (!current || current.status !== 'running' || !current.endsAt) {
        return current;
      }
      const remaining = Math.max(
        0,
        Math.ceil((current.endsAt - Date.now()) / 1000)
      );
      if (remaining <= 0) {
        return {
          ...current,
          remainingSeconds: 0,
          status: 'done',
          endsAt: null,
        };
      }
      if (remaining === current.remainingSeconds) {
        return current;
      }
      return {
        ...current,
        remainingSeconds: remaining,
      };
    });
  }, []);

  useEffect(() => {
    if (!activeTimer || activeTimer.status !== 'running') return;
    const intervalId = window.setInterval(syncRestTimer, 250);
    return () => window.clearInterval(intervalId);
  }, [activeTimer?.status, syncRestTimer]);

  useEffect(() => {
    if (activeTimer?.status === 'done' && !timerAlertSentRef.current) {
      timerAlertSentRef.current = true;
      triggerVibration([200, 100, 200]);
      playRestCompleteChime();
    } else if (activeTimer?.status !== 'done') {
      timerAlertSentRef.current = false;
    }
  }, [activeTimer?.status]);

  // Sync daily routine stopwatch using real delta since lastTickAt
  const syncRoutineStopwatch = useCallback(() => {
    const nowMs = Date.now();
    setDailyTimeMetrics((prev) => {
      const existing = prev[currentDailyMetricKey];
      if (!existing || !existing.isRunning) return prev;

      const prevTickMs = existing.lastTickAt
        ? Date.parse(existing.lastTickAt)
        : nowMs;
      const safePrevTickMs = Number.isFinite(prevTickMs) ? prevTickMs : nowMs;
      const totalDelta = Math.floor((nowMs - safePrevTickMs) / 1000);
      if (totalDelta <= 0) return prev;

      const nowIso = new Date(nowMs).toISOString();

      // Guard against leaving the stopwatch running overnight
      if (totalDelta > MAX_BACKGROUND_DELTA_SECONDS) {
        return {
          ...prev,
          [currentDailyMetricKey]: {
            ...existing,
            isRunning: false,
            lastTickAt: null,
            updatedAt: nowIso,
          },
        };
      }

      let restDelta = 0;
      const win = restWindowRef.current;
      if (win) {
        const overlapStart = Math.max(safePrevTickMs, win.startedAt);
        const overlapEnd = Math.min(nowMs, win.endsAt);
        if (overlapEnd > overlapStart) {
          restDelta = Math.min(
            totalDelta,
            Math.round((overlapEnd - overlapStart) / 1000)
          );
        }
        if (nowMs >= win.endsAt) {
          restWindowRef.current = null;
        }
      }

      const activeDelta = Math.max(0, totalDelta - restDelta);
      const nextTickIso = new Date(
        safePrevTickMs + totalDelta * 1000
      ).toISOString();

      return {
        ...prev,
        [currentDailyMetricKey]: {
          ...existing,
          activeSeconds: existing.activeSeconds + activeDelta,
          restSeconds: existing.restSeconds + restDelta,
          lastTickAt: nextTickIso,
          updatedAt: nowIso,
        },
      };
    });
  }, [currentDailyMetricKey]);

  useEffect(() => {
    if (!currentDailyTimeMetric.isRunning) return;
    const intervalId = window.setInterval(syncRoutineStopwatch, 1000);
    return () => window.clearInterval(intervalId);
  }, [currentDailyTimeMetric.isRunning, syncRoutineStopwatch]);

  useEffect(() => {
    const handleWake = () => {
      if (document.visibilityState === 'visible') {
        syncRestTimer();
        syncRoutineStopwatch();
      }
    };
    document.addEventListener('visibilitychange', handleWake);
    window.addEventListener('focus', handleWake);
    return () => {
      document.removeEventListener('visibilitychange', handleWake);
      window.removeEventListener('focus', handleWake);
    };
  }, [syncRestTimer, syncRoutineStopwatch]);

  const toggleRoutineTimer = useCallback(() => {
    syncRoutineStopwatch();
    const nowIso = new Date().toISOString();
    setDailyTimeMetrics((prev) => {
      const existing = prev[currentDailyMetricKey] ?? {
        date: todayIsoDate,
        dayKey: selectedDay,
        activeSeconds: 0,
        restSeconds: 0,
        isRunning: false,
        lastTickAt: null,
        updatedAt: nowIso,
      };
      const nextRunning = !existing.isRunning;
      return {
        ...prev,
        [currentDailyMetricKey]: {
          ...existing,
          isRunning: nextRunning,
          lastTickAt: nextRunning ? nowIso : null,
          updatedAt: nowIso,
        },
      };
    });
  }, [currentDailyMetricKey, todayIsoDate, selectedDay, syncRoutineStopwatch]);

  const ensureRoutineTimerStarted = useCallback(
    (targetDayKey: DayKey) => {
      const key = getDailyTimeMetricKey(todayIsoDate, targetDayKey);
      const nowIso = new Date().toISOString();
      setDailyTimeMetrics((prev) => {
        const existing = prev[key];
        if (existing?.isRunning) return prev;
        if (existing && (existing.activeSeconds > 0 || existing.restSeconds > 0)) {
          return prev;
        }
        return {
          ...prev,
          [key]: {
            date: todayIsoDate,
            dayKey: targetDayKey,
            activeSeconds: existing?.activeSeconds ?? 0,
            restSeconds: existing?.restSeconds ?? 0,
            isRunning: true,
            lastTickAt: nowIso,
            updatedAt: nowIso,
          },
        };
      });
    },
    [todayIsoDate]
  );

  const resetRoutineTimer = useCallback(() => {
    const nowIso = new Date().toISOString();
    setDailyTimeMetrics((prev) => ({
      ...prev,
      [currentDailyMetricKey]: {
        date: todayIsoDate,
        dayKey: selectedDay,
        activeSeconds: 0,
        restSeconds: 0,
        isRunning: false,
        lastTickAt: null,
        updatedAt: nowIso,
      },
    }));
  }, [currentDailyMetricKey, todayIsoDate, selectedDay]);

  const startRestTimer = useCallback(
    (exercise: { id: string; name: string; restSeconds: number }) => {
      syncRoutineStopwatch();
      primeAudioContext();
      timerAlertSentRef.current = false;
      const nowMs = Date.now();
      const endsAt = nowMs + exercise.restSeconds * 1000;
      restWindowRef.current = { startedAt: nowMs, endsAt };
      setActiveTimer({
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        totalSeconds: exercise.restSeconds,
        remainingSeconds: exercise.restSeconds,
        status: 'running',
        endsAt,
      });
    },
    [syncRoutineStopwatch]
  );

  const toggleRestPause = useCallback(() => {
    syncRoutineStopwatch();
    setActiveTimer((prev) => {
      if (!prev || prev.status === 'done') return prev;
      const nowMs = Date.now();
      if (prev.status === 'running') {
        const remaining = prev.endsAt
          ? Math.max(1, Math.ceil((prev.endsAt - nowMs) / 1000))
          : prev.remainingSeconds;
        restWindowRef.current = null;
        return {
          ...prev,
          remainingSeconds: remaining,
          status: 'paused',
          endsAt: null,
        };
      }
      const endsAt = nowMs + prev.remainingSeconds * 1000;
      restWindowRef.current = { startedAt: nowMs, endsAt };
      return {
        ...prev,
        status: 'running',
        endsAt,
      };
    });
  }, [syncRoutineStopwatch]);

  const adjustRestSeconds = useCallback(
    (delta: number) => {
      syncRoutineStopwatch();
      setActiveTimer((prev) => {
        if (!prev) return prev;
        const nowMs = Date.now();
        const currentRemaining =
          prev.status === 'running' && prev.endsAt
            ? Math.max(0, Math.ceil((prev.endsAt - nowMs) / 1000))
            : prev.remainingSeconds;
        const nextSeconds = Math.max(5, currentRemaining + delta);
        const shouldRun = prev.status === 'running' || prev.status === 'done';
        const endsAt = shouldRun ? nowMs + nextSeconds * 1000 : null;
        if (shouldRun && endsAt) {
          timerAlertSentRef.current = false;
          restWindowRef.current = { startedAt: nowMs, endsAt };
        }
        return {
          ...prev,
          totalSeconds: Math.max(prev.totalSeconds, nextSeconds),
          remainingSeconds: nextSeconds,
          status: shouldRun ? 'running' : 'paused',
          endsAt,
        };
      });
    },
    [syncRoutineStopwatch]
  );

  const restartRestTimer = useCallback(() => {
    syncRoutineStopwatch();
    primeAudioContext();
    timerAlertSentRef.current = false;
    setActiveTimer((prev) => {
      if (!prev) return prev;
      const nowMs = Date.now();
      const endsAt = nowMs + prev.totalSeconds * 1000;
      restWindowRef.current = { startedAt: nowMs, endsAt };
      return {
        ...prev,
        remainingSeconds: prev.totalSeconds,
        status: 'running',
        endsAt,
      };
    });
  }, [syncRoutineStopwatch]);

  const dismissRestTimer = useCallback(() => {
    syncRoutineStopwatch();
    restWindowRef.current = null;
    setActiveTimer(null);
  }, [syncRoutineStopwatch]);

  return {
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
  };
}
