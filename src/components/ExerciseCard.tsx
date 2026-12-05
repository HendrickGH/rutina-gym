import {
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  History,
  ImageOff,
  Maximize2,
  NotebookPen,
  RefreshCw,
  Timer,
  TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { buildExerciseGifUrl, buildExerciseImageUrl } from '../data/routine';
import type {
  ExerciseItem,
  ExerciseMediaMode,
  SetTuple,
  WeightUnit,
} from '../types/routine';
import { computeOverloadSuggestion } from '../utils/progression';
import type { ExerciseLastLog, ExercisePersonalRecord } from '../utils/storage';
import { formatCountdown, formatDisplayDate, formatRestBadge } from '../utils/time';

interface ExerciseCardProps {
  index: number;
  exercise: ExerciseItem;
  sets: SetTuple;
  activeSetsCount: number;
  isCompleted: boolean;
  isCollapsed: boolean;
  unit: WeightUnit;
  note: string;
  lastLog: ExerciseLastLog | null;
  personalRecord: ExercisePersonalRecord;
  activeTimer: {
    exerciseId: string;
    remainingSeconds: number;
    status: 'running' | 'paused' | 'done';
  } | null;
  onToggleSet: (
    exerciseId: string,
    setIndex: number,
    suggestedWeight: number | null,
    suggestedReps: number | null
  ) => void;
  onUpdateSetField: (
    exerciseId: string,
    setIndex: number,
    field: 'weight' | 'reps',
    value: number | null
  ) => void;
  onApplySuggestion: (
    exerciseId: string,
    weight: number | null,
    reps: number
  ) => void;
  onChangeNote: (exerciseId: string, value: string) => void;
  onToggleCollapse: (exerciseId: string) => void;
  onStartRest: (exercise: ExerciseItem) => void;
  onOpenZoom: (exercise: ExerciseItem, initialMode: ExerciseMediaMode) => void;
  onOpenHistory: (exercise: ExerciseItem) => void;
}

function parseDefaultReps(repsText: string): number {
  const match = /(\d+)/.exec(repsText);
  return match ? Number(match[1]) : 10;
}

export function ExerciseCard({
  index,
  exercise,
  sets,
  activeSetsCount,
  isCompleted,
  isCollapsed,
  unit,
  note,
  lastLog,
  personalRecord,
  activeTimer,
  onToggleSet,
  onUpdateSetField,
  onApplySuggestion,
  onChangeNote,
  onToggleCollapse,
  onStartRest,
  onOpenZoom,
  onOpenHistory,
}: ExerciseCardProps) {
  const [mediaMode, setMediaMode] = useState<ExerciseMediaMode>('start');
  const [errors, setErrors] = useState<Record<ExerciseMediaMode, boolean>>({
    start: false,
    end: false,
    gif: false,
  });
  const [retrySeed, setRetrySeed] = useState(0);
  const [showNoteEditor, setShowNoteEditor] = useState(() => note.trim().length > 0);

  const showCollapsedView = isCompleted && isCollapsed;
  const orderNumber = String(index + 1);
  const activeCheckedCount = sets
    .slice(0, activeSetsCount)
    .filter((s) => s.done).length;
  const isThisTimerActive = activeTimer?.exerciseId === exercise.id;

  const hasNewPr = sets.slice(0, activeSetsCount).some((s) => {
    if (!s.done || s.weight === null) return false;
    return (
      personalRecord.maxWeight !== null && s.weight > personalRecord.maxWeight
    );
  });

  const setModeError = (mode: ExerciseMediaMode, value: boolean) => {
    setErrors((prev) => (prev[mode] === value ? prev : { ...prev, [mode]: value }));
  };

  const handleRetryImage = () => {
    setErrors({ start: false, end: false, gif: false });
    setRetrySeed((n) => n + 1);
  };

  const appendRetry = (url: string) =>
    retrySeed > 0 ? `${url}?r=${retrySeed}` : url;

  const formatLastSummary = (log: ExerciseLastLog): string => {
    const setsSummary = log.sets
      .slice(0, activeSetsCount)
      .map((s) => {
        if (s.weight !== null && s.reps !== null) return `${s.weight}×${s.reps}`;
        if (s.weight !== null) return `${s.weight} ${unit}`;
        if (s.reps !== null) return `${s.reps}r`;
        return '—';
      })
      .join(' · ');
    return `${formatDisplayDate(log.date)}: ${setsSummary} (${unit})`;
  };

  if (showCollapsedView) {
    return (
      <article
        aria-label={`${exercise.name} — completado`}
        className="rounded-2xl border border-[#16A34A]/40 bg-[#F0FDF4] transition-colors"
      >
        <button
          type="button"
          onClick={() => onToggleCollapse(exercise.id)}
          aria-expanded={false}
          className="tactile-btn flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#16A34A] text-white"
              aria-hidden="true"
            >
              <Check className="h-5 w-5 stroke-[2.75]" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[12px] font-medium text-[#15803D] tabular-nums">
                  {orderNumber}.
                </span>
                <h3 className="truncate text-[16px] font-semibold text-[#14532D]">
                  {exercise.name}
                </h3>
              </div>
              <p className="mt-0.5 text-[13px] text-[#15803D] tabular-nums">
                {activeCheckedCount}/{activeSetsCount} series · {exercise.reps} reps · Completado
              </p>
            </div>
          </div>

          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#16A34A]/25 bg-white text-[#15803D]">
            <ChevronDown className="h-5 w-5" aria-hidden="true" />
          </span>
        </button>
      </article>
    );
  }

  const fallbackReps = parseDefaultReps(exercise.reps);
  const overload = computeOverloadSuggestion(
    exercise,
    lastLog,
    activeSetsCount,
    unit
  );

  return (
    <article
      aria-label={exercise.name}
      className={[
        'rounded-2xl border transition-colors',
        isCompleted
          ? 'border-[#16A34A]/40 bg-[#F0FDF4]'
          : 'border-[#E2E6EC] bg-white',
      ].join(' ')}
    >
      {/* Card Header */}
      <div className="flex items-start justify-between gap-2 p-4 pb-3">
        <div className="flex min-w-0 items-start gap-3">
          {isCompleted ? (
            <span
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#16A34A] text-white"
              aria-label="Ejercicio completado"
            >
              <Check className="h-5 w-5 stroke-[2.75]" aria-hidden="true" />
            </span>
          ) : (
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] font-mono text-[13px] font-semibold text-[#111418] tabular-nums">
              {orderNumber}
            </span>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3
                className={[
                  'text-[18px] font-semibold leading-snug tracking-tight',
                  isCompleted ? 'text-[#14532D]' : 'text-[#111418]',
                ].join(' ')}
              >
                {exercise.name}
              </h3>
              {hasNewPr && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
                  <Award className="h-3 w-3" aria-hidden="true" />
                  PR
                </span>
              )}
            </div>
            <p
              className={[
                'mt-0.5 text-[14px] leading-snug',
                isCompleted ? 'text-[#15803D]' : 'text-[#525B68]',
              ].join(' ')}
            >
              {exercise.target}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOpenHistory(exercise)}
            aria-label={`Ver historial de ${exercise.name}`}
            className="tactile-btn flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-[#525B68] hover:border-[#CBD2DC] hover:text-[#111418]"
          >
            <History className="h-4 w-4" aria-hidden="true" />
          </button>

          {isCompleted ? (
            <button
              type="button"
              onClick={() => onToggleCollapse(exercise.id)}
              aria-expanded={true}
              aria-label={`Colapsar ${exercise.name}`}
              className="tactile-btn inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#16A34A]/30 bg-white px-2.5 text-[13px] font-semibold text-[#15803D] hover:bg-[#DCFCE7]"
            >
              <span className="hidden sm:inline">Colapsar</span>
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <span className="rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] px-2.5 py-2 font-mono text-[13px] font-medium text-[#525B68] tabular-nums">
              {activeCheckedCount}/{activeSetsCount}
            </span>
          )}
        </div>
      </div>

      {/* Media Viewer: Inicio / Fin / GIF */}
      <div className={['px-4', isCompleted ? 'opacity-80' : ''].join(' ')}>
        <div className="overflow-hidden rounded-xl border border-[#E2E6EC] bg-[#ECEFF3]">
          <div className="relative aspect-[3/2] w-full bg-[#ECEFF3]">
            {errors[mediaMode] ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4 text-center">
                <ImageOff className="h-7 w-7 text-[#64748B]" aria-hidden="true" />
                <p className="text-[13px] text-[#525B68]">
                  Recurso no disponible sin conexión en este momento.
                </p>
                <button
                  type="button"
                  onClick={handleRetryImage}
                  className="tactile-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#CBD2DC] bg-white px-3.5 text-[13px] font-medium text-[#111418]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reintentar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenZoom(exercise, mediaMode)}
                aria-label={`Ampliar guía visual de ${exercise.name}`}
                className="relative block h-full w-full cursor-zoom-in focus-visible:outline-offset-[-2px]"
              >
                {(['start', 'end'] as const).map((mode, idx) => {
                  const isVisible = mediaMode === mode;
                  return (
                    <img
                      key={`${exercise.id}-${mode}-${retrySeed}`}
                      src={appendRetry(buildExerciseImageUrl(exercise.images[idx]))}
                      alt={`${exercise.name} — ${mode === 'start' ? 'Posición inicial' : 'Posición final'}`}
                      onLoad={() => setModeError(mode, false)}
                      onError={() => setModeError(mode, true)}
                      className={[
                        'absolute inset-0 h-full w-full object-cover transition-opacity duration-150',
                        isVisible ? 'opacity-100' : 'pointer-events-none opacity-0',
                      ].join(' ')}
                    />
                  );
                })}

                <div
                  className={[
                    'absolute inset-0 flex items-center justify-center bg-white p-2 transition-opacity duration-150',
                    mediaMode === 'gif'
                      ? 'opacity-100'
                      : 'pointer-events-none opacity-0',
                  ].join(' ')}
                >
                  <img
                    key={`${exercise.id}-gif-${retrySeed}`}
                    src={appendRetry(buildExerciseGifUrl(exercise.gifPath))}
                    alt={`${exercise.name} — demostración animada`}
                    onLoad={() => setModeError('gif', false)}
                    onError={() => setModeError('gif', true)}
                    className="aspect-square h-full object-contain"
                  />
                </div>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[#E2E6EC] bg-[#F6F7F9] p-2">
            <div
              role="group"
              aria-label={`Guía visual de ${exercise.name}`}
              className="grid flex-1 grid-cols-3 gap-1 rounded-lg bg-[#ECEFF3] p-1"
            >
              <button
                type="button"
                aria-pressed={mediaMode === 'start'}
                onClick={() => setMediaMode('start')}
                className={[
                  'tactile-btn min-h-[44px] rounded-md px-1.5 text-[13px] font-semibold',
                  mediaMode === 'start'
                    ? 'bg-[#111418] text-white'
                    : 'text-[#525B68] hover:text-[#111418]',
                ].join(' ')}
              >
                Inicio
              </button>
              <button
                type="button"
                aria-pressed={mediaMode === 'end'}
                onClick={() => setMediaMode('end')}
                className={[
                  'tactile-btn min-h-[44px] rounded-md px-1.5 text-[13px] font-semibold',
                  mediaMode === 'end'
                    ? 'bg-[#111418] text-white'
                    : 'text-[#525B68] hover:text-[#111418]',
                ].join(' ')}
              >
                Fin
              </button>
              <button
                type="button"
                aria-pressed={mediaMode === 'gif'}
                onClick={() => setMediaMode('gif')}
                className={[
                  'tactile-btn min-h-[44px] rounded-md px-1.5 text-[13px] font-semibold',
                  mediaMode === 'gif'
                    ? 'bg-[#D97706] text-white'
                    : 'text-[#525B68] hover:text-[#111418]',
                ].join(' ')}
              >
                GIF
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenZoom(exercise, mediaMode)}
              aria-label={`Abrir zoom de ${exercise.name}`}
              className="tactile-btn inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#E2E6EC] bg-white px-3 text-[13px] font-medium text-[#111418] hover:border-[#CBD2DC]"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Zoom</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metrics, Cue, Notes & Sets */}
      <div className={['space-y-3 p-4', isCompleted ? 'opacity-90' : ''].join(' ')}>
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6EC] bg-[#F6F7F9] px-2.5 py-1.5 text-[#111418]">
            <span className="text-[#525B68]">Meta:</span>
            <span className="font-mono font-semibold tabular-nums">
              {exercise.reps} reps
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6EC] bg-[#F6F7F9] px-2.5 py-1.5 text-[#111418]">
            <span className="text-[#525B68]">Descanso:</span>
            <span className="font-mono font-semibold tabular-nums">
              {formatRestBadge(exercise.restSeconds)}
            </span>
          </span>
        </div>

        <div className="rounded-xl border-l-2 border-[#D97706] bg-[#F6F7F9] px-3.5 py-2.5">
          <p className="text-[12px] font-semibold text-[#B45309]">Clave articular</p>
          <p className="mt-0.5 text-[14px] leading-relaxed text-[#111418]">
            {exercise.cue}
          </p>
        </div>

        {/* Progressive Overload Suggestion */}
        <div
          className={[
            'rounded-xl border px-3 py-2.5',
            overload.type === 'increase_weight'
              ? 'border-[#16A34A]/35 bg-[#F0FDF4]'
              : overload.type === 'increase_reps'
                ? 'border-[#F59E0B]/35 bg-[#FFFBEB]'
                : 'border-[#E2E6EC] bg-[#F6F7F9]',
          ].join(' ')}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p
                className={[
                  'flex items-center gap-1.5 text-[13px] font-semibold',
                  overload.type === 'increase_weight'
                    ? 'text-[#15803D]'
                    : overload.type === 'increase_reps'
                      ? 'text-[#B45309]'
                      : 'text-[#111418]',
                ].join(' ')}
              >
                <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{overload.headline}</span>
              </p>
              <p className="mt-0.5 text-[12px] leading-snug text-[#525B68]">
                {overload.detail}
              </p>
            </div>

            {overload.targetWeight !== null && !isCompleted && (
              <button
                type="button"
                onClick={() =>
                  onApplySuggestion(
                    exercise.id,
                    overload.targetWeight,
                    overload.targetReps
                  )
                }
                className="tactile-btn min-h-[36px] shrink-0 rounded-lg border border-[#CBD2DC] bg-white px-2.5 text-[12px] font-semibold text-[#111418] hover:border-[#111418]"
              >
                Aplicar
              </button>
            )}
          </div>
        </div>

        {/* Last Session Reference + Machine Note Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
          {lastLog ? (
            <span className="font-mono text-[#525B68] tabular-nums">
              Última: {formatLastSummary(lastLog)}
            </span>
          ) : (
            <span className="text-[#525B68]">
              {personalRecord.maxWeight !== null
                ? `PR: ${personalRecord.maxWeight} ${unit}`
                : 'Sin marcas previas'}
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowNoteEditor((prev) => !prev)}
            className="tactile-btn inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-[12px] font-medium text-[#525B68] hover:bg-[#ECEFF3] hover:text-[#111418]"
          >
            <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{note.trim() ? 'Editar nota' : 'Nota máquina'}</span>
          </button>
        </div>

        {showNoteEditor && (
          <div>
            <label
              htmlFor={`note-${exercise.id}`}
              className="mb-1 block text-[12px] font-medium text-[#525B68]"
            >
              Nota personal (se conserva entre semanas)
            </label>
            <textarea
              id={`note-${exercise.id}`}
              rows={2}
              value={note}
              onChange={(e) => onChangeNote(exercise.id, e.target.value)}
              placeholder="Ej. Asiento en punto 4, agarre neutro..."
              className="w-full rounded-xl border border-[#CBD2DC] bg-[#F6F7F9] px-3 py-2 text-[14px] text-[#111418] placeholder:text-[#94A3B8] focus:border-[#111418] focus:bg-white focus:outline-none"
            />
          </div>
        )}

        {/* Per-Set Check + Weight + Reps */}
        <div
          className="space-y-2"
          role="group"
          aria-label={`Series de ${exercise.name}`}
        >
          {Array.from({ length: activeSetsCount }, (_, setIndex) => {
            const setItem = sets[setIndex] ?? { done: false, weight: null, reps: null };
            const lastSet = lastLog?.sets[setIndex];
            const prevTodaySet = setIndex > 0 ? sets[setIndex - 1] : undefined;
            const suggestedWeight =
              setItem.weight ??
              prevTodaySet?.weight ??
              overload.targetWeight ??
              lastSet?.weight ??
              lastLog?.sets[0]?.weight ??
              null;
            const suggestedReps =
              setItem.reps ??
              (overload.type !== 'baseline'
                ? overload.targetReps
                : lastSet?.reps ?? fallbackReps);

            return (
              <div
                key={setIndex}
                className={[
                  'grid grid-cols-[auto_1fr_1fr] items-center gap-2 rounded-xl border p-1.5 transition-colors',
                  setItem.done
                    ? 'border-[#16A34A]/45 bg-[#DCFCE7]/55'
                    : 'border-[#E2E6EC] bg-[#F6F7F9]',
                ].join(' ')}
              >
                <button
                  type="button"
                  aria-pressed={setItem.done}
                  onClick={() =>
                    onToggleSet(
                      exercise.id,
                      setIndex,
                      suggestedWeight,
                      suggestedReps
                    )
                  }
                  className={[
                    'tactile-btn flex min-h-[46px] items-center gap-2 rounded-lg border px-2.5 text-[13px] font-semibold sm:px-3 sm:text-[14px]',
                    setItem.done
                      ? 'border-[#16A34A] bg-[#16A34A] text-white'
                      : 'border-[#CBD2DC] bg-white text-[#111418] hover:border-[#94A3B8]',
                  ].join(' ')}
                >
                  <Check
                    className={[
                      'h-4 w-4 stroke-[2.75]',
                      setItem.done ? 'opacity-100' : 'opacity-35',
                    ].join(' ')}
                    aria-hidden="true"
                  />
                  <span>S{setIndex + 1}</span>
                </button>

                <label className="relative block">
                  <span className="sr-only">
                    Peso Serie {setIndex + 1} en {unit}
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min="0"
                    value={setItem.weight ?? ''}
                    placeholder={
                      suggestedWeight !== null ? String(suggestedWeight) : '0'
                    }
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === '') {
                        onUpdateSetField(exercise.id, setIndex, 'weight', null);
                        return;
                      }
                      const num = Number(raw);
                      if (Number.isFinite(num) && num >= 0) {
                        onUpdateSetField(exercise.id, setIndex, 'weight', num);
                      }
                    }}
                    className="min-h-[46px] w-full rounded-lg border border-[#E2E6EC] bg-white pr-8 pl-2.5 font-mono text-[15px] font-semibold text-[#111418] tabular-nums placeholder:text-[#94A3B8] focus:border-[#111418] focus:outline-none"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[12px] font-medium text-[#525B68]">
                    {unit}
                  </span>
                </label>

                <label className="relative block">
                  <span className="sr-only">
                    Repeticiones Serie {setIndex + 1}
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={setItem.reps ?? ''}
                    placeholder={String(suggestedReps)}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === '') {
                        onUpdateSetField(exercise.id, setIndex, 'reps', null);
                        return;
                      }
                      const num = Math.round(Number(raw));
                      if (Number.isFinite(num) && num >= 0) {
                        onUpdateSetField(exercise.id, setIndex, 'reps', num);
                      }
                    }}
                    className="min-h-[46px] w-full rounded-lg border border-[#E2E6EC] bg-white pr-10 pl-2.5 font-mono text-[15px] font-semibold text-[#111418] tabular-nums placeholder:text-[#94A3B8] focus:border-[#111418] focus:outline-none"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[12px] font-medium text-[#525B68]">
                    reps
                  </span>
                </label>
              </div>
            );
          })}
        </div>

        {/* Rest Timer Quick Trigger */}
        <button
          type="button"
          onClick={() => onStartRest(exercise)}
          className={[
            'tactile-btn flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border px-4 text-[14px] font-semibold',
            isThisTimerActive
              ? 'border-[#D97706]/50 bg-[#FFFBEB] text-[#B45309]'
              : 'border-[#E2E6EC] bg-white text-[#111418] hover:border-[#CBD2DC] hover:bg-[#F6F7F9]',
          ].join(' ')}
        >
          <Timer className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
          {isThisTimerActive && activeTimer ? (
            <span className="font-mono tabular-nums">
              {activeTimer.status === 'done'
                ? 'Descanso completado — reiniciar'
                : `Descanso en curso · ${formatCountdown(activeTimer.remainingSeconds)}`}
            </span>
          ) : (
            <span>
              Iniciar descanso ·{' '}
              <span className="font-mono tabular-nums">
                {formatRestBadge(exercise.restSeconds)}
              </span>
            </span>
          )}
        </button>
      </div>
    </article>
  );
}
