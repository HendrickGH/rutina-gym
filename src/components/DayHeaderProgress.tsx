import { BookmarkCheck, CheckCircle2, Flame, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { DayRoutine, WeightUnit } from '../types/routine';
import type { SessionCalorieEstimate } from '../utils/calories';
import type { DayCompletionStats } from '../utils/storage';

interface DayHeaderProgressProps {
  day: DayRoutine;
  isToday: boolean;
  stats: DayCompletionStats;
  unit: WeightUnit;
  activeMinutes: number;
  calorieEstimate: SessionCalorieEstimate;
  hasBodyWeightLogged: boolean;
  justSavedSession: boolean;
  onChangeActiveMinutes: (minutes: number) => void;
  onSaveSession: () => void;
  onResetDay: () => void;
  onOpenHistory: () => void;
}

const BADGE_STYLE_MAP: Record<DayRoutine['category'], string> = {
  strength: 'border-[#F59E0B]/35 bg-[#FFFBEB] text-[#B45309]',
  cardio: 'border-[#0284C7]/30 bg-[#F0F9FF] text-[#0369A1]',
  rest: 'border-[#CBD2DC] bg-[#ECEFF3] text-[#475569]',
};

const PROGRESS_BAR_MAP: Record<DayRoutine['category'], string> = {
  strength: 'bg-[#D97706]',
  cardio: 'bg-[#0284C7]',
  rest: 'bg-[#64748B]',
};

export function DayHeaderProgress({
  day,
  isToday,
  stats,
  unit,
  activeMinutes,
  calorieEstimate,
  hasBodyWeightLogged,
  justSavedSession,
  onChangeActiveMinutes,
  onSaveSession,
  onResetDay,
  onOpenHistory,
}: DayHeaderProgressProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);

  useEffect(() => {
    setConfirmingReset(false);
  }, [day.key]);

  const unitLabel = day.category === 'cardio' ? 'bloques' : 'ejercicios';
  const showProgress = day.category !== 'rest' && stats.totalCount > 0;

  return (
    <section
      aria-labelledby="day-heading"
      className="rounded-2xl border border-[#E2E6EC] bg-white p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={[
              'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-semibold',
              BADGE_STYLE_MAP[day.category],
            ].join(' ')}
          >
            {day.categoryLabel}
          </span>
          {isToday && (
            <span className="inline-flex items-center rounded-full border border-[#F59E0B]/30 bg-[#FEF3C7] px-2.5 py-0.5 text-[12px] font-semibold text-[#B45309]">
              Hoy
            </span>
          )}
          {stats.totalVolume > 0 && (
            <span className="inline-flex items-center rounded-full border border-[#E2E6EC] bg-[#F6F7F9] px-2.5 py-0.5 font-mono text-[12px] font-medium text-[#111418] tabular-nums">
              {stats.totalVolume.toLocaleString('es-ES')} {unit}
            </span>
          )}
        </div>

        {showProgress && !confirmingReset && (
          <div className="flex items-center gap-1.5">
            {stats.hasAnyCheck && (
              <button
                type="button"
                onClick={onSaveSession}
                className="tactile-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#111418] px-3 text-[13px] font-semibold text-white hover:bg-[#232830]"
              >
                <BookmarkCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Guardar sesión</span>
              </button>
            )}

            <button
              type="button"
              disabled={!stats.hasAnyCheck}
              onClick={() => setConfirmingReset(true)}
              className={[
                'tactile-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium',
                stats.hasAnyCheck
                  ? 'border border-[#E2E6EC] bg-[#F6F7F9] text-[#111418] hover:border-[#CBD2DC]'
                  : 'cursor-not-allowed border border-transparent text-[#94A3B8] opacity-60',
              ].join(' ')}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reiniciar día</span>
            </button>
          </div>
        )}
      </div>

      <h1
        id="day-heading"
        className="mt-2.5 text-[24px] font-semibold leading-tight tracking-tight text-[#111418] sm:text-[28px]"
      >
        {day.fullLabel} — {day.title}
      </h1>
      <p className="mt-1 text-[14px] leading-snug text-[#525B68]">{day.subtitle}</p>

      {/* Active & Resting Calorie Estimate Panel when workout is active */}
      {showProgress && stats.hasAnyCheck && (
        <div className="mt-3.5 rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#111418]">
              <Flame className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
              Gasto calórico estimado
            </span>

            <label className="inline-flex items-center gap-1.5 text-[12px] text-[#525B68]">
              <span>Duración:</span>
              <input
                type="number"
                inputMode="numeric"
                min="10"
                max="240"
                aria-label="Duración activa en minutos"
                value={activeMinutes}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) {
                    onChangeActiveMinutes(Math.max(10, Math.min(240, Math.round(val))));
                  }
                }}
                className="min-h-[36px] w-16 rounded-lg border border-[#CBD2DC] bg-white px-2 text-center font-mono text-[13px] font-semibold text-[#111418] tabular-nums focus:border-[#111418] focus:outline-none"
              />
              <span>min</span>
            </label>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-[#E2E6EC] bg-white px-2.5 py-2">
              <span className="block text-[11px] font-medium text-[#525B68]">
                Tiempo activo
              </span>
              <span className="font-mono text-[16px] font-semibold text-[#111418] tabular-nums">
                {calorieEstimate.activeCalories.toLocaleString('es-ES')} kcal
              </span>
            </div>

            <div className="rounded-lg border border-[#E2E6EC] bg-white px-2.5 py-2">
              <span className="block text-[11px] font-medium text-[#525B68]">
                Reposo hasta {calorieEstimate.nextTrainingLabel}
              </span>
              <span className="font-mono text-[16px] font-semibold text-[#111418] tabular-nums">
                {calorieEstimate.restingUntilNextCalories.toLocaleString('es-ES')} kcal
              </span>
            </div>
          </div>

          <p className="mt-2 text-[11px] text-[#525B68]">
            Base: {calorieEstimate.usedBodyWeightKg} kg · {calorieEstimate.usedHeightCm} cm
            {!hasBodyWeightLogged && ' (referencia)'} · Cálculo Mifflin-St Jeor en {calorieEstimate.hoursUntilNextWorkout}h.
          </p>
        </div>
      )}

      {justSavedSession && (
        <div
          role="status"
          className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#16A34A]/35 bg-[#F0FDF4] px-3 py-2 text-[13px] font-medium text-[#15803D]"
        >
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Sesión y calorías guardadas en tu historial
          </span>
          <button
            type="button"
            onClick={onOpenHistory}
            className="font-semibold underline underline-offset-2"
          >
            Ver historial
          </button>
        </div>
      )}

      {confirmingReset && (
        <div
          role="alertdialog"
          aria-label={`Confirmar reinicio de ${day.fullLabel}`}
          className="mt-3.5 flex flex-col gap-2.5 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-[13px] font-medium text-[#B91C1C]">
            ¿Limpiar todos los checks de {day.fullLabel}? (Tu historial guardado no se borra)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmingReset(false)}
              className="tactile-btn min-h-[44px] flex-1 rounded-lg border border-[#E2E6EC] bg-white px-3.5 text-[13px] font-semibold text-[#111418] sm:flex-initial"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDay();
                setConfirmingReset(false);
              }}
              className="tactile-btn min-h-[44px] flex-1 rounded-lg bg-[#DC2626] px-3.5 text-[13px] font-semibold text-white hover:bg-[#B91C1C] sm:flex-initial"
            >
              Sí, reiniciar
            </button>
          </div>
        </div>
      )}

      {showProgress && (
        <div className="mt-4">
          <div className="flex items-baseline justify-between gap-2 text-[14px]">
            <span className="font-medium text-[#111418] tabular-nums">
              {stats.completedCount} / {stats.totalCount} {unitLabel} completados
            </span>
            <span
              className={[
                'font-mono text-[14px] font-semibold tabular-nums',
                stats.isFullyCompleted ? 'text-[#16A34A]' : 'text-[#525B68]',
              ].join(' ')}
            >
              {stats.percentage}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={stats.percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progreso diario"
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#ECEFF3]"
          >
            <div
              className={[
                'h-full rounded-full transition-[width] duration-200 ease-out',
                stats.isFullyCompleted ? 'bg-[#16A34A]' : PROGRESS_BAR_MAP[day.category],
              ].join(' ')}
              style={{ width: `${stats.percentage}%` }}
            />
          </div>
        </div>
      )}
    </section>
  );
}
