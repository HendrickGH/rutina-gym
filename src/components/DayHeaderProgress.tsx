import {
  ClipboardList,
  CloudOff,
  Flame,
  Info,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { DailyTimeMetrics, DayRoutine, WeightUnit } from '../types/routine';
import type { SessionCalorieEstimate } from '../utils/calories';
import type { DayCompletionStats } from '../utils/storage';
import { formatCountdown } from '../utils/time';

interface DayHeaderProgressProps {
  day: DayRoutine;
  isToday: boolean;
  todayDayLabel?: string;
  stats: DayCompletionStats;
  unit: WeightUnit;
  activeMinutes: number;
  calorieEstimate: SessionCalorieEstimate;
  hasBodyWeightLogged: boolean;
  isOnline: boolean;
  hasPendingGistSync: boolean;
  dailyTimeMetric: DailyTimeMetrics;
  isRestTimerRunning: boolean;
  onToggleRoutineTimer: () => void;
  onResetRoutineTimer: () => void;
  onChangeActiveMinutes: (minutes: number) => void;
  onOpenSummary: () => void;
  onResetDay: () => void;
}

const CATEGORY_TEXT_MAP: Record<DayRoutine['category'], string> = {
  strength: 'text-[#C25E00]',
  cardio: 'text-[#0369A1]',
  rest: 'text-[var(--ink-secondary)]',
};

const CATEGORY_DOT_MAP: Record<DayRoutine['category'], string> = {
  strength: 'bg-[#C25E00]',
  cardio: 'bg-[#0369A1]',
  rest: 'bg-[#9498A0]',
};

const PROGRESS_BAR_MAP: Record<DayRoutine['category'], string> = {
  strength: 'bg-[#C25E00]',
  cardio: 'bg-[#0369A1]',
  rest: 'bg-[#757A84]',
};

export function DayHeaderProgress({
  day,
  isToday,
  todayDayLabel,
  stats,
  unit,
  activeMinutes,
  calorieEstimate,
  hasBodyWeightLogged,
  isOnline,
  hasPendingGistSync,
  dailyTimeMetric,
  isRestTimerRunning,
  onToggleRoutineTimer,
  onResetRoutineTimer,
  onChangeActiveMinutes,
  onOpenSummary,
  onResetDay,
}: DayHeaderProgressProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [draftMinutes, setDraftMinutes] = useState(() => String(activeMinutes));
  const [isEditingMinutes, setIsEditingMinutes] = useState(false);

  useEffect(() => {
    setConfirmingReset(false);
  }, [day.key]);

  useEffect(() => {
    if (!isEditingMinutes) {
      setDraftMinutes(String(activeMinutes));
    }
  }, [activeMinutes, isEditingMinutes]);

  const commitMinutes = () => {
    setIsEditingMinutes(false);
    const parsed = Number(draftMinutes);
    if (!Number.isFinite(parsed) || draftMinutes.trim() === '') {
      setDraftMinutes(String(activeMinutes));
      return;
    }
    const clamped = Math.max(10, Math.min(240, Math.round(parsed)));
    setDraftMinutes(String(clamped));
    onChangeActiveMinutes(clamped);
  };

  const unitLabel = day.category === 'cardio' ? 'bloques' : 'ejercicios';
  const showProgress = day.category !== 'rest' && stats.totalCount > 0;

  return (
    <section
      aria-labelledby="day-heading"
      className="pb-2"
    >
      {/* Pure typographic eyebrow + ghost action links (zero pill boxes) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] font-semibold uppercase tracking-wider">
          <span className={`inline-flex items-center gap-1.5 ${CATEGORY_TEXT_MAP[day.category]}`}>
            <span
              className={`h-2 w-2 rounded-full ${CATEGORY_DOT_MAP[day.category]}`}
              aria-hidden="true"
            />
            {day.categoryLabel}
          </span>
          {isToday && (
            <span className="text-[#C25E00]">· Hoy</span>
          )}
          {stats.totalVolume > 0 && (
            <span className="font-mono text-[var(--ink-primary)] tabular-nums">
              · {stats.totalVolume.toLocaleString('es-ES')} {unit}
            </span>
          )}
        </div>

        {showProgress && !confirmingReset && (
          <div className="flex flex-wrap items-center gap-2">
            {stats.hasAnyCheck && (
              <button
                type="button"
                onClick={onOpenSummary}
                className="tactile-btn btn-ghost gap-1.5 px-2.5 text-[13px] font-semibold text-[#15803D]"
              >
                <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ver resumen</span>
              </button>
            )}
            <button
              type="button"
              disabled={!stats.hasAnyCheck}
              onClick={() => setConfirmingReset(true)}
              className={[
                'tactile-btn btn-ghost gap-1.5 px-2.5 text-[13px] font-medium',
                !stats.hasAnyCheck ? 'opacity-40' : '',
              ].join(' ')}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reiniciar día</span>
            </button>
          </div>
        )}
      </div>

      <h1
        id="day-heading"
        className="mt-2 text-[26px] font-semibold leading-tight tracking-tight text-[var(--ink-primary)] sm:text-[32px]"
      >
        {day.fullLabel} — {day.title}
      </h1>
      <p className="mt-1 text-[14px] leading-snug text-[var(--ink-secondary)]">
        {day.subtitle}
      </p>

      {!isToday && todayDayLabel && day.category !== 'rest' && (
        <p className="mt-3.5 flex items-start gap-2 border-l-2 border-[#C25E00] pl-3 text-[13px] leading-snug text-[var(--ink-secondary)]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C25E00]" aria-hidden="true" />
          <span>
            Estás viendo <strong className="text-[var(--ink-primary)]">{day.fullLabel}</strong>, aunque hoy es {todayDayLabel}. Si registras series aquí se guardarán como sesión realizada hoy.
          </span>
        </p>
      )}

      {/* Daily Routine Stopwatch — monumental condensed numerals directly on paper */}
      {showProgress && (
        <div className="mt-5 border-t border-[var(--divider-hairline)] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Timer
                className="h-4 w-4 text-[var(--ink-primary)]"
                aria-hidden="true"
              />
              <span className="text-[12px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                Cronómetro de rutina
              </span>
              {dailyTimeMetric.isRunning && isRestTimerRunning && (
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0369A1]">
                  · En reposo
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {(dailyTimeMetric.activeSeconds > 0 ||
                dailyTimeMetric.restSeconds > 0 ||
                dailyTimeMetric.isRunning) && (
                <button
                  type="button"
                  onClick={onResetRoutineTimer}
                  aria-label="Reiniciar cronómetro de rutina"
                  title="Reiniciar cronómetro"
                  className="tactile-btn btn-ghost h-11 w-11"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={onToggleRoutineTimer}
                className={[
                  'tactile-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 text-[13px] font-semibold',
                  dailyTimeMetric.isRunning
                    ? 'border border-[#C25E00] text-[#C25E00] hover:bg-[#C25E00]/5'
                    : 'bg-[#111315] text-white hover:bg-[#23262A]',
                ].join(' ')}
              >
                {dailyTimeMetric.isRunning ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pausar rutina</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {dailyTimeMetric.activeSeconds > 0 ||
                      dailyTimeMetric.restSeconds > 0
                        ? 'Reanudar rutina'
                        : 'Iniciar rutina'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <span className="block text-[12px] font-medium text-[var(--ink-secondary)]">
                Tiempo activo
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-[40px] font-bold leading-none tracking-wide text-[var(--ink-primary)] tabular-nums">
                  {formatCountdown(dailyTimeMetric.activeSeconds)}
                </span>
                <span className="font-mono text-[12px] text-[var(--ink-secondary)] tabular-nums">
                  {Math.floor(dailyTimeMetric.activeSeconds / 60)} min
                </span>
              </div>
            </div>

            <div className="border-l border-[var(--divider-hairline)] pl-4">
              <span className="block text-[12px] font-medium text-[var(--ink-secondary)]">
                Tiempo en reposo
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-[40px] font-bold leading-none tracking-wide text-[#0369A1] tabular-nums">
                  {formatCountdown(dailyTimeMetric.restSeconds)}
                </span>
                <span className="font-mono text-[12px] text-[var(--ink-secondary)] tabular-nums">
                  {Math.floor(dailyTimeMetric.restSeconds / 60)} min
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active & Resting Calorie Estimate */}
      {showProgress && stats.hasAnyCheck && (
        <div className="mt-5 border-t border-[var(--divider-hairline)] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              <Flame className="h-4 w-4 text-[#C25E00]" aria-hidden="true" />
              Gasto calórico estimado
            </span>

            <label className="inline-flex items-center gap-2 text-[12px] text-[var(--ink-secondary)]">
              <span>Duración</span>
              <input
                type="number"
                inputMode="numeric"
                min="10"
                max="240"
                aria-label="Duración activa en minutos"
                value={draftMinutes}
                onFocus={() => setIsEditingMinutes(true)}
                onChange={(e) => setDraftMinutes(e.target.value)}
                onBlur={commitMinutes}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
                className="field-line !min-h-[44px] !w-14 px-1 text-center font-mono font-semibold tabular-nums"
              />
              <span>min</span>
            </label>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-4">
            <div>
              <span className="block text-[12px] font-medium text-[var(--ink-secondary)]">
                Tiempo activo
              </span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-display text-[34px] font-bold leading-none tracking-wide text-[var(--ink-primary)] tabular-nums">
                  {calorieEstimate.activeCalories.toLocaleString('es-ES')}
                </span>
                <span className="font-mono text-[12px] text-[var(--ink-secondary)]">
                  kcal
                </span>
              </div>
              {calorieEstimate.postCardioCalories > 0 && (
                <span className="mt-1 block text-[12px] text-[#0369A1]">
                  +{calorieEstimate.postCardioCalories} kcal post-pesas
                </span>
              )}
            </div>

            <div className="border-l border-[var(--divider-hairline)] pl-4">
              <span className="block text-[12px] font-medium text-[var(--ink-secondary)]">
                Reposo hasta {calorieEstimate.nextTrainingLabel}
              </span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-display text-[34px] font-bold leading-none tracking-wide text-[var(--ink-primary)] tabular-nums">
                  {calorieEstimate.restingUntilNextCalories.toLocaleString('es-ES')}
                </span>
                <span className="font-mono text-[12px] text-[var(--ink-secondary)]">
                  kcal
                </span>
              </div>
            </div>
          </div>

          <p className="mt-2.5 text-[12px] text-[var(--ink-secondary)]">
            Base: {calorieEstimate.usedBodyWeightKg} kg ·{' '}
            {calorieEstimate.usedHeightCm} cm
            {!hasBodyWeightLogged && ' de referencia'} · Fórmula Mifflin-St Jeor en{' '}
            {calorieEstimate.hoursUntilNextWorkout}h.
          </p>
        </div>
      )}

      {!isOnline && (
        <div
          role="status"
          className="mt-4 flex items-start gap-2 border-l-2 border-[#C25E00] pl-3 text-[13px] font-medium text-[#C25E00]"
        >
          <CloudOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {hasPendingGistSync
              ? 'Sin conexión a internet. Tus cambios quedaron guardados localmente y se subirán al Gist automáticamente al recuperar la conexión.'
              : 'Sin conexión a internet. La app sigue funcionando offline y sincronizará con el Gist cuando vuelva la red.'}
          </span>
        </div>
      )}

      {confirmingReset && (
        <div
          role="alertdialog"
          aria-label={`Confirmar reinicio de ${day.fullLabel}`}
          className="mt-4 flex flex-col gap-3 border-l-2 border-[#B91C1C] pl-3.5 py-1 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-[13px] font-medium text-[#B91C1C]">
            ¿Limpiar todos los checks de {day.fullLabel}? Tu historial guardado no se borra.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmingReset(false)}
              className="tactile-btn btn-ghost flex-1 px-3.5 text-[13px] font-semibold text-[var(--ink-primary)] sm:flex-initial"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDay();
                setConfirmingReset(false);
              }}
              className="tactile-btn min-h-[44px] flex-1 rounded-lg bg-[#B91C1C] px-4 text-[13px] font-semibold text-white hover:bg-[#991B1B] sm:flex-initial"
            >
              Sí, reiniciar
            </button>
          </div>
        </div>
      )}

      {showProgress && (
        <div className="mt-5 border-t border-[var(--divider-hairline)] pt-4">
          <div className="flex items-baseline justify-between gap-2 text-[13px]">
            <span className="font-medium text-[var(--ink-primary)] tabular-nums">
              {stats.completedCount} / {stats.totalCount} {unitLabel} completados
            </span>
            <span
              className={[
                'font-mono text-[13px] font-semibold tabular-nums',
                stats.isFullyCompleted
                  ? 'text-[#15803D]'
                  : 'text-[var(--ink-secondary)]',
              ].join(' ')}
            >
              {stats.percentage}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={stats.percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progreso diario"
            className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-[var(--divider-hairline)]"
          >
            <div
              className={[
                'h-full rounded-full transition-[width] duration-200 ease-out',
                stats.isFullyCompleted
                  ? 'bg-[#16A34A]'
                  : PROGRESS_BAR_MAP[day.category],
              ].join(' ')}
              style={{ width: `${stats.percentage}%` }}
            />
          </div>
        </div>
      )}
    </section>
  );
}
