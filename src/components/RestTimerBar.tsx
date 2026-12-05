import { CheckCircle2, Pause, Play, RotateCcw, X } from 'lucide-react';
import { formatCountdown } from '../utils/time';

export interface ActiveRestTimerState {
  exerciseId: string;
  exerciseName: string;
  totalSeconds: number;
  remainingSeconds: number;
  status: 'running' | 'paused' | 'done';
}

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
          'mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border shadow-xl',
          isDone
            ? 'border-[#16A34A] bg-[#F0FDF4]'
            : 'border-[#CBD2DC] bg-white',
        ].join(' ')}
      >
        <div className="h-1 w-full bg-[#ECEFF3]">
          <div
            className={[
              'h-full transition-[width] duration-300 ease-linear',
              isDone ? 'bg-[#16A34A]' : 'bg-[#D97706]',
            ].join(' ')}
            style={{ width: isDone ? '100%' : `${progressRatio}%` }}
          />
        </div>

        <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={[
                  'flex h-12 min-w-[78px] shrink-0 items-center justify-center rounded-xl border px-2.5 font-mono text-[22px] font-semibold tabular-nums',
                  isDone
                    ? 'border-[#16A34A]/35 bg-[#DCFCE7] text-[#15803D]'
                    : 'border-[#E2E6EC] bg-[#F6F7F9] text-[#111418]',
                ].join(' ')}
              >
                {formatCountdown(timer.remainingSeconds)}
              </div>

              <div className="min-w-0">
                <p
                  className={[
                    'text-[12px] font-semibold',
                    isDone ? 'text-[#15803D]' : 'text-[#B45309]',
                  ].join(' ')}
                >
                  {isDone ? 'Descanso terminado' : 'Descansando'}
                </p>
                <p className="truncate text-[14px] font-medium text-[#111418]">
                  {timer.exerciseName}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Cerrar temporizador"
              className="tactile-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-[#525B68] hover:text-[#111418] sm:hidden"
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
                  className="tactile-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E2E6EC] bg-white px-3 text-[13px] font-semibold text-[#111418]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Repetir
                </button>
                <button
                  type="button"
                  onClick={onDismiss}
                  className="tactile-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-4 text-[13px] font-semibold text-white"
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
                  className="tactile-btn min-h-[44px] min-w-[52px] rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] px-2.5 font-mono text-[13px] font-semibold text-[#111418]"
                >
                  -15s
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustSeconds(30)}
                  className="tactile-btn min-h-[44px] min-w-[52px] rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] px-2.5 font-mono text-[13px] font-semibold text-[#111418]"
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
                  className="tactile-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#111418] px-3.5 text-[13px] font-semibold text-white sm:flex-initial"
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
              className="tactile-btn hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-[#525B68] hover:text-[#111418] sm:flex"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
