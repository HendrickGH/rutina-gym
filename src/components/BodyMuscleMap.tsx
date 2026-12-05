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
    <div className="space-y-4">
      {!compact && (
        <div className="space-y-2.5">
          {/* Map Mode Toggle: Workload vs Recovery */}
          <div
            role="group"
            aria-label="Modo de mapa corporal"
            className="grid grid-cols-2 gap-1 rounded-xl bg-[#ECEFF3] p-1"
          >
            <button
              type="button"
              aria-pressed={mapMode === 'workload'}
              onClick={() => setMapMode('workload')}
              className={[
                'tactile-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold',
                mapMode === 'workload'
                  ? 'bg-[#111418] text-white'
                  : 'text-[#525B68] hover:text-[#111418]',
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
                'tactile-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold',
                mapMode === 'recovery'
                  ? 'bg-[#111418] text-white'
                  : 'text-[#525B68] hover:text-[#111418]',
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
              className="grid grid-cols-4 gap-1 rounded-xl bg-[#F6F7F9] p-1 border border-[#E2E6EC]"
            >
              {WINDOW_LABELS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={effectiveWindow === item.id}
                  onClick={() => setTimeWindow(item.id)}
                  className={[
                    'tactile-btn min-h-[40px] rounded-lg px-1.5 text-[12px] font-semibold',
                    effectiveWindow === item.id
                      ? 'bg-[#111418] text-white'
                      : 'text-[#525B68] hover:text-[#111418]',
                  ].join(' ')}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Front + Back SVG Anatomy Models */}
      <div className="rounded-2xl border border-[#E2E6EC] bg-[#F6F7F9] p-3">
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col items-center">
            <span className="mb-1 text-[11px] font-semibold text-[#525B68]">
              Frontal
            </span>
            <Model
              type="anterior"
              data={modelData}
              bodyColor="#DCE1E8"
              highlightedColors={
                mapMode === 'workload' ? WORKLOAD_COLORS : RECOVERY_COLORS
              }
              onClick={handleMuscleClick}
              style={{ width: compact ? '7.2rem' : '8.75rem', maxWidth: '100%' }}
            />
          </div>

          <div className="flex flex-col items-center">
            <span className="mb-1 text-[11px] font-semibold text-[#525B68]">
              Posterior
            </span>
            <Model
              type="posterior"
              data={modelData}
              bodyColor="#DCE1E8"
              highlightedColors={
                mapMode === 'workload' ? WORKLOAD_COLORS : RECOVERY_COLORS
              }
              onClick={handleMuscleClick}
              style={{ width: compact ? '7.2rem' : '8.75rem', maxWidth: '100%' }}
            />
          </div>
        </div>

        {/* Scale Legend */}
        <div className="mt-3 flex items-center justify-between border-t border-[#E2E6EC] pt-2.5 text-[11px] text-[#525B68]">
          <span>
            {mapMode === 'workload'
              ? `${totalWorkedMuscles} grupos activos`
              : '100% recuperado'}
          </span>
          <div className="flex items-center gap-1">
            <span className="h-2.5 w-3 rounded-xs bg-[#DCE1E8]" />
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

      {/* Selected Muscle Inspector */}
      {!compact && (
        <div className="rounded-2xl border border-[#E2E6EC] bg-white p-3.5">
          {activeSelection && activeRecovery ? (
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-semibold text-[#111418]">
                  {activeSelection.label}
                </h3>
                <span className="rounded-full bg-[#F0FDF4] px-2.5 py-0.5 font-mono text-[12px] font-semibold text-[#15803D] tabular-nums">
                  {activeRecovery.recoveryPercent}% recuperado
                </span>
              </div>

              <div className="mt-2 flex flex-wrap gap-2 text-[12px]">
                <span className="rounded-lg border border-[#E2E6EC] bg-[#F6F7F9] px-2.5 py-1 font-mono font-semibold text-[#111418] tabular-nums">
                  {activeSelection.effectiveSets} series efectivas
                </span>
                {activeSelection.volume > 0 && (
                  <span className="rounded-lg border border-[#E2E6EC] bg-[#F6F7F9] px-2.5 py-1 font-mono font-semibold text-[#111418] tabular-nums">
                    {activeSelection.volume.toLocaleString('es-ES')} {unit}
                  </span>
                )}
                {activeRecovery.hoursSinceLastWorked !== null && (
                  <span className="rounded-lg border border-[#E2E6EC] bg-[#F6F7F9] px-2.5 py-1 text-[#525B68]">
                    Último estímulo: hace {activeRecovery.hoursSinceLastWorked}h
                  </span>
                )}
              </div>

              {activeSelection.exercises.length > 0 ? (
                <p className="mt-2 text-[12px] text-[#525B68]">
                  Ejercicios: {activeSelection.exercises.join(', ')}
                </p>
              ) : (
                <p className="mt-2 text-[12px] text-[#525B68]">
                  Sin series registradas en esta ventana de tiempo.
                </p>
              )}
            </div>
          ) : (
            <p className="text-center text-[13px] text-[#525B68]">
              Toca cualquier músculo en el cuerpo para ver sus series, volumen y estado de recuperación.
            </p>
          )}
        </div>
      )}

      {/* Weekly Sets per Muscle Group (Alpha Progression style) */}
      {!compact && (
        <div className="rounded-2xl border border-[#E2E6EC] bg-white p-4">
          <h3 className="text-[15px] font-semibold text-[#111418]">
            Series efectivas de esta semana
          </h3>
          <p className="mt-0.5 text-[12px] text-[#525B68]">
            Músculos primarios suman 1.0 serie y secundarios 0.5 frente a tu meta semanal.
          </p>

          <div className="mt-3 space-y-2.5">
            {weeklyTargets.map((item) => {
              const pct = Math.min(
                100,
                Math.round((item.effectiveSets / item.targetMax) * 100)
              );
              const inOptimal = item.effectiveSets >= item.targetMin;
              return (
                <div key={item.group}>
                  <div className="flex items-baseline justify-between text-[12px]">
                    <span className="font-medium text-[#111418]">
                      {item.group}
                    </span>
                    <span className="font-mono text-[#525B68] tabular-nums">
                      <strong className="text-[#111418]">
                        {item.effectiveSets}
                      </strong>{' '}
                      / {item.targetMin}–{item.targetMax} s
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#ECEFF3]">
                    <div
                      className={[
                        'h-full rounded-full transition-[width] duration-200',
                        inOptimal ? 'bg-[#16A34A]' : 'bg-[#D97706]',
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
