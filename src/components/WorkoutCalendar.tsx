import {
  ChevronLeft,
  ChevronRight,
  Coffee,
  Flame,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { DayRoutine, WeightUnit, WorkoutSessionLog } from '../types/routine';
import { computeConsistencyAnalytics } from '../utils/analytics';
import type { WeeklyCalorieSummary } from '../utils/calories';
import { formatDisplayDate, getTodayIsoDate } from '../utils/time';

interface WorkoutCalendarProps {
  history: WorkoutSessionLog[];
  manualRestDays: string[];
  weeklyRoutine: DayRoutine[];
  weeklySessionsDone: number;
  weeklyTarget: number;
  weeklyCalories: WeeklyCalorieSummary;
  unit: WeightUnit;
  onToggleManualRestDay: (dateIso: string) => void;
  onDeleteSession: (sessionId: string) => void;
}

const WEEKDAY_HEADERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export function WorkoutCalendar({
  history,
  manualRestDays,
  weeklyRoutine,
  weeklySessionsDone,
  weeklyTarget,
  weeklyCalories,
  unit,
  onToggleManualRestDay,
  onDeleteSession,
}: WorkoutCalendarProps) {
  const todayIso = getTodayIsoDate();
  const [cursorMonth, setCursorMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDateIso, setSelectedDateIso] = useState<string>(todayIso);

  const analytics = useMemo(
    () =>
      computeConsistencyAnalytics(
        history,
        manualRestDays,
        undefined,
        weeklyRoutine
      ),
    [history, manualRestDays, weeklyRoutine]
  );

  const year = cursorMonth.getFullYear();
  const month = cursorMonth.getMonth();
  const monthLabel = new Intl.DateTimeFormat('es-ES', {
    month: 'long',
    year: 'numeric',
  }).format(cursorMonth);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstJsDay = new Date(year, month, 1).getDay();
  const leadingEmptyCells = firstJsDay === 0 ? 6 : firstJsDay - 1;

  const calendarCells: Array<{ dayNum: number; dateIso: string } | null> = [];
  for (let i = 0; i < leadingEmptyCells; i += 1) {
    calendarCells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const dateIso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    calendarCells.push({ dayNum: d, dateIso });
  }

  const selectedDayInfo = analytics.byDate[selectedDateIso] ?? {
    dateIso: selectedDateIso,
    type: null,
    sessions: [],
    isManualRest: manualRestDays.includes(selectedDateIso),
    isScheduledRest: false,
  };

  const volumeDiff = analytics.thisWeekVolume - analytics.lastWeekVolume;

  return (
    <div className="space-y-5">
      {/* Monumental Consistency Strip directly on paper */}
      <div className="grid grid-cols-3 gap-3">
        <div>
          <span className="block text-[11px] font-medium text-[var(--ink-secondary)]">
            Esta semana
          </span>
          <span className="font-display mt-1 block text-[32px] font-bold leading-none tracking-wide text-[var(--ink-primary)] tabular-nums">
            {weeklySessionsDone}/{weeklyTarget}
          </span>
          <span className="mt-1 block text-[11px] text-[var(--ink-secondary)]">
            sesiones
          </span>
        </div>

        <div className="border-l border-[var(--divider-hairline)] pl-3">
          <span className="block text-[11px] font-medium text-[var(--ink-secondary)]">
            Racha
          </span>
          <span className="font-display mt-1 block text-[32px] font-bold leading-none tracking-wide text-[var(--ink-primary)] tabular-nums">
            {analytics.currentStreakDays}d
          </span>
          <span className="mt-1 block text-[11px] text-[var(--ink-secondary)]">
            Mejor: {analytics.bestStreakDays}d
          </span>
        </div>

        <div className="border-l border-[var(--divider-hairline)] pl-3">
          <span className="flex items-center gap-1 text-[11px] font-medium text-[var(--ink-secondary)]">
            <TrendingUp className="h-3 w-3 text-[#C25E00]" aria-hidden="true" />
            Volumen
          </span>
          <span className="font-display mt-1 block text-[32px] font-bold leading-none tracking-wide text-[var(--ink-primary)] tabular-nums">
            {analytics.thisWeekVolume.toLocaleString('es-ES')}
          </span>
          <span
            className={[
              'mt-1 block font-mono text-[11px] tabular-nums',
              volumeDiff >= 0 ? 'text-[#15803D]' : 'text-[var(--ink-secondary)]',
            ].join(' ')}
          >
            {volumeDiff >= 0 ? '+' : ''}
            {volumeDiff.toLocaleString('es-ES')} {unit}
          </span>
        </div>
      </div>

      {/* Weekly Calorie Summary directly on paper */}
      <div className="border-t border-[var(--divider-hairline)] pt-5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            <Flame className="h-4 w-4 text-[#C25E00]" aria-hidden="true" />
            Calorías de la semana
          </span>
          <span className="font-mono text-[12px] font-semibold text-[#15803D] tabular-nums">
            Total: {weeklyCalories.totalEstimatedBurn.toLocaleString('es-ES')} kcal
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-4">
          <div>
            <span className="block text-[12px] text-[var(--ink-secondary)]">
              Activas
            </span>
            <span className="font-display mt-0.5 block text-[30px] font-bold leading-none tracking-wide text-[var(--ink-primary)] tabular-nums">
              {weeklyCalories.activeCalories.toLocaleString('es-ES')}{' '}
              <span className="font-mono text-[12px] font-normal text-[var(--ink-secondary)]">
                kcal
              </span>
            </span>
          </div>
          <div className="border-l border-[var(--divider-hairline)] pl-4">
            <span className="block text-[12px] text-[var(--ink-secondary)]">
              En reposo en 7 días
            </span>
            <span className="font-display mt-0.5 block text-[30px] font-bold leading-none tracking-wide text-[var(--ink-primary)] tabular-nums">
              {weeklyCalories.restingCaloriesWeek.toLocaleString('es-ES')}{' '}
              <span className="font-mono text-[12px] font-normal text-[var(--ink-secondary)]">
                kcal
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Monthly Calendar */}
      <div className="border-t border-[var(--divider-hairline)] pt-5">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            aria-label="Mes anterior"
            onClick={() => setCursorMonth(new Date(year, month - 1, 1))}
            className="tactile-btn btn-ghost h-11 w-11 text-[var(--ink-primary)]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <h3 className="text-[15px] font-semibold capitalize text-[var(--ink-primary)]">
            {monthLabel}
          </h3>

          <button
            type="button"
            aria-label="Mes siguiente"
            onClick={() => setCursorMonth(new Date(year, month + 1, 1))}
            className="tactile-btn btn-ghost h-11 w-11 text-[var(--ink-primary)]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[var(--ink-secondary)]">
          {WEEKDAY_HEADERS.map((h) => (
            <span key={h} className="py-1">
              {h}
            </span>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1">
          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return <span key={`empty-${idx}`} className="h-11" />;
            }

            const info = analytics.byDate[cell.dateIso];
            const isSelected = selectedDateIso === cell.dateIso;
            const isToday = cell.dateIso === todayIso;

            return (
              <button
                key={cell.dateIso}
                type="button"
                onClick={() => setSelectedDateIso(cell.dateIso)}
                aria-label={`${cell.dateIso}${info?.type ? ` — ${info.type}` : ''}`}
                aria-pressed={isSelected}
                className={[
                  'tactile-btn flex h-11 flex-col items-center justify-center gap-1 rounded-lg text-[13px] font-medium tabular-nums',
                  isSelected
                    ? 'bg-[#111315] text-white'
                    : isToday
                      ? 'font-semibold text-[#C25E00] underline decoration-[#C25E00] underline-offset-4 hover:bg-[var(--bg-hover)]'
                      : 'bg-transparent text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]',
                ].join(' ')}
              >
                <span className="leading-none">{cell.dayNum}</span>
                <span className="flex h-2 items-center justify-center">
                  {info?.type === 'strength' && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#C25E00]" />
                  )}
                  {info?.type === 'cardio' && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0369A1]" />
                  )}
                  {info?.type === 'rest' && (
                    <span
                      className={[
                        'h-1.5 w-1.5 rounded-full',
                        isSelected ? 'bg-white/60' : 'bg-[#9498A0]',
                      ].join(' ')}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Dot Legend */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-4 border-t border-[var(--divider-hairline)] pt-3 text-[12px] text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#C25E00]" />
            Fuerza
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#0369A1]" />
            Cardio
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#9498A0]" />
            Día libre / Descanso
          </span>
        </div>
      </div>

      {/* Selected Date Detail */}
      <div className="space-y-3 border-t border-[var(--divider-hairline)] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">
            {formatDisplayDate(selectedDateIso)}
            {selectedDateIso === todayIso ? ' · Hoy' : ''}
          </h3>

          {selectedDayInfo.sessions.length === 0 && (
            <button
              type="button"
              onClick={() => onToggleManualRestDay(selectedDateIso)}
              className={[
                'tactile-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-[12px] font-semibold',
                selectedDayInfo.isManualRest
                  ? 'border-[#111315] bg-[#111315] text-white'
                  : 'border-[var(--line-field)] text-[var(--ink-secondary)] hover:border-[#111315] hover:text-[var(--ink-primary)]',
              ].join(' ')}
            >
              <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {selectedDayInfo.isManualRest
                  ? 'Día libre marcado'
                  : 'Marcar día libre'}
              </span>
            </button>
          )}
        </div>

        {selectedDayInfo.sessions.length === 0 ? (
          <p className="text-[13px] text-[var(--ink-secondary)]">
            {selectedDayInfo.isManualRest || selectedDayInfo.isScheduledRest
              ? 'Día de descanso / recuperación registrado.'
              : 'No hay entrenamientos guardados en esta fecha.'}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--divider-hairline)] border-t border-[var(--divider-hairline)]">
            {selectedDayInfo.sessions.map((session) => (
              <li key={session.id} className="py-3.5 last:pb-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[14px] font-semibold text-[var(--ink-primary)]">
                      {session.dayTitle}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[var(--ink-secondary)]">
                      Sem {session.weekNumber}
                      {session.totalVolume > 0
                        ? ` · ${session.totalVolume.toLocaleString('es-ES')} ${session.unit ?? unit}`
                        : ''}
                      {session.activeCalories !== undefined
                        ? ` · ${session.activeCalories} kcal activas`
                        : ''}
                      {session.postCardioDone ? ' · +Cardio post-pesas' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSession(session.id)}
                    aria-label={`Eliminar sesión del ${session.date}`}
                    className="tactile-btn btn-ghost h-11 w-11 shrink-0 hover:text-[#B91C1C]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {session.exercises.length > 0 && (
                  <div className="mt-2.5 space-y-1 pl-2 border-l border-[var(--divider-hairline)]">
                    {session.exercises.map((ex) => (
                      <div
                        key={ex.exerciseId}
                        className="flex flex-wrap items-baseline justify-between gap-2 text-[12px]"
                      >
                        <span className="font-medium text-[var(--ink-primary)]">
                          {ex.name}
                        </span>
                        <span className="font-mono text-[var(--ink-secondary)] tabular-nums">
                          {ex.sets
                            .filter((s) => !s.isWarmup)
                            .map((s) => `${s.weight ?? 0}×${s.reps ?? 0}`)
                            .join(', ')}{' '}
                          {session.unit ?? unit}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
