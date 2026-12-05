import { CheckCircle2, Pause, Play, RotateCcw, X } from 'lucide-react';
import type { ActiveRestTimerState } from '../hooks/useWorkoutTimers';
import { formatCountdown } from '../utils/time';

export type { ActiveRestTimerState };

interface RestTimerBarProps {
  timer: ActiveRestTimerState;
  onTogglePause: () => void;
  onAdjustSeconds: (delta: number) => void;
  onRestart: () => void;
  onDismiss: () => void;
}

export function RestTimerBar({
  timer,
  onTogglePause,
  onAdjustSeconds,
  onRestart,
  onDismiss,
}: RestTimerBarProps) {
  const isDone = timer.status === 'done';
  const progressRatio =
    timer.totalSeconds > 0
      ? Math.max(0, Math.min(100, (timer.remainingSeconds / timer.totalSeconds) * 100))
      : 0;

  return (
    <aside
      aria-label="Temporizador de descanso"
      aria-live="polite"
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(12px+env(safe-area-inset-bottom))] pt-2 sm:px-5"
    >
      <div
        className={[
          'mx-auto w-full max-w-2xl overflow-hidden rounded-xl shadow-[var(--shadow-floating)]',
          isDone ? 'bg-[#15803D] text-white' : 'bg-[#111315] text-white',
        ].join(' ')}
      >
        <div className="h-[3px] w-full bg-white/15">
          <div
            className={[
              'h-full transition-[width] duration-300 ease-linear',
              isDone ? 'bg-white' : 'bg-[#F59E0B]',
            ].join(' ')}
            style={{ width: isDone ? '100%' : `${progressRatio}%` }}
          />
        </div>

        <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="font-display min-w-[64px] shrink-0 text-[36px] font-bold leading-none tracking-wide text-white tabular-nums">
                {formatCountdown(timer.remainingSeconds)}
              </span>

              <div className="min-w-0 border-l border-white/15 pl-3.5">
                <p
                  className={[
                    'text-[11px] font-semibold uppercase tracking-wider',
                    isDone ? 'text-white/90' : 'text-[#FBBF24]',
                  ].join(' ')}
                >
                  {isDone ? 'Descanso terminado' : 'Descansando'}
                </p>
                <p className="truncate text-[14px] font-medium text-white">
                  {timer.exerciseName}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Cerrar temporizador"
              className="tactile-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white sm:hidden"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {isDone ? (
              <>
                <button
                  type="button"
                  onClick={onRestart}
                  className="tactile-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/30 px-3 text-[13px] font-semibold text-white hover:bg-white/10"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Repetir
                </button>
                <button
                  type="button"
                  onClick={onDismiss}
                  className="tactile-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-white px-4 text-[13px] font-semibold text-[#15803D] hover:bg-white/90"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Siguiente serie
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onAdjustSeconds(-15)}
                  className="tactile-btn min-h-[44px] min-w-[52px] rounded-lg px-2.5 font-mono text-[13px] font-semibold text-white/85 hover:bg-white/10 hover:text-white"
                >
                  -15s
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustSeconds(30)}
                  className="tactile-btn min-h-[44px] min-w-[52px] rounded-lg px-2.5 font-mono text-[13px] font-semibold text-white/85 hover:bg-white/10 hover:text-white"
                >
                  +30s
                </button>
                <button
                  type="button"
                  onClick={onTogglePause}
                  aria-label={
                    timer.status === 'running'
                      ? 'Pausar temporizador'
                      : 'Reanudar temporizador'
                  }
                  className="tactile-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-white px-4 text-[13px] font-semibold text-[#111315] hover:bg-white/90 sm:flex-initial"
                >
                  {timer.status === 'running' ? (
                    <>
                      <Pause className="h-4 w-4" aria-hidden="true" />
                      Pausar
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" aria-hidden="true" />
                      Seguir
                    </>
                  )}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Cerrar temporizador"
              className="tactile-btn hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white sm:flex"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
