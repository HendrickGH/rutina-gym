import {
  Activity,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Flame,
  Footprints,
  Share2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useDialogFocus } from '../hooks/useDialogFocus';
import type {
  DayProgressState,
  DayRoutine,
  WeightUnit,
  WorkoutSessionLog,
} from '../types/routine';
import { getSessionDeltaVsPrevious } from '../utils/analytics';
import { getExercisePersonalRecord } from '../utils/storage';
import { BodyMuscleMap } from './BodyMuscleMap';

interface WorkoutSummaryModalProps {
  session: WorkoutSessionLog | null;
  dayRoutine: DayRoutine;
  dayProgress: DayProgressState;
  setsCount: number;
  unit: WeightUnit;
  history: WorkoutSessionLog[];
  profileLabel?: string;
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
  profileLabel,
  onOpenCalendar,
  onOpenBodyMap,
  onClose,
}: WorkoutSummaryModalProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useDialogFocus(session !== null, onClose, dialogRef);

  useEffect(() => {
    if (session) {
      setCopiedSummary(false);
    }
  }, [session]);

  const sessionDelta = useMemo(
    () => (session ? getSessionDeltaVsPrevious(session, history) : null),
    [session, history]
  );

  const achievedPrs = useMemo(() => {
    if (!session) return [];
    const prs: Array<{ name: string; weight: number }> = [];
    for (const ex of session.exercises) {
      const priorPr = getExercisePersonalRecord(ex.exerciseId, history, {
        excludeDateIso: session.date,
        excludeDayKey: session.dayKey,
        targetUnit: unit,
      });
      if (priorPr.maxWeight === null) continue;
      let todayMax = 0;
      for (const s of ex.sets) {
        if (!s.isWarmup && s.weight !== null && s.weight > todayMax) {
          todayMax = s.weight;
        }
      }
      if (todayMax > priorPr.maxWeight) {
        prs.push({ name: ex.name, weight: todayMax });
      }
    }
    return prs;
  }, [session, history, unit]);

  if (!session) {
    return null;
  }

  const handleShareSummary = async () => {
    const lines = [
      `🏋️ ${profileLabel ? `${profileLabel} · ` : ''}${session.dayTitle}`,
      `⏱️ ${session.durationMinutes ?? 45} min activos${session.restMinutes ? `, +${session.restMinutes} min de reposo` : ''}`,
      `📦 Volumen: ${session.totalVolume.toLocaleString('es-ES')} ${unit}`,
      `🔥 ${session.activeCalories ?? 0} kcal activas`,
    ];
    if (achievedPrs.length > 0) {
      lines.push(
        `🏆 PRs: ${achievedPrs.map((p) => `${p.name} con ${p.weight} ${unit}`).join(', ')}`
      );
    }
    const text = lines.join('\n');

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: session.dayTitle, text });
        return;
      } catch {
        // User cancelled or share unsupported; fall back to clipboard
      }
    }

    try {
      await navigator.clipboard?.writeText(text);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="workout-report-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111315]/50 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="flex max-h-[90svh] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-[#F8F8F6] shadow-[var(--shadow-floating)] focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--divider-hairline)] p-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" aria-hidden="true" />
            <div>
              <h2
                id="workout-report-title"
                className="text-[18px] font-semibold text-[var(--ink-primary)]"
              >
                Resumen de sesión
              </h2>
              <p className="text-[13px] text-[var(--ink-secondary)]">
                {session.dayTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar resumen"
            className="tactile-btn btn-ghost h-11 w-11 shrink-0 text-[var(--ink-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {/* Monumental 3-column KPI readout directly on mineral paper */}
          <div className="grid grid-cols-3 gap-3 border-b border-[var(--divider-hairline)] pb-4">
            <div>
              <span className="block text-[11px] text-[var(--ink-secondary)]">
                Duración
              </span>
              <span className="font-display mt-0.5 block whitespace-nowrap text-[30px] font-bold leading-none tracking-wide text-[var(--ink-primary)] tabular-nums">
                {session.durationMinutes ?? 45}{' '}
                <span className="font-mono text-[11px] font-normal text-[var(--ink-secondary)]">
                  min
                </span>
              </span>
              {session.restMinutes !== undefined && session.restMinutes > 0 && (
                <span className="mt-1 block font-mono text-[11px] text-[#0369A1] tabular-nums">
                  +{session.restMinutes}m reposo
                </span>
              )}
            </div>
            <div className="border-l border-[var(--divider-hairline)] pl-3">
              <span className="block text-[11px] text-[var(--ink-secondary)]">
                Volumen
              </span>
              <span className="font-display mt-0.5 block whitespace-nowrap text-[30px] font-bold leading-none tracking-wide text-[var(--ink-primary)] tabular-nums">
                {session.totalVolume.toLocaleString('es-ES')}{' '}
                <span className="font-mono text-[11px] font-normal text-[var(--ink-secondary)]">
                  {unit}
                </span>
              </span>
              {sessionDelta && (
                <span
                  className={[
                    'mt-1 block font-mono text-[11px] tabular-nums',
                    sessionDelta.deltaVolume >= 0
                      ? 'text-[#15803D]'
                      : 'text-[var(--ink-secondary)]',
                  ].join(' ')}
                >
                  {sessionDelta.deltaVolume >= 0 ? '+' : ''}
                  {sessionDelta.deltaVolume.toLocaleString('es-ES')} vs prev
                </span>
              )}
            </div>
            <div className="border-l border-[var(--divider-hairline)] pl-3">
              <span className="flex items-center gap-1 text-[11px] text-[#C25E00]">
                <Flame className="h-3 w-3" aria-hidden="true" />
                Activas
              </span>
              <span className="font-display mt-0.5 block whitespace-nowrap text-[30px] font-bold leading-none tracking-wide text-[#C25E00] tabular-nums">
                {session.activeCalories ?? 0}{' '}
                <span className="font-mono text-[11px] font-normal text-[#C25E00]">
                  kcal
                </span>
              </span>
            </div>
          </div>

          {achievedPrs.length > 0 && (
            <div className="border-l-2 border-[#C25E00] pl-3">
              <p className="flex items-center gap-1.5 text-[13px] font-semibold text-[#C25E00]">
                <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
                Récords personales superados hoy
              </p>
              <p className="mt-1 font-mono text-[12px] text-[var(--ink-primary)] tabular-nums">
                {achievedPrs
                  .map((pr) => `${pr.name}: ${pr.weight} ${unit}`)
                  .join(' · ')}
              </p>
            </div>
          )}

          {session.postCardioDone && (
            <div className="flex items-center gap-2 border-l-2 border-[#0369A1] pl-3 text-[13px] font-medium text-[#0369A1]">
              <Footprints className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Cardio post-pesas opcional completado, 20 a 25 min en Zona 2</span>
            </div>
          )}

          {dayRoutine.category === 'strength' && (
            <div>
              <p className="mb-2 text-[13px] font-semibold text-[var(--ink-primary)]">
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

          <div className="grid grid-cols-2 gap-2 border-t border-[var(--divider-hairline)] pt-4">
            <button
              type="button"
              onClick={onOpenCalendar}
              className="tactile-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg border border-[var(--line-field)] px-3 text-[13px] font-semibold text-[var(--ink-primary)] hover:border-[#111315]"
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Ver calendario
            </button>
            <button
              type="button"
              onClick={onOpenBodyMap}
              className="tactile-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg border border-[var(--line-field)] px-3 text-[13px] font-semibold text-[var(--ink-primary)] hover:border-[#111315]"
            >
              <Activity className="h-4 w-4" aria-hidden="true" />
              Mapa completo
            </button>
            <button
              type="button"
              onClick={() => void handleShareSummary()}
              className="tactile-btn col-span-2 inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg bg-[#111315] px-3 text-[13px] font-semibold text-white hover:bg-[#23262A]"
            >
              {copiedSummary ? (
                <>
                  <Check className="h-4 w-4 text-[#4ADE80]" aria-hidden="true" />
                  Resumen copiado para compartir
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  Compartir resumen
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
