import { Check, CheckCircle2, CloudDownload, Loader2, User, WifiOff } from 'lucide-react';
import type { DayKey, DayRoutine, TrainingPhase, WeeklyProgressMap } from '../types/routine';
import type { OfflineCacheStatus } from '../utils/offlineCache';
import { getDayStats } from '../utils/storage';
import { PwaInstallButton } from './PwaInstallButton';

interface DayNavProps {
  days: DayRoutine[];
  selectedDay: DayKey;
  todayKey: DayKey;
  weekNumber: number;
  setsCount: number;
  phase: TrainingPhase;
  weeklyProgress: WeeklyProgressMap;
  isOnline: boolean;
  offlineStatus: OfflineCacheStatus;
  onSelectDay: (key: DayKey) => void;
  onSyncOffline: () => void;
  onOpenMenu: () => void;
}

const CATEGORY_DOT_CLASS: Record<DayRoutine['category'], string> = {
  strength: 'bg-[#D97706]',
  cardio: 'bg-[#0284C7]',
  rest: 'bg-[#94A3B8]',
};

export function DayNav({
  days,
  selectedDay,
  todayKey,
  weekNumber,
  setsCount,
  phase,
  weeklyProgress,
  isOnline,
  offlineStatus,
  onSelectDay,
  onSyncOffline,
  onOpenMenu,
}: DayNavProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E6EC] bg-white/95 backdrop-blur-md">
      <div className="mx-auto w-full max-w-2xl px-3 pt-2.5 pb-2.5 sm:px-5 lg:max-w-5xl">
        {/* Top Utility Bar: Auto Week + Offline + Menu + PWA Install */}
        <div className="mb-2 flex items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="inline-flex min-h-[36px] shrink-0 items-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] px-2 text-[12px] font-semibold text-[#111418] tabular-nums sm:px-3 sm:text-[13px]">
              Sem {weekNumber} · {setsCount}s
            </span>

            {offlineStatus.supported && (
              <button
                type="button"
                onClick={onSyncOffline}
                disabled={offlineStatus.isSyncing || !isOnline}
                aria-label="Estado de caché offline"
                className={[
                  'tactile-btn inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border px-2 text-[12px] font-medium tabular-nums sm:px-2.5',
                  offlineStatus.isReady
                    ? 'border-[#16A34A]/30 bg-[#F0FDF4] text-[#15803D]'
                    : !isOnline
                      ? 'border-[#D97706]/35 bg-[#FFFBEB] text-[#B45309]'
                      : 'border-[#E2E6EC] bg-[#F6F7F9] text-[#525B68] hover:border-[#CBD2DC]',
                ].join(' ')}
              >
                {!isOnline ? (
                  <>
                    <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {offlineStatus.cachedCount}/{offlineStatus.totalCount}
                    </span>
                  </>
                ) : offlineStatus.isSyncing ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
                    <span>
                      {offlineStatus.cachedCount}/{offlineStatus.totalCount}
                    </span>
                  </>
                ) : offlineStatus.isReady ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      <span className="hidden sm:inline">Offline listo </span>
                      {offlineStatus.cachedCount}/{offlineStatus.totalCount}
                    </span>
                  </>
                ) : (
                  <>
                    <CloudDownload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {offlineStatus.cachedCount}/{offlineStatus.totalCount}
                    </span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Abrir menú de perfil, peso y metas"
              className="tactile-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] px-2.5 text-[12px] font-semibold text-[#111418] hover:border-[#CBD2DC] sm:px-3 sm:text-[13px]"
            >
              <User className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Menú</span>
            </button>

            <PwaInstallButton offlineStatus={offlineStatus} />
          </div>
        </div>

        {/* 7-Day Horizontal Bar */}
        <nav aria-label="Días de la semana" className="grid grid-cols-7 gap-1 sm:gap-1.5">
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
                aria-label={`${day.fullLabel}${isToday ? ' (Hoy)' : ''} — ${day.categoryLabel}${stats.isFullyCompleted ? ', completado' : ''}`}
                className={[
                  'tactile-btn relative flex min-h-[54px] flex-col items-center justify-between rounded-xl border px-1 py-1.5 text-center',
                  isSelected
                    ? 'border-[#111418] bg-[#111418] text-white'
                    : 'border-[#E2E6EC] bg-[#F6F7F9] text-[#525B68] hover:border-[#CBD2DC] hover:text-[#111418]',
                ].join(' ')}
              >
                <span className="flex h-3.5 items-center justify-center">
                  {isToday ? (
                    <span
                      className={[
                        'rounded-full px-1.5 py-[1px] text-[10px] font-semibold leading-none tracking-tight',
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-[#FEF3C7] text-[#B45309]',
                      ].join(' ')}
                    >
                      Hoy
                    </span>
                  ) : (
                    <span className="h-1 w-1 rounded-full bg-transparent" aria-hidden="true" />
                  )}
                </span>

                <span
                  className={[
                    'text-[13px] leading-none tracking-tight',
                    isSelected ? 'font-semibold text-white' : 'font-medium',
                  ].join(' ')}
                >
                  {day.shortLabel}
                </span>

                <span className="flex h-3 items-center justify-center">
                  {stats.isFullyCompleted ? (
                    <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#16A34A] text-white">
                      <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                    </span>
                  ) : (
                    <span
                      className={[
                        'h-1.5 w-4 rounded-full',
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

        <div className="mt-2 flex items-center justify-between gap-2 text-[12px] text-[#525B68]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#D97706]" aria-hidden="true" />
              Fuerza
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#0284C7]" aria-hidden="true" />
              Cardio
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#94A3B8]" aria-hidden="true" />
              Descanso
            </span>
          </div>
          {selectedDay !== todayKey && (
            <button
              type="button"
              onClick={() => onSelectDay(todayKey)}
              className="tactile-btn rounded-lg px-2 py-1 text-[12px] font-semibold text-[#B45309] hover:bg-[#FEF3C7]"
            >
              Volver a hoy
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
