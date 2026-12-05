import { Activity, Calendar, CheckCircle2, Flame, X } from 'lucide-react';
import { useEffect } from 'react';
import type {
  DayProgressState,
  DayRoutine,
  WeightUnit,
  WorkoutSessionLog,
} from '../types/routine';
import { BodyMuscleMap } from './BodyMuscleMap';

interface WorkoutSummaryModalProps {
  session: WorkoutSessionLog | null;
  dayRoutine: DayRoutine;
  dayProgress: DayProgressState;
  setsCount: number;
  unit: WeightUnit;
  history: WorkoutSessionLog[];
  onOpenCalendar: () => void;
  onOpenBodyMap: () => void;
  onClose: () => void;
}

export function WorkoutSummaryModal({
  session,
  dayRoutine,
  dayProgress,
  setsCount,
  unit,
  history,
  onOpenCalendar,
  onOpenBodyMap,
  onClose,
}: WorkoutSummaryModalProps) {
  useEffect(() => {
    if (!session) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session, onClose]);

  if (!session) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="workout-report-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111418]/50 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90svh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#E2E6EC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E6EC] p-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="workout-report-title"
                className="text-[17px] font-semibold text-[#111418]"
              >
                Entrenamiento guardado
              </h2>
              <p className="text-[13px] text-[#525B68]">{session.dayTitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar resumen"
            className="tactile-btn flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-[#111418]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] p-3">
              <span className="block text-[11px] text-[#525B68]">Duración</span>
              <span className="font-mono text-[17px] font-semibold text-[#111418] tabular-nums">
                {session.durationMinutes ?? 45} min
              </span>
            </div>
            <div className="rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] p-3">
              <span className="block text-[11px] text-[#525B68]">Volumen</span>
              <span className="font-mono text-[17px] font-semibold text-[#111418] tabular-nums">
                {session.totalVolume.toLocaleString('es-ES')} {unit}
              </span>
            </div>
            <div className="rounded-xl border border-[#E2E6EC] bg-[#FFFBEB] p-3">
              <span className="flex items-center gap-1 text-[11px] text-[#B45309]">
                <Flame className="h-3 w-3" aria-hidden="true" />
                Activas
              </span>
              <span className="font-mono text-[17px] font-semibold text-[#B45309] tabular-nums">
                {session.activeCalories ?? 0} kcal
              </span>
            </div>
          </div>

          {dayRoutine.category === 'strength' && (
            <div>
              <p className="mb-2 text-[13px] font-semibold text-[#111418]">
                Músculos trabajados en esta sesión
              </p>
              <BodyMuscleMap
                compact
                forcedWindow="today"
                history={history}
                currentDayRoutine={dayRoutine}
                currentDayProgress={dayProgress}
                setsCount={setsCount}
                unit={unit}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenCalendar}
              className="tactile-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] px-3 text-[13px] font-semibold text-[#111418]"
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Ver calendario
            </button>
            <button
              type="button"
              onClick={onOpenBodyMap}
              className="tactile-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#111418] px-3 text-[13px] font-semibold text-white"
            >
              <Activity className="h-4 w-4" aria-hidden="true" />
              Mapa completo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
