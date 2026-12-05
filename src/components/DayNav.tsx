import { Check, User } from 'lucide-react';
import type {
  DayKey,
  DayRoutine,
  TrainingPhase,
  WeeklyProgressMap,
} from '../types/routine';
import { getDayStats } from '../utils/storage';

interface DayNavProps {
  days: DayRoutine[];
  selectedDay: DayKey;
  todayKey: DayKey;
  phase: TrainingPhase;
  weeklyProgress: WeeklyProgressMap;
  partnerPulse?: {
    label: string;
    detail: string;
    dotClass: string;
  } | null;
  onSelectDay: (key: DayKey) => void;
  onOpenMenu: () => void;
  onOpenCompare?: () => void;
}

const CATEGORY_DOT_CLASS: Record<DayRoutine['category'], string> = {
  strength: 'bg-[#C25E00]',
  cardio: 'bg-[#0369A1]',
  rest: 'bg-[#9498A0]',
};

export function DayNav({
  days,
  selectedDay,
  todayKey,
  phase,
  weeklyProgress,
  partnerPulse,
  onSelectDay,
  onOpenMenu,
  onOpenCompare,
}: DayNavProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--divider-hairline)] bg-[#F8F8F6]/95 backdrop-blur-md">
      <div className="mx-auto w-full max-w-2xl px-4 pt-3 pb-2.5 sm:px-6 lg:max-w-5xl">
        {/* Top Bar: Condensed Athletic Wordmark + Ghost Controls */}
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="font-display shrink-0 text-[24px] font-bold uppercase leading-none tracking-wider text-[var(--ink-primary)]">
            Rutina
          </span>

          <div className="flex min-w-0 items-center gap-2">
            {partnerPulse && onOpenCompare && (
              <button
                type="button"
                onClick={onOpenCompare}
                aria-label={`${partnerPulse.label}: ${partnerPulse.detail}. Ver comparativa`}
                className="tactile-btn btn-ghost min-w-0 max-w-[200px] gap-1.5 px-2.5 text-[12px] font-medium text-[var(--ink-primary)]"
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${partnerPulse.dotClass}`}
                  aria-hidden="true"
                />
                <span className="truncate">{partnerPulse.detail}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Abrir menú"
              className="tactile-btn btn-ghost h-11 w-11 shrink-0 text-[var(--ink-primary)]"
            >
              <User className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 7-Day Horizontal Bar: open mineral paper, solid ink pill strictly for selected day */}
        <nav
          aria-label="Días de la semana"
          className="grid grid-cols-7 gap-1.5 sm:gap-2"
        >
          {days.map((day) => {
            const isSelected = day.key === selectedDay;
            const isToday = day.key === todayKey;
            const stats = getDayStats(day, weeklyProgress[day.key], phase);

            return (
              <button
                key={day.key}
                type="button"
                onClick={() => onSelectDay(day.key)}
                aria-current={isSelected ? 'page' : undefined}
                aria-label={`${day.fullLabel}${isToday ? ', hoy' : ''} — ${day.categoryLabel}${stats.isFullyCompleted ? ', completado' : ''}`}
                className={[
                  'tactile-btn relative flex min-h-[54px] flex-col items-center justify-between rounded-lg px-1 py-1.5 text-center',
                  isSelected
                    ? 'bg-[#111315] text-white'
                    : 'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]',
                ].join(' ')}
              >
                <span className="flex h-3.5 items-center justify-center">
                  {isToday ? (
                    <span
                      className={[
                        'text-[10px] font-semibold uppercase leading-none tracking-wider',
                        isSelected ? 'text-white/85' : 'text-[#C25E00]',
                      ].join(' ')}
                    >
                      Hoy
                    </span>
                  ) : (
                    <span
                      className="h-1 w-1 rounded-full bg-transparent"
                      aria-hidden="true"
                    />
                  )}
                </span>

                <span
                  className={[
                    'text-[13px] leading-none tracking-tight',
                    isSelected
                      ? 'font-semibold text-white'
                      : isToday
                        ? 'font-semibold text-[var(--ink-primary)]'
                        : 'font-medium',
                  ].join(' ')}
                >
                  {day.shortLabel}
                </span>

                <span className="flex h-3 items-center justify-center">
                  {stats.isFullyCompleted ? (
                    <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#16A34A] text-white">
                      <Check
                        className="h-2.5 w-2.5 stroke-[3]"
                        aria-hidden="true"
                      />
                    </span>
                  ) : (
                    <span
                      className={[
                        'h-1 w-4 rounded-full',
                        CATEGORY_DOT_CLASS[day.category],
                        isSelected ? 'opacity-100' : 'opacity-80',
                      ].join(' ')}
                      aria-hidden="true"
                    />
                  )}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="mt-2 flex items-center justify-between gap-2 text-[12px] text-[var(--ink-secondary)]">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#C25E00]"
                aria-hidden="true"
              />
              Fuerza
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#0369A1]"
                aria-hidden="true"
              />
              Cardio
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#9498A0]"
                aria-hidden="true"
              />
              Descanso
            </span>
          </div>
          {selectedDay !== todayKey && (
            <button
              type="button"
              onClick={() => onSelectDay(todayKey)}
              className="tactile-btn btn-ghost px-2.5 text-[12px] font-semibold text-[#C25E00]"
            >
              Volver a hoy
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
