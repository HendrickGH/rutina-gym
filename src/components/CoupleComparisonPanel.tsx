import {
  Award,
  ChevronLeft,
  ChevronRight,
  Flame,
  HeartHandshake,
  RefreshCw,
  Send,
  Settings,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import Model, {
  type IExerciseData,
  type IMuscleStats,
  type Muscle,
} from 'react-body-highlighter';
import { getWeeklyRoutineForProfile } from '../data/routine';
import type {
  BodyWeightEntry,
  DayKey,
  DayProgressState,
  DayRoutine,
  MuscleSlug,
  PartnerCheerNote,
  ProfileId,
  UserProfileSettings,
  WorkoutSessionLog,
} from '../types/routine';
import {
  MUSCLE_META,
  computeCoupleDuoStreak,
  computeMuscleWorkloadForRange,
  computeWeeklyComparisonMetrics,
  computeWeeklyMuscleTargets,
  getWeekBounds,
} from '../utils/analytics';
import {
  DEFAULT_WEIGHT_KG,
  computeWeeklyCalorieSummaryForRange,
  toKg,
} from '../utils/calories';
import { getTodayIsoDate } from '../utils/time';

export interface ComparisonUserDataset {
  profileId: ProfileId;
  label: string;
  profile: UserProfileSettings;
  history: WorkoutSessionLog[];
  bodyWeightEntries: BodyWeightEntry[];
  manualRestDays: string[];
  currentDayRoutine?: DayRoutine;
  currentDayProgress?: DayProgressState;
  setsCount?: number;
  hasAnySyncedData: boolean;
}

interface CoupleComparisonPanelProps {
  activeProfileId: ProfileId;
  todayKey: DayKey;
  gistIdConfigured: boolean;
  isOnline: boolean;
  isRefreshingPartner: boolean;
  partnerSyncError: string | null;
  hendrick: ComparisonUserDataset;
  ariana: ComparisonUserDataset;
  incomingCheer: PartnerCheerNote | null;
  outgoingCheer: PartnerCheerNote | null;
  onSendCheer: (emoji: string, message: string) => void;
  onDismissIncomingCheer: (id: string) => void;
  onRefreshFromGist: () => void;
  onGoToSettings: () => void;
}

const CHEER_PRESETS: Array<{ emoji: string; message: string }> = [
  { emoji: '🔥', message: '¡Buen entreno!' },
  { emoji: '💪', message: '¡A darle con todo!' },
  { emoji: '🏆', message: '¡Brutal récord!' },
  { emoji: '👏', message: '¡Meta cumplida!' },
];

const HENDRICK_COLORS = ['#FDE68A', '#FBBF24', '#F59E0B', '#D97706', '#B45309'];
const ARIANA_COLORS = ['#E0F2FE', '#7DD3FC', '#38BDF8', '#0284C7', '#0369A1'];

function WeeklyGoalRing({
  progressPct,
  color,
  trackColor,
  centerText,
  subText,
}: {
  progressPct: number;
  color: string;
  trackColor: string;
  centerText: string;
  subText: string;
}) {
  const size = 76;
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, progressPct));
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-300 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-[15px] font-semibold leading-none text-[var(--ink-primary)] tabular-nums">
          {centerText}
        </span>
        <span className="mt-0.5 text-[10px] font-medium text-[var(--ink-secondary)]">
          {subText}
        </span>
      </div>
    </div>
  );
}

function HeadToHeadMetricBar({
  label,
  leftValue,
  rightValue,
  leftDisplay,
  rightDisplay,
}: {
  label: string;
  leftValue: number;
  rightValue: number;
  leftDisplay: string;
  rightDisplay: string;
}) {
  const sum = leftValue + rightValue;
  const leftPct = sum > 0 ? Math.round((leftValue / sum) * 100) : 50;
  const rightPct = sum > 0 ? 100 - leftPct : 50;

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-[12px]">
        <span className="font-mono font-semibold text-[#C25E00] tabular-nums">
          {leftDisplay}
        </span>
        <span className="font-medium text-[var(--ink-secondary)]">{label}</span>
        <span className="font-mono font-semibold text-[#0369A1] tabular-nums">
          {rightDisplay}
        </span>
      </div>
      <div className="flex h-[3px] w-full overflow-hidden rounded-full bg-[var(--divider-hairline)]">
        <div
          className="h-full bg-[#C25E00] transition-[width] duration-300"
          style={{ width: `${sum > 0 ? leftPct : 0}%` }}
        />
        <div
          className="h-full bg-[#0369A1] transition-[width] duration-300"
          style={{ width: `${sum > 0 ? rightPct : 0}%` }}
        />
      </div>
    </div>
  );
}

function getLatestWeightKg(dataset: ComparisonUserDataset): number | null {
  if (dataset.bodyWeightEntries.length === 0) return null;
  const latest = dataset.bodyWeightEntries[dataset.bodyWeightEntries.length - 1];
  return toKg(latest.weight, dataset.profile.unit);
}

export function CoupleComparisonPanel({
  activeProfileId,
  todayKey,
  gistIdConfigured,
  isOnline,
  isRefreshingPartner,
  partnerSyncError,
  hendrick,
  ariana,
  incomingCheer,
  outgoingCheer,
  onSendCheer,
  onDismissIncomingCheer,
  onRefreshFromGist,
  onGoToSettings,
}: CoupleComparisonPanelProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [bodySide, setBodySide] = useState<'anterior' | 'posterior'>('anterior');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleSlug | null>(null);
  const [customCheer, setCustomCheer] = useState('');

  const bounds = useMemo(() => getWeekBounds(weekOffset), [weekOffset]);
  const todayIso = getTodayIsoDate();

  const hendrickRoutine = useMemo(
    () => getWeeklyRoutineForProfile('perfil-1'),
    []
  );
  const arianaRoutine = useMemo(
    () => getWeeklyRoutineForProfile('perfil-2'),
    []
  );

  const duoStreakWeeks = useMemo(
    () =>
      computeCoupleDuoStreak({
        hendrickHistory: hendrick.history,
        hendrickTarget: hendrick.profile.weeklyWorkoutTarget,
        arianaHistory: ariana.history,
        arianaTarget: ariana.profile.weeklyWorkoutTarget,
      }),
    [
      hendrick.history,
      hendrick.profile.weeklyWorkoutTarget,
      ariana.history,
      ariana.profile.weeklyWorkoutTarget,
    ]
  );

  const hendrickTodayPlan = useMemo(
    () => hendrickRoutine.find((d) => d.key === todayKey) ?? hendrickRoutine[0],
    [hendrickRoutine, todayKey]
  );
  const arianaTodayPlan = useMemo(
    () => arianaRoutine.find((d) => d.key === todayKey) ?? arianaRoutine[0],
    [arianaRoutine, todayKey]
  );
  const hendrickTrainedToday = useMemo(
    () => hendrick.history.some((s) => s.date === todayIso),
    [hendrick.history, todayIso]
  );
  const arianaTrainedToday = useMemo(
    () => ariana.history.some((s) => s.date === todayIso),
    [ariana.history, todayIso]
  );

  const hendrickMetrics = useMemo(
    () =>
      computeWeeklyComparisonMetrics({
        history: hendrick.history,
        manualRestDays: hendrick.manualRestDays,
        weeklyRoutine: hendrickRoutine,
        weekStartIso: bounds.weekStartIso,
        weekEndIso: bounds.weekEndIso,
        weeklyTarget: hendrick.profile.weeklyWorkoutTarget,
      }),
    [hendrick, hendrickRoutine, bounds]
  );

  const arianaMetrics = useMemo(
    () =>
      computeWeeklyComparisonMetrics({
        history: ariana.history,
        manualRestDays: ariana.manualRestDays,
        weeklyRoutine: arianaRoutine,
        weekStartIso: bounds.weekStartIso,
        weekEndIso: bounds.weekEndIso,
        weeklyTarget: ariana.profile.weeklyWorkoutTarget,
      }),
    [ariana, arianaRoutine, bounds]
  );

  const hendrickCalories = useMemo(
    () =>
      computeWeeklyCalorieSummaryForRange({
        history: hendrick.history,
        latestWeightKg: getLatestWeightKg(hendrick),
        profile: hendrick.profile,
        weekStartIso: bounds.weekStartIso,
        weekEndIso: bounds.weekEndIso,
      }),
    [hendrick, bounds]
  );

  const arianaCalories = useMemo(
    () =>
      computeWeeklyCalorieSummaryForRange({
        history: ariana.history,
        latestWeightKg: getLatestWeightKg(ariana),
        profile: ariana.profile,
        weekStartIso: bounds.weekStartIso,
        weekEndIso: bounds.weekEndIso,
      }),
    [ariana, bounds]
  );

  const hendrickMuscles = useMemo(
    () =>
      computeMuscleWorkloadForRange({
        weekStartIso: bounds.weekStartIso,
        weekEndIso: bounds.weekEndIso,
        history: hendrick.history,
        currentDayRoutine: hendrick.currentDayRoutine,
        currentDayProgress: hendrick.currentDayProgress,
        setsCount: hendrick.setsCount,
        includeLiveToday: bounds.isCurrentWeek,
      }),
    [hendrick, bounds]
  );

  const arianaMuscles = useMemo(
    () =>
      computeMuscleWorkloadForRange({
        weekStartIso: bounds.weekStartIso,
        weekEndIso: bounds.weekEndIso,
        history: ariana.history,
        currentDayRoutine: ariana.currentDayRoutine,
        currentDayProgress: ariana.currentDayProgress,
        setsCount: ariana.setsCount,
        includeLiveToday: bounds.isCurrentWeek,
      }),
    [ariana, bounds]
  );

  const hendrickTargets = useMemo(
    () => computeWeeklyMuscleTargets(hendrickMuscles),
    [hendrickMuscles]
  );
  const arianaTargets = useMemo(
    () => computeWeeklyMuscleTargets(arianaMuscles),
    [arianaMuscles]
  );

  const buildModelData = (
    stats: ReturnType<typeof computeMuscleWorkloadForRange>
  ): IExerciseData[] => {
    const out: IExerciseData[] = [];
    for (const stat of Object.values(stats)) {
      if (stat.intensityLevel > 0) {
        out.push({
          name: stat.label,
          muscles: [stat.slug as Muscle],
          frequency: stat.intensityLevel,
        });
      }
    }
    return out;
  };

  const hendrickModelData = useMemo(
    () => buildModelData(hendrickMuscles),
    [hendrickMuscles]
  );
  const arianaModelData = useMemo(
    () => buildModelData(arianaMuscles),
    [arianaMuscles]
  );

  const handleMuscleClick = ({ muscle }: IMuscleStats) => {
    if (muscle in MUSCLE_META) {
      setSelectedMuscle(muscle as MuscleSlug);
    }
  };

  const partnerName = activeProfileId === 'perfil-1' ? 'Ariana' : 'Hendrick';
  const partnerDataset = activeProfileId === 'perfil-1' ? ariana : hendrick;

  const hWeightKg = getLatestWeightKg(hendrick) ?? DEFAULT_WEIGHT_KG;
  const aWeightKg = getLatestWeightKg(ariana) ?? 65;
  const hVolumeKg = toKg(hendrickMetrics.totalVolume, hendrick.profile.unit);
  const aVolumeKg = toKg(arianaMetrics.totalVolume, ariana.profile.unit);
  const hRelativeRatio = Math.round((hVolumeKg / Math.max(1, hWeightKg)) * 10) / 10;
  const aRelativeRatio = Math.round((aVolumeKg / Math.max(1, aWeightKg)) * 10) / 10;

  const maxMuscleSets = useMemo(() => {
    let maxVal = 6;
    for (let i = 0; i < hendrickTargets.length; i += 1) {
      maxVal = Math.max(
        maxVal,
        hendrickTargets[i].effectiveSets,
        arianaTargets[i]?.effectiveSets ?? 0
      );
    }
    return maxVal;
  }, [hendrickTargets, arianaTargets]);

  return (
    <div className="space-y-5">
      {/* Week Switcher & Gist Refresh directly on paper */}
      <div className="flex items-center justify-between gap-2 pb-1">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            aria-label="Semana anterior"
            onClick={() => setWeekOffset((w) => w - 1)}
            className="tactile-btn btn-ghost h-11 w-11 shrink-0 text-[var(--ink-primary)]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-[13px] font-semibold text-[var(--ink-primary)]">
              {bounds.shortTitle}
            </p>
            <p className="truncate font-mono text-[11px] text-[var(--ink-secondary)]">
              {bounds.label}
            </p>
          </div>

          <button
            type="button"
            aria-label="Semana siguiente"
            disabled={weekOffset >= 0}
            onClick={() => setWeekOffset((w) => Math.min(0, w + 1))}
            className="tactile-btn btn-ghost h-11 w-11 shrink-0 text-[var(--ink-primary)] disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {gistIdConfigured && (
          <button
            type="button"
            aria-label="Actualizar datos desde Gist"
            disabled={isRefreshingPartner || !isOnline}
            onClick={onRefreshFromGist}
            className="tactile-btn btn-ghost h-11 w-11 shrink-0 text-[var(--ink-primary)] disabled:opacity-40"
          >
            <RefreshCw
              className={[
                'h-4 w-4',
                isRefreshingPartner ? 'animate-spin text-[#0369A1]' : '',
              ].join(' ')}
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      {!gistIdConfigured && !partnerDataset.hasAnySyncedData && (
        <div className="flex flex-col gap-3 border-l-2 border-[#0369A1] pl-3.5 py-0.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#0369A1]" aria-hidden="true" />
            <p className="text-[12px] leading-relaxed text-[var(--ink-secondary)]">
              Configura el ID de tu Gist en <strong className="text-[var(--ink-primary)]">Ajustes</strong> para traer los entrenamientos de <strong className="text-[var(--ink-primary)]">{partnerName}</strong> y compararlos cada semana.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToSettings}
            className="tactile-btn inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#111315] px-3.5 text-[12px] font-semibold text-white"
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
            Ir a Ajustes
          </button>
        </div>
      )}

      {partnerSyncError && (
        <p className="border-l-2 border-[#B91C1C] pl-3 text-[12px] font-medium text-[#B91C1C]">
          {partnerSyncError}
        </p>
      )}

      {/* Incoming Partner Cheer Banner */}
      {incomingCheer && (
        <div className="flex items-start justify-between gap-2.5 border-l-2 border-[#C25E00] pl-3.5 py-0.5">
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="text-[20px] leading-none" aria-hidden="true">
              {incomingCheer.emoji}
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-[#C25E00]">
                Mensaje de {partnerName}
              </p>
              <p className="text-[14px] font-medium text-[var(--ink-primary)]">
                {incomingCheer.message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onDismissIncomingCheer(incomingCheer.id)}
            aria-label="Cerrar mensaje de pareja"
            className="tactile-btn btn-ghost h-11 w-11 shrink-0 text-[#C25E00]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Duo Streak & Today's Shared Plan */}
      <section
        aria-label="Estado diario en pareja"
        className="space-y-3.5 border-t border-[var(--divider-hairline)] pt-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--ink-primary)]">
            <HeartHandshake className="h-4 w-4 text-[#C25E00]" aria-hidden="true" />
            Hoy en pareja
          </h3>
          <span className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-[#15803D] tabular-nums">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Racha juntos: {duoStreakWeeks} sem
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="border-l-2 border-[#C25E00] pl-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-[#C25E00]">
                Hendrick
              </span>
              <span
                className={[
                  'text-[11px] font-semibold',
                  hendrickTrainedToday ? 'text-[#15803D]' : 'text-[var(--ink-secondary)]',
                ].join(' ')}
              >
                {hendrickTrainedToday ? 'Entrenó hoy' : 'Pendiente'}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[13px] font-medium text-[var(--ink-primary)]">
              {hendrickTodayPlan.title}
            </p>
          </div>

          <div className="border-l-2 border-[#0369A1] pl-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-[#0369A1]">
                Ariana
              </span>
              <span
                className={[
                  'text-[11px] font-semibold',
                  arianaTrainedToday ? 'text-[#15803D]' : 'text-[var(--ink-secondary)]',
                ].join(' ')}
              >
                {arianaTrainedToday ? 'Entrenó hoy' : 'Pendiente'}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[13px] font-medium text-[var(--ink-primary)]">
              {arianaTodayPlan.title}
            </p>
          </div>
        </div>

        {/* One-tap cheer */}
        <div className="border-t border-[var(--divider-hairline)] pt-3.5">
          <p className="mb-2 text-[12px] font-medium text-[var(--ink-secondary)]">
            Enviar ánimo a {partnerName}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {CHEER_PRESETS.map((preset) => (
              <button
                key={preset.message}
                type="button"
                onClick={() => onSendCheer(preset.emoji, preset.message)}
                className="tactile-btn flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--divider-hairline)] px-2.5 text-left text-[12px] font-medium text-[var(--ink-primary)] hover:border-[#111315]"
              >
                <span aria-hidden="true">{preset.emoji}</span>
                <span className="truncate">{preset.message}</span>
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const msg = customCheer.trim();
              if (!msg) return;
              onSendCheer('💬', msg);
              setCustomCheer('');
            }}
            className="mt-2.5 flex items-end gap-2"
          >
            <input
              type="text"
              maxLength={80}
              value={customCheer}
              onChange={(e) => setCustomCheer(e.target.value)}
              placeholder={`Nota breve para ${partnerName}...`}
              aria-label={`Mensaje personalizado para ${partnerName}`}
              className="field-line !min-h-[44px] min-w-0 flex-1 px-1"
            />
            <button
              type="submit"
              disabled={!customCheer.trim()}
              aria-label={`Enviar mensaje a ${partnerName}`}
              className="tactile-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#111315] text-white disabled:opacity-35"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
          {outgoingCheer && outgoingCheer.dateIso === todayIso && (
            <p className="mt-1.5 text-[12px] text-[#15803D]">
              Último ánimo enviado hoy: {outgoingCheer.emoji} {outgoingCheer.message}
            </p>
          )}
        </div>
      </section>

      {/* Section 1: Dual Rings + Head-to-Head Weekly Stats */}
      <section
        aria-label="Comparativa semanal"
        className="space-y-4 border-t border-[var(--divider-hairline)] pt-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--ink-primary)]">
            <Trophy className="h-4 w-4 text-[#C25E00]" aria-hidden="true" />
            Resumen semanal
          </h3>
          <div className="flex items-center gap-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1 text-[#C25E00]">
              <span className="h-2 w-2 rounded-full bg-[#C25E00]" />
              Hendrick
            </span>
            <span className="inline-flex items-center gap-1 text-[#0369A1]">
              <span className="h-2 w-2 rounded-full bg-[#0369A1]" />
              Ariana
            </span>
          </div>
        </div>

        {/* Dual Progress Rings directly on paper */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col items-center text-center">
            <WeeklyGoalRing
              progressPct={hendrickMetrics.targetProgressPct}
              color="#C25E00"
              trackColor="#E2E2DC"
              centerText={`${hendrickMetrics.sessionsCount}/${hendrickMetrics.weeklyTarget}`}
              subText="sesiones"
            />
            <p className="mt-2 text-[13px] font-semibold text-[var(--ink-primary)]">
              Hendrick
            </p>
            <p className="font-mono text-[11px] text-[var(--ink-secondary)] tabular-nums">
              Racha {hendrickMetrics.currentStreakDays}d · {hendrickMetrics.strengthDays}F / {hendrickMetrics.cardioDays}C
            </p>
          </div>

          <div className="flex flex-col items-center border-l border-[var(--divider-hairline)] pl-4 text-center">
            <WeeklyGoalRing
              progressPct={arianaMetrics.targetProgressPct}
              color="#0369A1"
              trackColor="#E2E2DC"
              centerText={`${arianaMetrics.sessionsCount}/${arianaMetrics.weeklyTarget}`}
              subText="sesiones"
            />
            <p className="mt-2 text-[13px] font-semibold text-[var(--ink-primary)]">
              Ariana
            </p>
            <p className="font-mono text-[11px] text-[var(--ink-secondary)] tabular-nums">
              Racha {arianaMetrics.currentStreakDays}d · {arianaMetrics.strengthDays}F / {arianaMetrics.cardioDays}C
            </p>
          </div>
        </div>

        {/* Head-to-Head Proportional Bars */}
        <div className="space-y-3 border-t border-[var(--divider-hairline)] pt-4">
          <HeadToHeadMetricBar
            label="% de meta semanal"
            leftValue={hendrickMetrics.targetProgressPct}
            rightValue={arianaMetrics.targetProgressPct}
            leftDisplay={`${hendrickMetrics.targetProgressPct}%`}
            rightDisplay={`${arianaMetrics.targetProgressPct}%`}
          />
          <HeadToHeadMetricBar
            label="Volumen relativo al peso corporal"
            leftValue={hRelativeRatio}
            rightValue={aRelativeRatio}
            leftDisplay={`${hRelativeRatio}×`}
            rightDisplay={`${aRelativeRatio}×`}
          />
          <HeadToHeadMetricBar
            label="Tiempo activo"
            leftValue={hendrickMetrics.activeMinutes}
            rightValue={arianaMetrics.activeMinutes}
            leftDisplay={`${hendrickMetrics.activeMinutes} min`}
            rightDisplay={`${arianaMetrics.activeMinutes} min`}
          />
          <HeadToHeadMetricBar
            label="Volumen total"
            leftValue={hVolumeKg}
            rightValue={aVolumeKg}
            leftDisplay={`${hendrickMetrics.totalVolume.toLocaleString('es-ES')} ${hendrick.profile.unit}`}
            rightDisplay={`${arianaMetrics.totalVolume.toLocaleString('es-ES')} ${ariana.profile.unit}`}
          />

          <div className="grid grid-cols-2 gap-3 border-t border-[var(--divider-hairline)] pt-3 text-[12px]">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 text-[var(--ink-secondary)]">
                <Award className="h-3.5 w-3.5 text-[#C25E00]" aria-hidden="true" />
                PRs sem.
              </span>
              <span className="font-mono font-semibold tabular-nums">
                <span className="text-[#C25E00]">{hendrickMetrics.prCount}</span>
                <span className="mx-1 text-[#9498A0]">·</span>
                <span className="text-[#0369A1]">{arianaMetrics.prCount}</span>
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 border-l border-[var(--divider-hairline)] pl-3">
              <span className="text-[var(--ink-secondary)]">Sesiones</span>
              <span className="font-mono font-semibold tabular-nums">
                <span className="text-[#C25E00]">{hendrickMetrics.sessionsCount}</span>
                <span className="mx-1 text-[#9498A0]">·</span>
                <span className="text-[#0369A1]">{arianaMetrics.sessionsCount}</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Active vs. Resting Calories Comparison directly on paper */}
      <section
        aria-label="Calorías quemadas semanales"
        className="space-y-3 border-t border-[var(--divider-hairline)] pt-5"
      >
        <h3 className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--ink-primary)]">
          <Flame className="h-4 w-4 text-[#C25E00]" aria-hidden="true" />
          Calorías semanales activo frente a reposo
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            {
              name: 'Hendrick',
              summary: hendrickCalories,
              activeColor: 'bg-[#C25E00]',
              restColor: 'bg-[#F3D1B0]',
              badgeClass: 'text-[#C25E00]',
              borderClass: 'border-l-2 border-[#C25E00] pl-3',
            },
            {
              name: 'Ariana',
              summary: arianaCalories,
              activeColor: 'bg-[#0369A1]',
              restColor: 'bg-[#BAE6FD]',
              badgeClass: 'text-[#0369A1]',
              borderClass: 'border-l-2 border-[#0369A1] pl-3',
            },
          ].map((item) => {
            const total = Math.max(1, item.summary.totalEstimatedBurn);
            const activePct = Math.round(
              (item.summary.activeCalories / total) * 100
            );
            const restPct = 100 - activePct;

            return (
              <div key={item.name} className={item.borderClass}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className={`text-[12px] font-semibold uppercase tracking-wider ${item.badgeClass}`}>
                    {item.name}
                  </span>
                  <span className="font-display text-[26px] font-bold leading-none text-[var(--ink-primary)] tabular-nums">
                    {item.summary.totalEstimatedBurn.toLocaleString('es-ES')}{' '}
                    <span className="font-mono text-[11px] font-normal text-[var(--ink-secondary)]">
                      kcal
                    </span>
                  </span>
                </div>

                {/* Stacked Bar: Active + Resting */}
                <div className="mt-2 flex h-[4px] w-full overflow-hidden rounded-full bg-[var(--divider-hairline)]">
                  <div
                    className={`h-full ${item.activeColor}`}
                    style={{ width: `${activePct}%` }}
                  />
                  <div
                    className={`h-full ${item.restColor}`}
                    style={{ width: `${restPct}%` }}
                  />
                </div>

                <p className="mt-2 font-mono text-[11px] text-[var(--ink-secondary)] tabular-nums">
                  Activas:{' '}
                  <strong className="text-[var(--ink-primary)]">
                    {item.summary.activeCalories.toLocaleString('es-ES')}
                  </strong>
                  {' · '}Reposo:{' '}
                  <strong className="text-[var(--ink-primary)]">
                    {item.summary.restingCaloriesWeek.toLocaleString('es-ES')}
                  </strong>
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Dual Trained Body Panel */}
      <section
        aria-label="Cuerpo entrenado comparado"
        className="space-y-4 border-t border-[var(--divider-hairline)] pt-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">
              Cuerpo entrenado esta semana
            </h3>
            <p className="text-[12px] text-[var(--ink-secondary)]">
              Toca un músculo para comparar series efectivas
            </p>
          </div>

          <div
            role="group"
            aria-label="Vista anatómica"
            className="grid grid-cols-2 gap-2 border-b border-[var(--divider-hairline)]"
          >
            {(
              [
                { id: 'anterior', label: 'Frontal' },
                { id: 'posterior', label: 'Posterior' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={bodySide === opt.id}
                onClick={() => setBodySide(opt.id)}
                className={[
                  'tactile-btn min-h-[44px] border-b-2 px-2.5 text-[12px] font-semibold transition-colors',
                  bodySide === opt.id
                    ? 'border-[#111315] text-[var(--ink-primary)]'
                    : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
                ].join(' ')}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dual SVG Body Highlighters directly on mineral paper */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col items-center">
            <span className="mb-1 inline-flex items-center gap-1 text-[12px] font-semibold text-[#C25E00]">
              <span className="h-2 w-2 rounded-full bg-[#C25E00]" />
              Hendrick
            </span>
            <Model
              type={bodySide}
              data={hendrickModelData}
              bodyColor="#DAD9D3"
              highlightedColors={HENDRICK_COLORS}
              onClick={handleMuscleClick}
              style={{ width: '7.5rem', maxWidth: '100%' }}
            />
          </div>

          <div className="flex flex-col items-center">
            <span className="mb-1 inline-flex items-center gap-1 text-[12px] font-semibold text-[#0369A1]">
              <span className="h-2 w-2 rounded-full bg-[#0369A1]" />
              Ariana
            </span>
            <Model
              type={bodySide}
              data={arianaModelData}
              bodyColor="#DAD9D3"
              highlightedColors={ARIANA_COLORS}
              onClick={handleMuscleClick}
              style={{ width: '7.5rem', maxWidth: '100%' }}
            />
          </div>
        </div>

        {/* Interactive Muscle Inspector */}
        {selectedMuscle && (
          <div className="border-t border-[var(--divider-hairline)] pt-3">
            <p className="text-[13px] font-semibold text-[var(--ink-primary)]">
              {MUSCLE_META[selectedMuscle].label}
            </p>
            <p className="mt-1 font-mono text-[12px] tabular-nums">
              <span className="font-semibold text-[#C25E00]">
                Hendrick: {hendrickMuscles[selectedMuscle]?.effectiveSets ?? 0}s
              </span>
              <span className="mx-2 text-[#9498A0]">·</span>
              <span className="font-semibold text-[#0369A1]">
                Ariana: {arianaMuscles[selectedMuscle]?.effectiveSets ?? 0}s
              </span>
            </p>
          </div>
        )}

        {/* Paired Muscle Group Set Bars */}
        <div className="space-y-2.5 border-t border-[var(--divider-hairline)] pt-4">
          {hendrickTargets.map((hItem, idx) => {
            const aItem = arianaTargets[idx];
            const hSets = hItem.effectiveSets;
            const aSets = aItem?.effectiveSets ?? 0;
            const hPct = Math.min(100, Math.round((hSets / maxMuscleSets) * 100));
            const aPct = Math.min(100, Math.round((aSets / maxMuscleSets) * 100));

            return (
              <div key={hItem.group} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-[12px]">
                  <span className="font-medium text-[var(--ink-primary)]">
                    {hItem.group}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums">
                    <span className="font-semibold text-[#C25E00]">{hSets}s</span>
                    <span className="mx-1 text-[#9498A0]">·</span>
                    <span className="font-semibold text-[#0369A1]">{aSets}s</span>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-[3px] overflow-hidden rounded-full bg-[var(--divider-hairline)]">
                    <div
                      className="h-full rounded-full bg-[#C25E00] transition-[width] duration-200"
                      style={{ width: `${hPct}%` }}
                    />
                  </div>
                  <div className="h-[3px] overflow-hidden rounded-full bg-[var(--divider-hairline)]">
                    <div
                      className="h-full rounded-full bg-[#0369A1] transition-[width] duration-200"
                      style={{ width: `${aPct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
