import { Award, History, X } from 'lucide-react';
import { useEffect, useState } from 'react';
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

  useEffect(() => {
    if (!exercise) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exercise, onClose]);

  if (!exercise) {
    return null;
  }

  const pr = getExercisePersonalRecord(exercise.id, history);
  const progressSeries = getExerciseProgressSeries(exercise.id, history);
  const matchingSessions = history
    .map((session) => {
      const log = session.exercises.find((e) => e.exerciseId === exercise.id);
      if (!log) return null;
      return {
        id: session.id,
        date: session.date,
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
      <div className="rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#ECEFF3] p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setChartMetric('e1rm')}
              className={[
                'min-h-[32px] rounded-md px-2',
                chartMetric === 'e1rm'
                  ? 'bg-[#111418] text-white'
                  : 'text-[#525B68]',
              ].join(' ')}
            >
              1RM est.
            </button>
            <button
              type="button"
              onClick={() => setChartMetric('volume')}
              className={[
                'min-h-[32px] rounded-md px-2',
                chartMetric === 'volume'
                  ? 'bg-[#111418] text-white'
                  : 'text-[#525B68]',
              ].join(' ')}
            >
              Volumen
            </button>
          </div>

          <span className="font-mono text-[12px] text-[#525B68] tabular-nums">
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
            stroke="#D97706"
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
              fill="#FFFFFF"
              stroke="#D97706"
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111418]/50 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88svh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#E2E6EC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E6EC] p-4">
          <div className="min-w-0">
            <h2
              id="ex-history-title"
              className="text-[17px] font-semibold leading-snug text-[#111418]"
            >
              {exercise.name}
            </h2>
            <p className="mt-0.5 text-[13px] text-[#525B68]">
              Historial de cargas y récords
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar historial"
            className="tactile-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-[#111418]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] p-3">
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#525B68]">
                <Award className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                Peso máximo (PR)
              </div>
              <p className="mt-1 font-mono text-[18px] font-semibold text-[#111418] tabular-nums">
                {pr.maxWeight !== null ? `${pr.maxWeight} ${unit}` : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] p-3">
              <div className="text-[12px] font-medium text-[#525B68]">
                1RM estimado
              </div>
              <p className="mt-1 font-mono text-[18px] font-semibold text-[#111418] tabular-nums">
                {pr.bestEstimated1RM > 0 ? `${pr.bestEstimated1RM} ${unit}` : '—'}
              </p>
            </div>
          </div>

          {renderChart()}

          {matchingSessions.length === 0 ? (
            <div className="rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] p-6 text-center">
              <History
                className="mx-auto h-7 w-7 text-[#94A3B8]"
                aria-hidden="true"
              />
              <p className="mt-2 text-[14px] font-medium text-[#111418]">
                Sin registros guardados todavía
              </p>
              <p className="mt-1 text-[13px] text-[#525B68]">
                Anota tus series y presiona &ldquo;Guardar sesión&rdquo; al terminar para ver tu progresión.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {matchingSessions.map((entry) => (
                <li
                  key={entry.id}
                  className="rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#111418]">
                      {formatDisplayDate(entry.date)}
                    </span>
                    <span className="font-mono text-[12px] text-[#525B68] tabular-nums">
                      Volumen: {entry.totalVolume.toLocaleString('es-ES')} {unit}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {entry.sets.map((s, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg border border-[#E2E6EC] bg-white px-2.5 py-1 font-mono text-[12px] font-medium text-[#111418] tabular-nums"
                      >
                        S{idx + 1}: {s.weight ?? 0} {unit} × {s.reps ?? 0}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
