import {
  ArrowLeftRight,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Disc,
  History,
  ImageOff,
  Maximize2,
  Minus,
  NotebookPen,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Timer,
  TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { buildExerciseGifUrl, buildExerciseImageUrl } from '../data/routine';
import type {
  ExerciseEffort,
  ExerciseItem,
  ExerciseMediaMode,
  ExerciseOverride,
  RestSecondsOption,
  SetPerformance,
  WeightUnit,
} from '../types/routine';
import { isPlateCalculableExercise } from '../utils/plates';
import { computeOverloadSuggestion } from '../utils/progression';
import { getSwapAlternatives } from '../utils/routineOverrides';
import {
  splitExerciseSets,
  type ExerciseLastLog,
  type ExercisePersonalRecord,
} from '../utils/storage';
import {
  formatCountdown,
  formatDisplayDate,
  formatRestBadge,
} from '../utils/time';

export type SetSlotTarget =
  | { kind: 'warmup'; warmupIndex: number }
  | { kind: 'working'; workingIndex: number };

interface ExerciseCardProps {
  index: number;
  baseExerciseId: string;
  exercise: ExerciseItem;
  isSwapped: boolean;
  override?: ExerciseOverride;
  sets: SetPerformance[];
  targetWorkingSets: number;
  isCompleted: boolean;
  isCollapsed: boolean;
  unit: WeightUnit;
  note: string;
  effort?: ExerciseEffort;
  lastLog: ExerciseLastLog | null;
  recentLogs: ExerciseLastLog[];
  personalRecord: ExercisePersonalRecord;
  activeTimer: {
    exerciseId: string;
    remainingSeconds: number;
    status: 'running' | 'paused' | 'done';
  } | null;
  onToggleSet: (
    exerciseId: string,
    slot: SetSlotTarget,
    suggestedWeight: number | null,
    suggestedReps: number | null
  ) => void;
  onUpdateSetField: (
    exerciseId: string,
    slot: SetSlotTarget,
    field: 'weight' | 'reps',
    value: number | null
  ) => void;
  onApplySuggestion: (
    exerciseId: string,
    weight: number | null,
    reps: number
  ) => void;
  onAddWorkingSet: (exerciseId: string, currentCount: number) => void;
  onRemoveWorkingSet: (exerciseId: string, currentCount: number) => void;
  onAddWarmupSet: (exerciseId: string) => void;
  onRemoveWarmupSet: (exerciseId: string) => void;
  onSetEffort: (exerciseId: string, effort: ExerciseEffort | null) => void;
  onSwapExercise: (baseExerciseId: string, targetExerciseId: string | null) => void;
  onUpdateOverride: (exerciseId: string, next: ExerciseOverride | null) => void;
  onOpenPlateCalc: (exercise: ExerciseItem, suggestedWeight: number | null) => void;
  onChangeNote: (exerciseId: string, value: string) => void;
  onToggleCollapse: (exerciseId: string) => void;
  onStartRest: (exercise: ExerciseItem) => void;
  onOpenZoom: (exercise: ExerciseItem, initialMode: ExerciseMediaMode) => void;
  onOpenHistory: (exercise: ExerciseItem) => void;
}

const EFFORT_OPTIONS: Array<{
  id: ExerciseEffort;
  label: string;
  sub: string;
}> = [
  { id: 'easy', label: 'Fácil', sub: 'RIR 3+' },
  { id: 'solid', label: 'Justo', sub: 'RIR 1–2' },
  { id: 'limit', label: 'Al límite', sub: 'RIR 0' },
];

const REST_OPTIONS: RestSecondsOption[] = [60, 90, 120, 150];

function parseDefaultReps(repsText: string): number {
  const match = /(\d+)/.exec(repsText);
  return match ? Number(match[1]) : 10;
}

export function ExerciseCard({
  index,
  baseExerciseId,
  exercise,
  isSwapped,
  override,
  sets,
  targetWorkingSets,
  isCompleted,
  isCollapsed,
  unit,
  note,
  effort,
  lastLog,
  recentLogs,
  personalRecord,
  activeTimer,
  onToggleSet,
  onUpdateSetField,
  onApplySuggestion,
  onAddWorkingSet,
  onRemoveWorkingSet,
  onAddWarmupSet,
  onRemoveWarmupSet,
  onSetEffort,
  onSwapExercise,
  onUpdateOverride,
  onOpenPlateCalc,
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
  const [showSwapPanel, setShowSwapPanel] = useState(false);
  const [showCustomizePanel, setShowCustomizePanel] = useState(false);

  const { warmupSets, workingSets } = splitExerciseSets(sets, targetWorkingSets);
  const effectiveWorkingCount = workingSets.length;
  const activeCheckedCount = workingSets.filter((slot) => slot.set.done).length;

  const showCollapsedView = isCompleted && isCollapsed;
  const orderNumber = String(index + 1).padStart(2, '0');
  const isThisTimerActive = activeTimer?.exerciseId === exercise.id;

  const hasNewPr = workingSets.some(({ set }) => {
    if (!set.done || set.weight === null) return false;
    return (
      personalRecord.maxWeight !== null && set.weight > personalRecord.maxWeight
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
      .slice(0, Math.max(effectiveWorkingCount, log.sets.length))
      .map((s) => {
        if (s.weight !== null && s.reps !== null) return `${s.weight}×${s.reps}`;
        if (s.weight !== null) return `${s.weight} ${unit}`;
        if (s.reps !== null) return `${s.reps}r`;
        return '—';
      })
      .join(' · ');
    return `${formatDisplayDate(log.date)}: ${setsSummary} en ${unit}`;
  };

  if (showCollapsedView) {
    return (
      <article
        aria-label={`${exercise.name} — completado`}
        className="border-t border-[var(--divider-hairline)] pt-4"
      >
        <button
          type="button"
          onClick={() => onToggleCollapse(exercise.id)}
          aria-expanded={false}
          className="tactile-btn flex min-h-[56px] w-full items-center justify-between gap-3 text-left"
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#16A34A] text-white"
              aria-hidden="true"
            >
              <Check className="h-4 w-4 stroke-[3]" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-[22px] font-bold leading-none text-[#15803D] tabular-nums">
                  {orderNumber}
                </span>
                <h3 className="truncate text-[16px] font-semibold text-[#15803D]">
                  {exercise.name}
                </h3>
                {hasNewPr && (
                  <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#C25E00]">
                    · PR
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)] tabular-nums">
                {activeCheckedCount}/{effectiveWorkingCount} series · {exercise.reps} reps · Completado
              </p>
            </div>
          </div>

          <span className="btn-ghost h-11 w-11 shrink-0 text-[#15803D]">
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
    effectiveWorkingCount,
    unit,
    recentLogs
  );

  const firstKnownWeight =
    workingSets.find((s) => s.set.weight !== null)?.set.weight ??
    overload.targetWeight ??
    lastLog?.sets[0]?.weight ??
    null;

  const swapAlternatives = getSwapAlternatives(exercise);
  const showPlateTool = isPlateCalculableExercise(exercise.dbId);

  const activeMediaSrc =
    mediaMode === 'gif'
      ? appendRetry(buildExerciseGifUrl(exercise.gifPath))
      : appendRetry(buildExerciseImageUrl(exercise.images[mediaMode === 'start' ? 0 : 1]));
  const activeMediaAlt =
    mediaMode === 'gif'
      ? `${exercise.name} — demostración animada`
      : `${exercise.name} — ${mediaMode === 'start' ? 'Posición inicial' : 'Posición final'}`;

  return (
    <article
      aria-label={exercise.name}
      className="border-t border-[var(--divider-hairline)] pt-6"
    >
      {/* Editorial Exercise Header: monumental Big Shoulders index, zero boxes */}
      <div className="flex items-start justify-between gap-2 pb-4">
        <div className="flex min-w-0 items-start gap-3">
          {isCompleted ? (
            <span
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#16A34A] text-white"
              aria-label="Ejercicio completado"
            >
              <Check className="h-5 w-5 stroke-[2.75]" aria-hidden="true" />
            </span>
          ) : (
            <span className="font-display shrink-0 text-[38px] font-bold leading-[0.88] tracking-tight text-[var(--ink-primary)] tabular-nums">
              {orderNumber}
            </span>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h3
                className={[
                  'text-[19px] font-semibold leading-snug tracking-tight',
                  isCompleted ? 'text-[#15803D]' : 'text-[var(--ink-primary)]',
                ].join(' ')}
              >
                {exercise.name}
              </h3>
              {hasNewPr && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#C25E00]">
                  <Award className="h-3 w-3" aria-hidden="true" />
                  PR
                </span>
              )}
              {isSwapped && (
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0369A1]">
                  · Sustituto
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[14px] leading-snug text-[var(--ink-secondary)]">
              {exercise.target}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!isCompleted && (
            <span className="font-mono text-[13px] font-semibold text-[var(--ink-secondary)] tabular-nums">
              {activeCheckedCount}/{effectiveWorkingCount}
            </span>
          )}

          <button
            type="button"
            onClick={() => onOpenHistory(exercise)}
            aria-label={`Ver historial de ${exercise.name}`}
            className="tactile-btn btn-ghost h-11 w-11"
          >
            <History className="h-4 w-4" aria-hidden="true" />
          </button>

          {isCompleted && (
            <button
              type="button"
              onClick={() => onToggleCollapse(exercise.id)}
              aria-expanded={true}
              aria-label={`Colapsar ${exercise.name}`}
              className="tactile-btn btn-ghost gap-1 px-2.5 text-[13px] font-semibold text-[#15803D]"
            >
              <span className="hidden sm:inline">Colapsar</span>
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Media Viewer: pure photography + underlined editorial tabs directly below */}
      <div className={isCompleted ? 'opacity-80' : ''}>
        <div className="relative aspect-[3/2] w-full overflow-hidden rounded-lg bg-[#EAEAE5]">
          {errors[mediaMode] ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4 text-center">
              <ImageOff className="h-7 w-7 text-[var(--ink-muted)]" aria-hidden="true" />
              <p className="text-[13px] text-[var(--ink-secondary)]">
                Recurso no disponible sin conexión en este momento.
              </p>
              <button
                type="button"
                onClick={handleRetryImage}
                className="tactile-btn btn-ghost gap-1.5 px-3 text-[13px] font-medium text-[var(--ink-primary)]"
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
              className={[
                'relative flex h-full w-full cursor-zoom-in items-center justify-center focus-visible:outline-offset-[-2px]',
                mediaMode === 'gif' ? 'bg-white p-2' : '',
              ].join(' ')}
            >
              <img
                key={`${exercise.id}-${mediaMode}-${retrySeed}`}
                src={activeMediaSrc}
                crossOrigin="anonymous"
                alt={activeMediaAlt}
                onLoad={() => setModeError(mediaMode, false)}
                onError={() => setModeError(mediaMode, true)}
                className={
                  mediaMode === 'gif'
                    ? 'aspect-square h-full object-contain'
                    : 'h-full w-full object-cover'
                }
              />
            </button>
          )}
        </div>

        {/* Underlined Media Mode Tabs + Ghost Zoom */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--divider-hairline)]">
          <div
            role="group"
            aria-label={`Guía visual de ${exercise.name}`}
            className="grid flex-1 grid-cols-3 gap-2"
          >
            <button
              type="button"
              aria-pressed={mediaMode === 'start'}
              onClick={() => setMediaMode('start')}
              className={[
                'tactile-btn min-h-[44px] border-b-2 px-1 text-[13px] font-semibold transition-colors',
                mediaMode === 'start'
                  ? 'border-[#111315] text-[var(--ink-primary)]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              ].join(' ')}
            >
              Inicio
            </button>
            <button
              type="button"
              aria-pressed={mediaMode === 'end'}
              onClick={() => setMediaMode('end')}
              className={[
                'tactile-btn min-h-[44px] border-b-2 px-1 text-[13px] font-semibold transition-colors',
                mediaMode === 'end'
                  ? 'border-[#111315] text-[var(--ink-primary)]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              ].join(' ')}
            >
              Fin
            </button>
            <button
              type="button"
              aria-pressed={mediaMode === 'gif'}
              onClick={() => setMediaMode('gif')}
              className={[
                'tactile-btn min-h-[44px] border-b-2 px-1 text-[13px] font-semibold transition-colors',
                mediaMode === 'gif'
                  ? 'border-[#C25E00] text-[#C25E00]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              ].join(' ')}
            >
              GIF
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenZoom(exercise, mediaMode)}
            aria-label={`Abrir zoom de ${exercise.name}`}
            className="tactile-btn btn-ghost min-w-[44px] gap-1.5 px-2.5 text-[13px] font-medium"
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Zoom</span>
          </button>
        </div>
      </div>

      {/* Metrics, Cue, Overload, Notes & Ledger Sets */}
      <div className={['space-y-4 pt-4', isCompleted ? 'opacity-90' : ''].join(' ')}>
        {/* Typographic Metrics + Ghost Tool Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <span
              className={[
                'text-[11px] font-semibold uppercase tracking-wider',
                exercise.mechanic === 'compound'
                  ? 'text-[#C25E00]'
                  : 'text-[var(--ink-secondary)]',
              ].join(' ')}
            >
              {exercise.mechanic === 'compound' ? 'Compuesto' : 'Aislado'}
            </span>
            <span className="text-[var(--ink-secondary)]" aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
              {exercise.reps} reps
            </span>
            <span className="text-[var(--ink-secondary)]" aria-hidden="true">·</span>
            <span>
              <span className="text-[var(--ink-secondary)]">Desc. </span>
              <span className="font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                {formatRestBadge(exercise.restSeconds)}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {showPlateTool && (
              <button
                type="button"
                onClick={() => onOpenPlateCalc(exercise, firstKnownWeight)}
                aria-label={`Calculadora de discos para ${exercise.name}`}
                className="tactile-btn btn-ghost gap-1.5 px-2.5 text-[12px] font-medium text-[var(--ink-primary)]"
              >
                <Disc className="h-3.5 w-3.5 text-[#C25E00]" aria-hidden="true" />
                <span>Discos</span>
              </button>
            )}

            {(swapAlternatives.length > 0 || isSwapped) && (
              <button
                type="button"
                aria-expanded={showSwapPanel}
                onClick={() => {
                  setShowSwapPanel((p) => !p);
                  setShowCustomizePanel(false);
                }}
                aria-label={`Sustituir ejercicio ${exercise.name}`}
                className={[
                  'tactile-btn btn-ghost gap-1.5 px-2.5 text-[12px] font-medium',
                  isSwapped || showSwapPanel
                    ? 'text-[#0369A1] underline decoration-[#0369A1] underline-offset-4'
                    : '',
                ].join(' ')}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isSwapped ? 'Cambiado' : 'Cambiar'}</span>
              </button>
            )}

            <button
              type="button"
              aria-expanded={showCustomizePanel}
              onClick={() => {
                setShowCustomizePanel((p) => !p);
                setShowSwapPanel(false);
              }}
              aria-label={`Ajustar metas de ${exercise.name}`}
              className={[
                'tactile-btn flex h-11 w-11 items-center justify-center rounded-lg',
                override || showCustomizePanel
                  ? 'bg-[#111315] text-white'
                  : 'btn-ghost',
              ].join(' ')}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Inline Swap Selector ("Máquina ocupada") — border-l-2 + hairline list, zero box */}
        {showSwapPanel && (
          <div className="space-y-2 border-l-2 border-[#0369A1] pl-3.5 py-0.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#0369A1]">
                ¿Máquina ocupada? Sustituir por hoy
              </p>
              {isSwapped && (
                <button
                  type="button"
                  onClick={() => {
                    onSwapExercise(baseExerciseId, null);
                    setShowSwapPanel(false);
                  }}
                  className="tactile-btn btn-ghost px-2.5 text-[12px] font-semibold text-[var(--ink-primary)] underline underline-offset-4"
                >
                  Restaurar original
                </button>
              )}
            </div>
            <div className="divide-y divide-[var(--divider-hairline)]">
              {swapAlternatives.map((alt) => (
                <button
                  key={alt.id}
                  type="button"
                  onClick={() => {
                    onSwapExercise(baseExerciseId, alt.id);
                    setShowSwapPanel(false);
                  }}
                  className="tactile-btn flex min-h-[44px] w-full items-center justify-between gap-2 py-2 text-left hover:bg-[var(--bg-hover)]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[var(--ink-primary)]">
                      {alt.name}
                    </p>
                    <p className="truncate text-[12px] text-[var(--ink-secondary)]">
                      {alt.target}
                    </p>
                  </div>
                  <span className="shrink-0 text-[12px] font-semibold text-[#0369A1]">
                    Elegir
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Inline Light Routine Customization — zero gray box */}
        {showCustomizePanel && (
          <div className="space-y-3 border-l-2 border-[#111315] pl-3.5 py-0.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
                Personalizar este ejercicio
              </p>
              {override && (
                <button
                  type="button"
                  onClick={() => onUpdateOverride(exercise.id, null)}
                  className="tactile-btn btn-ghost px-2.5 text-[12px] font-medium underline underline-offset-4"
                >
                  Restablecer
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[var(--ink-secondary)]">
                Series base
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Reducir series objetivo"
                  onClick={() =>
                    onUpdateOverride(exercise.id, {
                      ...override,
                      targetSets: Math.max(1, targetWorkingSets - 1),
                    })
                  }
                  className="tactile-btn btn-ghost h-11 w-11 text-[var(--ink-primary)]"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="w-8 text-center font-mono text-[15px] font-semibold text-[var(--ink-primary)] tabular-nums">
                  {targetWorkingSets}
                </span>
                <button
                  type="button"
                  aria-label="Aumentar series objetivo"
                  onClick={() =>
                    onUpdateOverride(exercise.id, {
                      ...override,
                      targetSets: Math.min(6, targetWorkingSets + 1),
                    })
                  }
                  className="tactile-btn btn-ghost h-11 w-11 text-[var(--ink-primary)]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div>
              <span className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
                Descanso
              </span>
              <div className="grid grid-cols-4 gap-2 border-b border-[var(--divider-hairline)]">
                {REST_OPTIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    aria-pressed={exercise.restSeconds === sec}
                    onClick={() =>
                      onUpdateOverride(exercise.id, {
                        ...override,
                        restSeconds: sec,
                      })
                    }
                    className={[
                      'tactile-btn min-h-[44px] border-b-2 font-mono text-[12px] font-semibold transition-colors',
                      exercise.restSeconds === sec
                        ? 'border-[#111315] text-[var(--ink-primary)]'
                        : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
                    ].join(' ')}
                  >
                    {formatRestBadge(sec)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Editorial Joint Cue directly on mineral paper */}
        <div className="border-l-2 border-[#C25E00] py-0.5 pl-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C25E00]">
            Clave articular
          </p>
          <p className="mt-0.5 text-[14px] leading-relaxed text-[var(--ink-primary)]">
            {exercise.cue}
          </p>
        </div>

        {/* Progressive Overload Suggestion — pure ink directly on paper, zero background box */}
        <div className="flex items-start justify-between gap-3 pt-0.5">
          <div className="min-w-0">
            <p
              className={[
                'flex items-center gap-1.5 text-[13px] font-semibold',
                overload.type === 'increase_weight'
                  ? 'text-[#15803D]'
                  : overload.type === 'deload'
                    ? 'text-[#0369A1]'
                    : overload.type === 'increase_reps' ||
                        overload.type === 'consolidate'
                      ? 'text-[#C25E00]'
                      : 'text-[var(--ink-primary)]',
              ].join(' ')}
            >
              <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{overload.headline}</span>
            </p>
            <p className="mt-0.5 text-[12px] leading-snug text-[var(--ink-secondary)]">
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
              className="tactile-btn min-h-[44px] shrink-0 rounded-lg border border-[#111315] px-3 text-[12px] font-semibold text-[var(--ink-primary)] hover:bg-[#111315] hover:text-white"
            >
              Aplicar
            </button>
          )}
        </div>

        {/* Last Session Reference + Ghost Note Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
          {lastLog ? (
            <span className="font-mono text-[var(--ink-secondary)] tabular-nums">
              Última: {formatLastSummary(lastLog)}
            </span>
          ) : (
            <span className="text-[var(--ink-secondary)]">
              {personalRecord.maxWeight !== null
                ? `PR: ${personalRecord.maxWeight} ${unit}`
                : 'Sin marcas previas'}
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowNoteEditor((prev) => !prev)}
            className="tactile-btn btn-ghost gap-1.5 px-2.5 text-[12px] font-medium"
          >
            <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{note.trim() ? 'Editar nota' : 'Nota máquina'}</span>
          </button>
        </div>

        {showNoteEditor && (
          <div>
            <label
              htmlFor={`note-${exercise.id}`}
              className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]"
            >
              Nota personal que se conserva entre semanas
            </label>
            <textarea
              id={`note-${exercise.id}`}
              rows={2}
              value={note}
              onChange={(e) => onChangeNote(exercise.id, e.target.value)}
              placeholder="Ej. Asiento en punto 4, agarre neutro..."
              className="field-line !min-h-[64px] py-2 leading-snug"
            />
          </div>
        )}

        {/* Per-Set Ledger Rows: hairline underline inputs, zero boxes */}
        <div
          className="space-y-2.5"
          role="group"
          aria-label={`Series de ${exercise.name}`}
        >
          {warmupSets.map((slot, warmupIndex) => {
            const setItem = slot.set;
            const suggestedWarmupWeight =
              firstKnownWeight !== null
                ? Math.max(2.5, Math.round((firstKnownWeight * 0.5) / 2.5) * 2.5)
                : null;

            return (
              <div
                key={`w-${warmupIndex}`}
                className="grid grid-cols-[auto_1fr_1fr] items-end gap-3"
              >
                <button
                  type="button"
                  aria-pressed={setItem.done}
                  aria-label={`Serie de calentamiento W${warmupIndex + 1}`}
                  onClick={() =>
                    onToggleSet(
                      exercise.id,
                      { kind: 'warmup', warmupIndex },
                      suggestedWarmupWeight,
                      10
                    )
                  }
                  className={[
                    'tactile-btn flex min-h-[46px] min-w-[66px] items-center justify-center gap-1.5 rounded-lg border px-2.5 text-[13px] font-semibold',
                    setItem.done
                      ? 'border-[#C25E00] bg-[#C25E00] text-white'
                      : 'border-[#C25E00]/45 text-[#C25E00] hover:border-[#C25E00]',
                  ].join(' ')}
                >
                  <Check
                    className={[
                      'h-4 w-4 stroke-[2.75]',
                      setItem.done ? 'opacity-100' : 'opacity-45',
                    ].join(' ')}
                    aria-hidden="true"
                  />
                  <span>W{warmupIndex + 1}</span>
                </button>

                <label className="relative block min-w-0">
                  <span className="sr-only">
                    Peso Calentamiento {warmupIndex + 1} en {unit}
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min="0"
                    value={setItem.weight ?? ''}
                    placeholder={
                      suggestedWarmupWeight !== null
                        ? String(suggestedWarmupWeight)
                        : '0'
                    }
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === '') {
                        onUpdateSetField(
                          exercise.id,
                          { kind: 'warmup', warmupIndex },
                          'weight',
                          null
                        );
                        return;
                      }
                      const num = Number(raw);
                      if (Number.isFinite(num) && num >= 0) {
                        onUpdateSetField(
                          exercise.id,
                          { kind: 'warmup', warmupIndex },
                          'weight',
                          num
                        );
                      }
                    }}
                    className="field-line pr-8 pl-1 font-mono font-semibold tabular-nums"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-1 flex items-center text-[12px] font-medium text-[var(--ink-secondary)]">
                    {unit}
                  </span>
                </label>

                <label className="relative block min-w-0">
                  <span className="sr-only">
                    Repeticiones Calentamiento {warmupIndex + 1}
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={setItem.reps ?? ''}
                    placeholder="10"
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === '') {
                        onUpdateSetField(
                          exercise.id,
                          { kind: 'warmup', warmupIndex },
                          'reps',
                          null
                        );
                        return;
                      }
                      const num = Math.round(Number(raw));
                      if (Number.isFinite(num) && num >= 0) {
                        onUpdateSetField(
                          exercise.id,
                          { kind: 'warmup', warmupIndex },
                          'reps',
                          num
                        );
                      }
                    }}
                    className="field-line pr-10 pl-1 font-mono font-semibold tabular-nums"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-1 flex items-center text-[12px] font-medium text-[var(--ink-secondary)]">
                    reps
                  </span>
                </label>
              </div>
            );
          })}

          {workingSets.map((slot, workingIndex) => {
            const setItem = slot.set;
            const lastSet = lastLog?.sets[workingIndex];
            const prevTodaySet =
              workingIndex > 0 ? workingSets[workingIndex - 1]?.set : undefined;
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
                key={`s-${workingIndex}`}
                className="grid grid-cols-[auto_1fr_1fr] items-end gap-3"
              >
                <button
                  type="button"
                  aria-pressed={setItem.done}
                  onClick={() =>
                    onToggleSet(
                      exercise.id,
                      { kind: 'working', workingIndex },
                      suggestedWeight,
                      suggestedReps
                    )
                  }
                  className={[
                    'tactile-btn flex min-h-[46px] min-w-[66px] items-center justify-center gap-1.5 rounded-lg border px-2.5 text-[13px] font-semibold sm:text-[14px]',
                    setItem.done
                      ? 'border-[#16A34A] bg-[#16A34A] text-white'
                      : 'border-[var(--line-field)] text-[var(--ink-primary)] hover:border-[#111315]',
                  ].join(' ')}
                >
                  <Check
                    className={[
                      'h-4 w-4 stroke-[2.75]',
                      setItem.done ? 'opacity-100' : 'opacity-35',
                    ].join(' ')}
                    aria-hidden="true"
                  />
                  <span>S{workingIndex + 1}</span>
                </button>

                <label className="relative block min-w-0">
                  <span className="sr-only">
                    Peso Serie {workingIndex + 1} en {unit}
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
                        onUpdateSetField(
                          exercise.id,
                          { kind: 'working', workingIndex },
                          'weight',
                          null
                        );
                        return;
                      }
                      const num = Number(raw);
                      if (Number.isFinite(num) && num >= 0) {
                        onUpdateSetField(
                          exercise.id,
                          { kind: 'working', workingIndex },
                          'weight',
                          num
                        );
                      }
                    }}
                    className="field-line pr-8 pl-1 font-mono font-semibold tabular-nums"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-1 flex items-center text-[12px] font-medium text-[var(--ink-secondary)]">
                    {unit}
                  </span>
                </label>

                <label className="relative block min-w-0">
                  <span className="sr-only">
                    Repeticiones Serie {workingIndex + 1}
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
                        onUpdateSetField(
                          exercise.id,
                          { kind: 'working', workingIndex },
                          'reps',
                          null
                        );
                        return;
                      }
                      const num = Math.round(Number(raw));
                      if (Number.isFinite(num) && num >= 0) {
                        onUpdateSetField(
                          exercise.id,
                          { kind: 'working', workingIndex },
                          'reps',
                          num
                        );
                      }
                    }}
                    className="field-line pr-10 pl-1 font-mono font-semibold tabular-nums"
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-1 flex items-center text-[12px] font-medium text-[var(--ink-secondary)]">
                    reps
                  </span>
                </label>
              </div>
            );
          })}

          {/* Dynamic Set Controls — ghost links */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {effectiveWorkingCount < 6 && (
              <button
                type="button"
                onClick={() => onAddWorkingSet(exercise.id, effectiveWorkingCount)}
                className="tactile-btn btn-ghost gap-1 px-2.5 text-[12px] font-semibold text-[var(--ink-primary)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Serie
              </button>
            )}

            {warmupSets.length < 3 && (
              <button
                type="button"
                onClick={() => onAddWarmupSet(exercise.id)}
                className="tactile-btn btn-ghost gap-1 px-2.5 text-[12px] font-semibold text-[#C25E00]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Aproximación W
              </button>
            )}

            {effectiveWorkingCount > targetWorkingSets && (
              <button
                type="button"
                onClick={() =>
                  onRemoveWorkingSet(exercise.id, effectiveWorkingCount)
                }
                aria-label="Quitar última serie"
                className="tactile-btn btn-ghost gap-1 px-2.5 text-[12px] font-medium hover:text-[#B91C1C]"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                Serie
              </button>
            )}

            {warmupSets.length > 0 && (
              <button
                type="button"
                onClick={() => onRemoveWarmupSet(exercise.id)}
                aria-label="Quitar serie de aproximación"
                className="tactile-btn btn-ghost gap-1 px-2.5 text-[12px] font-medium hover:text-[#B91C1C]"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                W
              </button>
            )}
          </div>
        </div>

        {/* Light Effort / RIR Selector — underlined editorial tabs */}
        {activeCheckedCount > 0 && (
          <div className="border-t border-[var(--divider-hairline)] pt-3">
            <p className="mb-1 text-[12px] font-medium text-[var(--ink-secondary)]">
              Sensación final para ajustar tu progresión:
            </p>
            <div className="grid grid-cols-3 gap-2 border-b border-[var(--divider-hairline)]">
              {EFFORT_OPTIONS.map((opt) => {
                const selected = effort === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      onSetEffort(exercise.id, selected ? null : opt.id)
                    }
                    className={[
                      'tactile-btn flex min-h-[44px] flex-col items-center justify-center border-b-2 px-1 py-1 text-center transition-colors',
                      selected
                        ? opt.id === 'limit'
                          ? 'border-[#C25E00] text-[#C25E00]'
                          : 'border-[#111315] text-[var(--ink-primary)]'
                        : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
                    ].join(' ')}
                  >
                    <span className="text-[12px] font-semibold leading-tight">
                      {opt.label}
                    </span>
                    <span className="text-[11px] leading-tight opacity-80">
                      {opt.sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Rest Timer Quick Trigger — architectural line control, zero background box */}
        <button
          type="button"
          onClick={() => onStartRest(exercise)}
          className={[
            'tactile-btn flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border px-4 text-[14px] font-semibold transition-colors',
            isThisTimerActive
              ? 'border-[#C25E00] text-[#C25E00] hover:bg-[#C25E00]/5'
              : 'border-[var(--divider-hairline)] text-[var(--ink-primary)] hover:border-[#111315]',
          ].join(' ')}
        >
          <Timer className="h-4 w-4 shrink-0 text-[#C25E00]" aria-hidden="true" />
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
