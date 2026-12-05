import {
  ChevronLeft,
  ChevronRight,
  Coffee,
  Flame,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { WeightUnit, WorkoutSessionLog } from '../types/routine';
import { computeConsistencyAnalytics } from '../utils/analytics';
import type { WeeklyCalorieSummary } from '../utils/calories';
import { formatDisplayDate, getTodayIsoDate } from '../utils/time';

interface WorkoutCalendarProps {
  history: WorkoutSessionLog[];
  manualRestDays: string[];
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
    () => computeConsistencyAnalytics(history, manualRestDays),
    [history, manualRestDays]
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
    <div className="space-y-4">
      {/* Consistency & Week-over-Week Strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-[#E2E6EC] bg-[#F6F7F9] p-3">
          <span className="block text-[11px] font-medium text-[#525B68]">
            Esta semana
          </span>
          <span className="mt-0.5 block font-mono text-[18px] font-semibold text-[#111418] tabular-nums">
            {weeklySessionsDone}/{weeklyTarget}
          </span>
          <span className="text-[11px] text-[#525B68]">sesiones</span>
        </div>

        <div className="rounded-2xl border border-[#E2E6EC] bg-[#F6F7F9] p-3">
          <span className="block text-[11px] font-medium text-[#525B68]">
            Racha
          </span>
          <span className="mt-0.5 block font-mono text-[18px] font-semibold text-[#111418] tabular-nums">
            {analytics.currentStreakDays}d
          </span>
          <span className="text-[11px] text-[#525B68]">
            Mejor: {analytics.bestStreakDays}d
          </span>
        </div>

        <div className="rounded-2xl border border-[#E2E6EC] bg-[#F6F7F9] p-3">
          <span className="flex items-center gap-1 text-[11px] font-medium text-[#525B68]">
            <TrendingUp className="h-3 w-3 text-[#D97706]" aria-hidden="true" />
            Volumen
          </span>
          <span className="mt-0.5 block font-mono text-[16px] font-semibold text-[#111418] tabular-nums">
            {analytics.thisWeekVolume.toLocaleString('es-ES')}
          </span>
          <span
            className={[
              'font-mono text-[11px] tabular-nums',
              volumeDiff >= 0 ? 'text-[#15803D]' : 'text-[#525B68]',
            ].join(' ')}
          >
            {volumeDiff >= 0 ? '+' : ''}
            {volumeDiff.toLocaleString('es-ES')} {unit}
          </span>
        </div>
      </div>

      {/* Weekly Calorie Summary */}
      <div className="rounded-2xl border border-[#E2E6EC] bg-[#F6F7F9] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#111418]">
            <Flame className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
            Calorías de la semana
          </span>
          <span className="font-mono text-[12px] font-semibold text-[#15803D] tabular-nums">
            Total: {weeklyCalories.totalEstimatedBurn.toLocaleString('es-ES')} kcal
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-[12px]">
          <div className="rounded-xl border border-[#E2E6EC] bg-white px-2.5 py-1.5">
            <span className="text-[#525B68]">Activas: </span>
            <strong className="font-mono text-[#111418] tabular-nums">
              {weeklyCalories.activeCalories.toLocaleString('es-ES')} kcal
            </strong>
          </div>
          <div className="rounded-xl border border-[#E2E6EC] bg-white px-2.5 py-1.5">
            <span className="text-[#525B68]">En reposo (7d): </span>
            <strong className="font-mono text-[#111418] tabular-nums">
              {weeklyCalories.restingCaloriesWeek.toLocaleString('es-ES')} kcal
            </strong>
          </div>
        </div>
      </div>

      {/* Monthly Calendar */}
      <div className="rounded-2xl border border-[#E2E6EC] bg-white p-3.5">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            aria-label="Mes anterior"
            onClick={() => setCursorMonth(new Date(year, month - 1, 1))}
            className="tactile-btn flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-[#111418]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <h3 className="text-[15px] font-semibold capitalize text-[#111418]">
            {monthLabel}
          </h3>

          <button
            type="button"
            aria-label="Mes siguiente"
            onClick={() => setCursorMonth(new Date(year, month + 1, 1))}
            className="tactile-btn flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-[#111418]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#525B68]">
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
                  'tactile-btn flex h-11 flex-col items-center justify-center gap-1 rounded-xl border text-[13px] font-medium tabular-nums',
                  isSelected
                    ? 'border-[#111418] bg-[#111418] text-white'
                    : isToday
                      ? 'border-[#111418]/40 bg-[#F6F7F9] text-[#111418]'
                      : 'border-transparent bg-white text-[#111418] hover:bg-[#F6F7F9]',
                ].join(' ')}
              >
                <span className="leading-none">{cell.dayNum}</span>
                <span className="flex h-2 items-center justify-center">
                  {info?.type === 'strength' && (
                    <span className="h-2 w-2 rounded-full bg-[#D97706]" />
                  )}
                  {info?.type === 'cardio' && (
                    <span className="h-2 w-2 rounded-full bg-[#0284C7]" />
                  )}
                  {info?.type === 'rest' && (
                    <span
                      className={[
                        'h-2 w-2 rounded-full',
                        isSelected ? 'bg-white/60' : 'bg-[#94A3B8]',
                      ].join(' ')}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Dot Legend */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-4 border-t border-[#E2E6EC] pt-2.5 text-[12px] text-[#525B68]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
            Fuerza
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0284C7]" />
            Cardio
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#94A3B8]" />
            Día libre / Descanso
          </span>
        </div>
      </div>

      {/* Selected Date Detail */}
      <div className="space-y-2.5 rounded-2xl border border-[#E2E6EC] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[15px] font-semibold text-[#111418]">
            {formatDisplayDate(selectedDateIso)}
            {selectedDateIso === todayIso ? ' (Hoy)' : ''}
          </h3>

          {selectedDayInfo.sessions.length === 0 && (
            <button
              type="button"
              onClick={() => onToggleManualRestDay(selectedDateIso)}
              className={[
                'tactile-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-[12px] font-semibold',
                selectedDayInfo.isManualRest
                  ? 'border-[#111418] bg-[#111418] text-white'
                  : 'border-[#E2E6EC] bg-[#F6F7F9] text-[#525B68] hover:text-[#111418]',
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
          <p className="text-[13px] text-[#525B68]">
            {selectedDayInfo.isManualRest || selectedDayInfo.isScheduledRest
              ? 'Día de descanso / recuperación registrado.'
              : 'No hay entrenamientos guardados en esta fecha.'}
          </p>
        ) : (
          <ul className="space-y-2.5">
            {selectedDayInfo.sessions.map((session) => (
              <li
                key={session.id}
                className="rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[14px] font-semibold text-[#111418]">
                      {session.dayTitle}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#525B68]">
                      Sem {session.weekNumber}
                      {session.totalVolume > 0
                        ? ` · ${session.totalVolume.toLocaleString('es-ES')} ${unit}`
                        : ''}
                      {session.activeCalories !== undefined
                        ? ` · ${session.activeCalories} kcal activas`
                        : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSession(session.id)}
                    aria-label={`Eliminar sesión del ${session.date}`}
                    className="tactile-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#525B68] hover:bg-white hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {session.exercises.length > 0 && (
                  <div className="mt-2 space-y-1 border-t border-[#E2E6EC] pt-2">
                    {session.exercises.map((ex) => (
                      <div
                        key={ex.exerciseId}
                        className="flex flex-wrap items-baseline justify-between gap-2 text-[12px]"
                      >
                        <span className="font-medium text-[#111418]">
                          {ex.name}
                        </span>
                        <span className="font-mono text-[#525B68] tabular-nums">
                          {ex.sets
                            .map((s) => `${s.weight ?? 0}×${s.reps ?? 0}`)
                            .join(', ')}{' '}
                          {unit}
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
