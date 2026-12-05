import { Activity, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import Model, {
  type IExerciseData,
  type IMuscleStats,
  type Muscle,
} from 'react-body-highlighter';
import type {
  DayProgressState,
  DayRoutine,
  MuscleSlug,
  WeightUnit,
  WorkoutSessionLog,
} from '../types/routine';
import {
  MUSCLE_META,
  computeMuscleRecovery,
  computeMuscleWorkload,
  computeWeeklyMuscleTargets,
  type MuscleTimeWindow,
} from '../utils/analytics';

interface BodyMuscleMapProps {
  history: WorkoutSessionLog[];
  currentDayRoutine: DayRoutine;
  currentDayProgress: DayProgressState;
  setsCount: number;
  unit: WeightUnit;
  compact?: boolean;
  forcedWindow?: MuscleTimeWindow;
}

const WORKLOAD_COLORS = ['#FDE68A', '#FBBF24', '#F59E0B', '#D97706', '#B45309'];
const RECOVERY_COLORS = ['#DCFCE7', '#FEF08A', '#FDBA74', '#FB923C', '#EF4444'];

const WINDOW_LABELS: Array<{ id: MuscleTimeWindow; label: string }> = [
  { id: 'today', label: 'Hoy' },
  { id: 'week', label: 'Semana' },
  { id: '30d', label: '30 días' },
  { id: 'all', label: 'Total' },
];

export function BodyMuscleMap({
  history,
  currentDayRoutine,
  currentDayProgress,
  setsCount,
  unit,
  compact = false,
  forcedWindow,
}: BodyMuscleMapProps) {
  const [timeWindow, setTimeWindow] = useState<MuscleTimeWindow>(
    forcedWindow ?? 'today'
  );
  const [mapMode, setMapMode] = useState<'workload' | 'recovery'>('workload');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleSlug | null>(null);

  const effectiveWindow = forcedWindow ?? timeWindow;

  const workloadStats = useMemo(
    () =>
      computeMuscleWorkload({
        window: effectiveWindow,
        history,
        currentDayRoutine,
        currentDayProgress,
        setsCount,
      }),
    [effectiveWindow, history, currentDayRoutine, currentDayProgress, setsCount]
  );

  const recoveryStats = useMemo(
    () =>
      computeMuscleRecovery({
        history,
        currentDayRoutine,
        currentDayProgress,
        setsCount,
      }),
    [history, currentDayRoutine, currentDayProgress, setsCount]
  );

  const weekWorkloadStats = useMemo(
    () =>
      computeMuscleWorkload({
        window: 'week',
        history,
        currentDayRoutine,
        currentDayProgress,
        setsCount,
      }),
    [history, currentDayRoutine, currentDayProgress, setsCount]
  );

  const weeklyTargets = useMemo(
    () => computeWeeklyMuscleTargets(weekWorkloadStats),
    [weekWorkloadStats]
  );

  const modelData: IExerciseData[] = useMemo(() => {
    const entries: IExerciseData[] = [];
    if (mapMode === 'workload') {
      for (const stat of Object.values(workloadStats)) {
        if (stat.intensityLevel > 0) {
          entries.push({
            name: stat.label,
            muscles: [stat.slug as Muscle],
            frequency: stat.intensityLevel,
          });
        }
      }
    } else {
      for (const rec of Object.values(recoveryStats)) {
        if (rec.fatigueTier > 0) {
          entries.push({
            name: rec.label,
            muscles: [rec.slug as Muscle],
            frequency: rec.fatigueTier,
          });
        }
      }
    }
    return entries;
  }, [mapMode, workloadStats, recoveryStats]);

  const handleMuscleClick = ({ muscle }: IMuscleStats) => {
    if (muscle in MUSCLE_META) {
      setSelectedMuscle(muscle as MuscleSlug);
    }
  };

  const activeSelection = selectedMuscle ? workloadStats[selectedMuscle] : null;
  const activeRecovery = selectedMuscle ? recoveryStats[selectedMuscle] : null;

  const totalWorkedMuscles = Object.values(workloadStats).filter(
    (m) => m.effectiveSets > 0
  ).length;

  return (
    <div className="space-y-5">
      {!compact && (
        <div className="space-y-2">
          {/* Underlined Editorial Mode Tabs */}
          <div
            role="group"
            aria-label="Modo de mapa corporal"
            className="grid grid-cols-2 gap-2 border-b border-[var(--divider-hairline)]"
          >
            <button
              type="button"
              aria-pressed={mapMode === 'workload'}
              onClick={() => setMapMode('workload')}
              className={[
                'tactile-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 border-b-2 px-2 text-[13px] font-semibold transition-colors',
                mapMode === 'workload'
                  ? 'border-[#111315] text-[var(--ink-primary)]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              ].join(' ')}
            >
              <Activity className="h-4 w-4" aria-hidden="true" />
              <span>Músculos trabajados</span>
            </button>
            <button
              type="button"
              aria-pressed={mapMode === 'recovery'}
              onClick={() => setMapMode('recovery')}
              className={[
                'tactile-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 border-b-2 px-2 text-[13px] font-semibold transition-colors',
                mapMode === 'recovery'
                  ? 'border-[#111315] text-[var(--ink-primary)]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              ].join(' ')}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Recuperación %</span>
            </button>
          </div>

          {mapMode === 'workload' && !forcedWindow && (
            <div
              role="group"
              aria-label="Ventana de tiempo"
              className="grid grid-cols-4 gap-2 border-b border-[var(--divider-hairline)]"
            >
              {WINDOW_LABELS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={effectiveWindow === item.id}
                  onClick={() => setTimeWindow(item.id)}
                  className={[
                    'tactile-btn min-h-[44px] border-b-2 px-1 text-[12px] font-semibold transition-colors',
                    effectiveWindow === item.id
                      ? 'border-[#C25E00] text-[#C25E00]'
                      : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
                  ].join(' ')}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Front + Back SVG Anatomy Models directly on mineral paper */}
      <div>
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col items-center">
            <span className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              Frontal
            </span>
            <Model
              type="anterior"
              data={modelData}
              bodyColor="#DAD9D3"
              highlightedColors={
                mapMode === 'workload' ? WORKLOAD_COLORS : RECOVERY_COLORS
              }
              onClick={handleMuscleClick}
              style={{ width: compact ? '7.2rem' : '8.75rem', maxWidth: '100%' }}
            />
          </div>

          <div className="flex flex-col items-center">
            <span className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              Posterior
            </span>
            <Model
              type="posterior"
              data={modelData}
              bodyColor="#DAD9D3"
              highlightedColors={
                mapMode === 'workload' ? WORKLOAD_COLORS : RECOVERY_COLORS
              }
              onClick={handleMuscleClick}
              style={{ width: compact ? '7.2rem' : '8.75rem', maxWidth: '100%' }}
            />
          </div>
        </div>

        {/* Scale Legend */}
        <div className="mt-3 flex items-center justify-between border-t border-[var(--divider-hairline)] pt-2.5 text-[11px] text-[var(--ink-secondary)]">
          <span>
            {mapMode === 'workload'
              ? `${totalWorkedMuscles} grupos activos`
              : '100% recuperado'}
          </span>
          <div className="flex items-center gap-1">
            <span className="h-2.5 w-3 rounded-xs bg-[#DAD9D3]" />
            {(mapMode === 'workload' ? WORKLOAD_COLORS : RECOVERY_COLORS).map(
              (c) => (
                <span
                  key={c}
                  className="h-2.5 w-3 rounded-xs"
                  style={{ backgroundColor: c }}
                />
              )
            )}
            <span className="ml-1">
              {mapMode === 'workload' ? 'Mayor carga' : 'Fatigado'}
            </span>
          </div>
        </div>
      </div>

      {/* Selected Muscle Inspector — pure typography, zero pill boxes */}
      {!compact && (
        <div className="border-t border-[var(--divider-hairline)] pt-4">
          {activeSelection && activeRecovery ? (
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                  {activeSelection.label}
                </h3>
                <span className="font-mono text-[12px] font-semibold text-[#15803D] tabular-nums">
                  {activeRecovery.recoveryPercent}% recuperado
                </span>
              </div>

              <p className="mt-1.5 font-mono text-[13px] text-[var(--ink-primary)] tabular-nums">
                {activeSelection.effectiveSets} series efectivas
                {activeSelection.volume > 0 &&
                  ` · ${activeSelection.volume.toLocaleString('es-ES')} ${unit}`}
                {activeRecovery.hoursSinceLastWorked !== null &&
                  ` · hace ${activeRecovery.hoursSinceLastWorked}h`}
              </p>

              {activeSelection.exercises.length > 0 ? (
                <p className="mt-1.5 text-[12px] text-[var(--ink-secondary)]">
                  Ejercicios: {activeSelection.exercises.join(', ')}
                </p>
              ) : (
                <p className="mt-1.5 text-[12px] text-[var(--ink-secondary)]">
                  Sin series registradas en esta ventana de tiempo.
                </p>
              )}
            </div>
          ) : (
            <p className="text-center text-[13px] text-[var(--ink-secondary)]">
              Toca cualquier músculo en el cuerpo para ver sus series, volumen y estado de recuperación.
            </p>
          )}
        </div>
      )}

      {/* Weekly Sets per Muscle Group */}
      {!compact && (
        <div className="border-t border-[var(--divider-hairline)] pt-5">
          <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">
            Series efectivas de esta semana
          </h3>
          <p className="mt-0.5 text-[12px] text-[var(--ink-secondary)]">
            Músculos primarios suman 1.0 serie y secundarios 0.5 frente a tu meta semanal.
          </p>

          <div className="mt-3.5 space-y-2.5">
            {weeklyTargets.map((item) => {
              const pct = Math.min(
                100,
                Math.round((item.effectiveSets / item.targetMax) * 100)
              );
              const inOptimal = item.effectiveSets >= item.targetMin;
              return (
                <div key={item.group}>
                  <div className="flex items-baseline justify-between text-[12px]">
                    <span className="font-medium text-[var(--ink-primary)]">
                      {item.group}
                    </span>
                    <span className="font-mono text-[var(--ink-secondary)] tabular-nums">
                      <strong className="text-[var(--ink-primary)]">
                        {item.effectiveSets}
                      </strong>{' '}
                      / {item.targetMin}–{item.targetMax} s
                    </span>
                  </div>
                  <div className="mt-1 h-[3px] w-full overflow-hidden rounded-full bg-[var(--divider-hairline)]">
                    <div
                      className={[
                        'h-full rounded-full transition-[width] duration-200',
                        inOptimal ? 'bg-[#16A34A]' : 'bg-[#C25E00]',
                      ].join(' ')}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
