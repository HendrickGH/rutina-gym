import { Award, History, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useDialogFocus } from '../hooks/useDialogFocus';
import type {
  ExerciseItem,
  WeightUnit,
  WorkoutSessionLog,
} from '../types/routine';
import { getExerciseProgressSeries } from '../utils/analytics';
import { getExercisePersonalRecord } from '../utils/storage';
import { formatDisplayDate } from '../utils/time';

interface ExerciseHistoryModalProps {
  exercise: ExerciseItem | null;
  history: WorkoutSessionLog[];
  unit: WeightUnit;
  onClose: () => void;
}

export function ExerciseHistoryModal({
  exercise,
  history,
  unit,
  onClose,
}: ExerciseHistoryModalProps) {
  const [chartMetric, setChartMetric] = useState<'e1rm' | 'volume'>('e1rm');
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useDialogFocus(exercise !== null, onClose, dialogRef);

  if (!exercise) {
    return null;
  }

  const pr = getExercisePersonalRecord(exercise.id, history, { targetUnit: unit });
  const progressSeries = getExerciseProgressSeries(exercise.id, history);
  const matchingSessions = history
    .map((session) => {
      const log = session.exercises.find((e) => e.exerciseId === exercise.id);
      if (!log) return null;
      return {
        id: session.id,
        date: session.date,
        unit: session.unit ?? unit,
        effort: log.effort,
        sets: log.sets,
        totalVolume: log.totalVolume,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .slice(0, 8);

  const renderChart = () => {
    if (progressSeries.length < 2) return null;
    const values = progressSeries.map((pt) =>
      chartMetric === 'e1rm' ? pt.estimated1RM : pt.totalVolume
    );
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const pad = Math.max(1, (maxVal - minVal) * 0.2);
    const lo = minVal - pad;
    const hi = maxVal + pad;
    const range = Math.max(1, hi - lo);
    const w = 320;
    const h = 100;
    const px = 10;
    const py = 12;

    const coords = values.map((val, idx) => {
      const x = px + (idx / (values.length - 1)) * (w - px * 2);
      const y = py + (h - py * 2) - ((val - lo) / range) * (h - py * 2);
      return { x, y, val };
    });

    const polyline = coords
      .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(' ');

    return (
      <div className="border-t border-[var(--divider-hairline)] pt-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="grid grid-cols-2 gap-2 border-b border-[var(--divider-hairline)] text-[12px] font-semibold">
            <button
              type="button"
              onClick={() => setChartMetric('e1rm')}
              className={[
                'tactile-btn min-h-[44px] border-b-2 px-2 transition-colors',
                chartMetric === 'e1rm'
                  ? 'border-[#111315] text-[var(--ink-primary)]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              ].join(' ')}
            >
              1RM est.
            </button>
            <button
              type="button"
              onClick={() => setChartMetric('volume')}
              className={[
                'tactile-btn min-h-[44px] border-b-2 px-2 transition-colors',
                chartMetric === 'volume'
                  ? 'border-[#111315] text-[var(--ink-primary)]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              ].join(' ')}
            >
              Volumen
            </button>
          </div>

          <span className="font-mono text-[12px] text-[var(--ink-secondary)] tabular-nums">
            {minVal} → {maxVal} {unit}
          </span>
        </div>

        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="h-24 w-full overflow-visible"
          role="img"
          aria-label="Gráfico de progresión del ejercicio"
        >
          <polyline
            fill="none"
            stroke="#C25E00"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
          {coords.map((pt, i) => (
            <circle
              key={i}
              cx={pt.x}
              cy={pt.y}
              r="3"
              fill="#F8F8F6"
              stroke="#C25E00"
              strokeWidth="2"
            />
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ex-history-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111315]/50 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="flex max-h-[88svh] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-[#F8F8F6] shadow-[var(--shadow-floating)] focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--divider-hairline)] p-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="ex-history-title"
              className="text-[18px] font-semibold leading-snug text-[var(--ink-primary)]"
            >
              {exercise.name}
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)]">
              Historial de cargas y récords
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar historial"
            className="tactile-btn btn-ghost h-11 w-11 shrink-0 text-[var(--ink-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {/* Monumental PR / 1RM Readout directly on paper */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-secondary)]">
                <Award className="h-3.5 w-3.5 text-[#C25E00]" aria-hidden="true" />
                Peso máximo PR
              </div>
              <p className="font-display mt-1 text-[34px] font-bold leading-none tracking-wide text-[var(--ink-primary)] tabular-nums">
                {pr.maxWeight !== null ? `${pr.maxWeight} ${unit}` : '—'}
              </p>
            </div>
            <div className="border-l border-[var(--divider-hairline)] pl-4">
              <div className="text-[12px] font-medium text-[var(--ink-secondary)]">
                1RM estimado
              </div>
              <p className="font-display mt-1 text-[34px] font-bold leading-none tracking-wide text-[var(--ink-primary)] tabular-nums">
                {pr.bestEstimated1RM > 0 ? `${pr.bestEstimated1RM} ${unit}` : '—'}
              </p>
            </div>
          </div>

          {renderChart()}

          {matchingSessions.length === 0 ? (
            <div className="border-t border-[var(--divider-hairline)] py-8 text-center">
              <History
                className="mx-auto h-7 w-7 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
              <p className="mt-2 text-[14px] font-medium text-[var(--ink-primary)]">
                Sin registros guardados todavía
              </p>
              <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
                Anota tus series y se guardarán automáticamente en tu historial para ver tu progresión.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--divider-hairline)] border-t border-[var(--divider-hairline)]">
              {matchingSessions.map((entry) => {
                let workingNum = 0;
                let warmupNum = 0;
                return (
                  <li key={entry.id} className="py-3.5 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                        {formatDisplayDate(entry.date)}
                      </span>
                      <span className="font-mono text-[12px] text-[var(--ink-secondary)] tabular-nums">
                        Volumen: {entry.totalVolume.toLocaleString('es-ES')} {entry.unit}
                      </span>
                    </div>
                    <p className="mt-1.5 font-mono text-[12px] leading-relaxed text-[var(--ink-primary)] tabular-nums">
                      {entry.sets.map((s, idx) => {
                        const label = s.isWarmup
                          ? `W${(warmupNum += 1)}`
                          : `S${(workingNum += 1)}`;
                        return (
                          <span key={idx}>
                            {idx > 0 && (
                              <span className="mx-1.5 text-[#9498A0]">·</span>
                            )}
                            <span
                              className={
                                s.isWarmup ? 'font-semibold text-[#C25E00]' : ''
                              }
                            >
                              {label}
                            </span>{' '}
                            {s.weight ?? 0}×{s.reps ?? 0} {entry.unit}
                          </span>
                        );
                      })}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
