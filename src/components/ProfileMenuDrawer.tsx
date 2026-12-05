import {
  Activity,
  Calendar,
  Check,
  Database,
  Download,
  Minus,
  Plus,
  Scale,
  Settings,
  Smartphone,
  Target,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  BiologicalSex,
  BodyWeightEntry,
  DayProgressState,
  DayRoutine,
  FitnessGoalType,
  UserProfileSettings,
  WorkoutSessionLog,
} from '../types/routine';
import type { WeeklyCalorieSummary } from '../utils/calories';
import { formatDisplayDate, getTodayIsoDate } from '../utils/time';
import { BodyMuscleMap } from './BodyMuscleMap';
import { WorkoutCalendar } from './WorkoutCalendar';

export type ProfileTab = 'weight' | 'calendar' | 'body' | 'settings';

interface ProfileMenuDrawerProps {
  isOpen: boolean;
  initialTab?: ProfileTab;
  profile: UserProfileSettings;
  weekNumber: number;
  weeklySessionsDone: number;
  weeklyCalories: WeeklyCalorieSummary;
  bodyWeightEntries: BodyWeightEntry[];
  workoutHistory: WorkoutSessionLog[];
  manualRestDays: string[];
  currentDayRoutine: DayRoutine;
  currentDayProgress: DayProgressState;
  setsCount: number;
  storageBytesUsed: number;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  onClose: () => void;
  onUpdateProfile: (next: UserProfileSettings) => void;
  onAddBodyWeight: (entry: Omit<BodyWeightEntry, 'id'>) => void;
  onDeleteBodyWeight: (id: string) => void;
  onDeleteHistorySession: (id: string) => void;
  onToggleManualRestDay: (dateIso: string) => void;
  onChangeWeekNumber: (week: number) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => { ok: boolean; message: string };
}

const GOAL_LABELS: Record<FitnessGoalType, string> = {
  lose_fat: 'Bajar grasa',
  recomp: 'Recomposición',
  gain_muscle: 'Ganar músculo',
  maintain: 'Mantener',
};

function WeightTrendChart({
  entries,
  targetWeight,
  unit,
}: {
  entries: BodyWeightEntry[];
  targetWeight: number | null;
  unit: string;
}) {
  const recent = entries.slice(-20);
  if (recent.length < 2) {
    return null;
  }

  const values = recent.map((e) => e.weight);
  if (targetWeight !== null) {
    values.push(targetWeight);
  }
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const padding = Math.max(0.5, (maxVal - minVal) * 0.18);
  const lo = minVal - padding;
  const hi = maxVal + padding;
  const range = Math.max(0.1, hi - lo);

  const width = 320;
  const height = 110;
  const padX = 10;
  const padY = 12;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const getY = (val: number) => padY + plotH - ((val - lo) / range) * plotH;
  const points = recent.map((entry, idx) => {
    const x =
      recent.length === 1
        ? width / 2
        : padX + (idx / (recent.length - 1)) * plotW;
    const y = getY(entry.weight);
    return { x, y, entry };
  });

  const polylinePoints = points
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const targetY = targetWeight !== null ? getY(targetWeight) : null;

  return (
    <div className="rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] p-3">
      <div className="mb-1.5 flex items-center justify-between text-[12px] text-[#525B68]">
        <span>Tendencia ({recent.length} registros)</span>
        <span className="font-mono tabular-nums">
          {Math.min(...recent.map((e) => e.weight))} –{' '}
          {Math.max(...recent.map((e) => e.weight))} {unit}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-28 w-full overflow-visible"
        role="img"
        aria-label="Gráfico de tendencia de peso corporal"
      >
        {targetY !== null && (
          <line
            x1={padX}
            y1={targetY}
            x2={width - padX}
            y2={targetY}
            stroke="#16A34A"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        )}
        <polyline
          fill="none"
          stroke="#111418"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polylinePoints}
        />
        {points.map((pt) => (
          <circle
            key={pt.entry.id}
            cx={pt.x}
            cy={pt.y}
            r="3.2"
            fill="#FFFFFF"
            stroke="#111418"
            strokeWidth="2"
          />
        ))}
      </svg>
    </div>
  );
}

export function ProfileMenuDrawer({
  isOpen,
  initialTab = 'weight',
  profile,
  weekNumber,
  weeklySessionsDone,
  weeklyCalories,
  bodyWeightEntries,
  workoutHistory,
  manualRestDays,
  currentDayRoutine,
  currentDayProgress,
  setsCount,
  storageBytesUsed,
  wakeLockSupported,
  wakeLockActive,
  onClose,
  onUpdateProfile,
  onAddBodyWeight,
  onDeleteBodyWeight,
  onDeleteHistorySession,
  onToggleManualRestDay,
  onChangeWeekNumber,
  onExportBackup,
  onImportBackup,
}: ProfileMenuDrawerProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const [prevOpenTabKey, setPrevOpenTabKey] = useState<string>('');
  const [weightInput, setWeightInput] = useState('');
  const [weightDate, setWeightDate] = useState(() => getTodayIsoDate());
  const [weightNote, setWeightNote] = useState('');
  const [targetInput, setTargetInput] = useState(
    profile.targetBodyWeight !== null ? String(profile.targetBodyWeight) : ''
  );
  const [importFeedback, setImportFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openTabKey = isOpen ? `open:${initialTab}` : 'closed';
  if (openTabKey !== prevOpenTabKey) {
    setPrevOpenTabKey(openTabKey);
    if (isOpen) {
      setActiveTab(initialTab);
      setTargetInput(
        profile.targetBodyWeight !== null ? String(profile.targetBodyWeight) : ''
      );
      setImportFeedback(null);
    }
  }

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const latestWeightEntry =
    bodyWeightEntries.length > 0
      ? bodyWeightEntries[bodyWeightEntries.length - 1]
      : null;

  const weightDelta =
    latestWeightEntry && profile.targetBodyWeight !== null
      ? Math.round((profile.targetBodyWeight - latestWeightEntry.weight) * 10) / 10
      : null;

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(weightInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return;

    onAddBodyWeight({
      date: weightDate || getTodayIsoDate(),
      weight: Math.round(parsed * 10) / 10,
      note: weightNote.trim() ? weightNote.trim() : undefined,
    });
    setWeightInput('');
    setWeightNote('');
  };

  const handleSaveTarget = () => {
    if (targetInput.trim() === '') {
      onUpdateProfile({ ...profile, targetBodyWeight: null });
      return;
    }
    const num = Number(targetInput);
    if (Number.isFinite(num) && num > 0) {
      onUpdateProfile({
        ...profile,
        targetBodyWeight: Math.round(num * 10) / 10,
      });
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = onImportBackup(text);
    setImportFeedback(result);
    e.target.value = '';
  };

  const storageKb = (storageBytesUsed / 1024).toFixed(1);
  const storagePct = Math.min(
    100,
    Math.max(0.1, (storageBytesUsed / (5 * 1024 * 1024)) * 100)
  ).toFixed(1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-menu-title"
      className="fixed inset-0 z-50 flex justify-end bg-[#111418]/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-[#E2E6EC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E2E6EC] px-4 py-3.5">
          <div>
            <h2
              id="profile-menu-title"
              className="text-[18px] font-semibold text-[#111418]"
            >
              Mi progreso y ajustes
            </h2>
            <p className="text-[13px] text-[#525B68]">
              Semana {weekNumber} · {weeklySessionsDone}/{profile.weeklyWorkoutTarget} sesiones esta semana
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="tactile-btn flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-[#111418]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Secciones del menú"
          className="grid grid-cols-4 gap-1 border-b border-[#E2E6EC] bg-[#F6F7F9] p-1.5"
        >
          {(
            [
              { id: 'weight', label: 'Peso', icon: Scale },
              { id: 'calendar', label: 'Calendario', icon: Calendar },
              { id: 'body', label: 'Cuerpo', icon: Activity },
              { id: 'settings', label: 'Ajustes', icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={[
                  'tactile-btn inline-flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold sm:flex-row sm:gap-1.5 sm:text-[12px]',
                  selected
                    ? 'bg-[#111418] text-white'
                    : 'text-[#525B68] hover:text-[#111418]',
                ].join(' ')}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {activeTab === 'weight' && (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-[#E2E6EC] bg-[#F6F7F9] p-3.5">
                  <span className="text-[12px] font-medium text-[#525B68]">
                    Peso actual
                  </span>
                  <p className="mt-1 font-mono text-[22px] font-semibold text-[#111418] tabular-nums">
                    {latestWeightEntry
                      ? `${latestWeightEntry.weight} ${profile.unit}`
                      : '—'}
                  </p>
                  {latestWeightEntry && (
                    <span className="text-[12px] text-[#525B68]">
                      {formatDisplayDate(latestWeightEntry.date)}
                    </span>
                  )}
                </div>

                <div className="rounded-2xl border border-[#E2E6EC] bg-[#F6F7F9] p-3.5">
                  <span className="flex items-center gap-1 text-[12px] font-medium text-[#525B68]">
                    <Target className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                    Meta
                  </span>
                  <p className="mt-1 font-mono text-[22px] font-semibold text-[#111418] tabular-nums">
                    {profile.targetBodyWeight !== null
                      ? `${profile.targetBodyWeight} ${profile.unit}`
                      : 'Sin definir'}
                  </p>
                  {weightDelta !== null && (
                    <span className="font-mono text-[12px] font-medium text-[#15803D] tabular-nums">
                      {weightDelta === 0
                        ? 'Meta alcanzada'
                        : `${weightDelta > 0 ? '+' : ''}${weightDelta} ${profile.unit}`}
                    </span>
                  )}
                </div>
              </div>

              <form
                onSubmit={handleWeightSubmit}
                className="space-y-3 rounded-2xl border border-[#E2E6EC] bg-white p-4"
              >
                <h3 className="text-[15px] font-semibold text-[#111418]">
                  Registrar peso corporal
                </h3>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="bw-weight"
                      className="mb-1 block text-[12px] font-medium text-[#525B68]"
                    >
                      Peso ({profile.unit})
                    </label>
                    <input
                      id="bw-weight"
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      min="20"
                      required
                      value={weightInput}
                      onChange={(e) => setWeightInput(e.target.value)}
                      placeholder={
                        latestWeightEntry ? String(latestWeightEntry.weight) : '120.0'
                      }
                      className="min-h-[46px] w-full rounded-xl border border-[#CBD2DC] bg-[#F6F7F9] px-3 font-mono text-[15px] font-semibold text-[#111418] tabular-nums focus:border-[#111418] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="bw-date"
                      className="mb-1 block text-[12px] font-medium text-[#525B68]"
                    >
                      Fecha
                    </label>
                    <input
                      id="bw-date"
                      type="date"
                      value={weightDate}
                      onChange={(e) => setWeightDate(e.target.value)}
                      className="min-h-[46px] w-full rounded-xl border border-[#CBD2DC] bg-[#F6F7F9] px-2.5 text-[14px] text-[#111418] focus:border-[#111418] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="bw-note"
                    className="mb-1 block text-[12px] font-medium text-[#525B68]"
                  >
                    Nota opcional
                  </label>
                  <input
                    id="bw-note"
                    type="text"
                    value={weightNote}
                    onChange={(e) => setWeightNote(e.target.value)}
                    placeholder="Ej. En ayunas"
                    className="min-h-[44px] w-full rounded-xl border border-[#CBD2DC] bg-[#F6F7F9] px-3 text-[14px] text-[#111418] focus:border-[#111418] focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="tactile-btn min-h-[48px] w-full rounded-xl bg-[#111418] text-[14px] font-semibold text-white hover:bg-[#232830]"
                >
                  Guardar peso
                </button>
              </form>

              <WeightTrendChart
                entries={bodyWeightEntries}
                targetWeight={profile.targetBodyWeight}
                unit={profile.unit}
              />

              {/* Goal & Optional BMR Parameters */}
              <div className="space-y-3 rounded-2xl border border-[#E2E6EC] bg-white p-4">
                <h3 className="text-[15px] font-semibold text-[#111418]">
                  Tu meta personal
                </h3>

                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.keys(GOAL_LABELS) as FitnessGoalType[]).map((goal) => {
                    const active = profile.goalType === goal;
                    return (
                      <button
                        key={goal}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          onUpdateProfile({ ...profile, goalType: goal })
                        }
                        className={[
                          'tactile-btn min-h-[44px] rounded-xl border px-3 text-[13px] font-semibold',
                          active
                            ? 'border-[#111418] bg-[#111418] text-white'
                            : 'border-[#E2E6EC] bg-[#F6F7F9] text-[#525B68]',
                        ].join(' ')}
                      >
                        {GOAL_LABELS[goal]}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <label
                      htmlFor="target-weight"
                      className="mb-1 block text-[12px] font-medium text-[#525B68]"
                    >
                      Peso meta ({profile.unit})
                    </label>
                    <input
                      id="target-weight"
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      min="20"
                      value={targetInput}
                      onChange={(e) => setTargetInput(e.target.value)}
                      placeholder="75.0"
                      className="min-h-[46px] w-full rounded-xl border border-[#CBD2DC] bg-[#F6F7F9] px-3 font-mono text-[15px] font-semibold text-[#111418] tabular-nums focus:border-[#111418] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveTarget}
                    className="tactile-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] px-4 text-[13px] font-semibold text-[#111418] hover:border-[#CBD2DC]"
                  >
                    <Check className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                    Fijar meta
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[13px] font-medium text-[#525B68]">
                    Meta semanal de entrenamientos
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Reducir meta semanal"
                      onClick={() =>
                        onUpdateProfile({
                          ...profile,
                          weeklyWorkoutTarget: Math.max(
                            1,
                            profile.weeklyWorkoutTarget - 1
                          ),
                        })
                      }
                      className="tactile-btn flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-[#111418]"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="w-10 text-center font-mono text-[15px] font-semibold text-[#111418] tabular-nums">
                      {profile.weeklyWorkoutTarget}d
                    </span>
                    <button
                      type="button"
                      aria-label="Aumentar meta semanal"
                      onClick={() =>
                        onUpdateProfile({
                          ...profile,
                          weeklyWorkoutTarget: Math.min(
                            7,
                            profile.weeklyWorkoutTarget + 1
                          ),
                        })
                      }
                      className="tactile-btn flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-[#111418]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="border-t border-[#E2E6EC] pt-3">
                  <p className="text-[13px] font-semibold text-[#111418]">
                    Datos físicos para calorías en reposo (Mifflin-St Jeor)
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <div>
                      <label
                        htmlFor="bmr-age"
                        className="mb-1 block text-[11px] font-medium text-[#525B68]"
                      >
                        Edad (opcional)
                      </label>
                      <input
                        id="bmr-age"
                        type="number"
                        inputMode="numeric"
                        min="12"
                        max="100"
                        value={profile.age ?? ''}
                        placeholder="30"
                        onChange={(e) => {
                          const v = e.target.value ? Number(e.target.value) : null;
                          onUpdateProfile({ ...profile, age: v });
                        }}
                        className="min-h-[44px] w-full rounded-xl border border-[#CBD2DC] bg-[#F6F7F9] px-2.5 font-mono text-[14px] text-[#111418]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="bmr-height"
                        className="mb-1 block text-[11px] font-medium text-[#525B68]"
                      >
                        Altura (cm)
                      </label>
                      <input
                        id="bmr-height"
                        type="number"
                        inputMode="numeric"
                        min="100"
                        max="240"
                        value={profile.heightCm ?? ''}
                        placeholder="175"
                        onChange={(e) => {
                          const v = e.target.value ? Number(e.target.value) : null;
                          onUpdateProfile({ ...profile, heightCm: v });
                        }}
                        className="min-h-[44px] w-full rounded-xl border border-[#CBD2DC] bg-[#F6F7F9] px-2.5 font-mono text-[14px] text-[#111418]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="bmr-sex"
                        className="mb-1 block text-[11px] font-medium text-[#525B68]"
                      >
                        Sexo
                      </label>
                      <select
                        id="bmr-sex"
                        value={profile.biologicalSex ?? ''}
                        onChange={(e) =>
                          onUpdateProfile({
                            ...profile,
                            biologicalSex:
                              (e.target.value as BiologicalSex) || null,
                          })
                        }
                        className="min-h-[44px] w-full rounded-xl border border-[#CBD2DC] bg-[#F6F7F9] px-2 text-[13px] text-[#111418]"
                      >
                        <option value="">—</option>
                        <option value="male">Hombre</option>
                        <option value="female">Mujer</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {bodyWeightEntries.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-[14px] font-semibold text-[#111418]">
                    Registros recientes
                  </h3>
                  <ul className="space-y-2">
                    {[...bodyWeightEntries]
                      .reverse()
                      .slice(0, 10)
                      .map((entry) => (
                        <li
                          key={entry.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <span className="font-mono text-[15px] font-semibold text-[#111418] tabular-nums">
                              {entry.weight} {profile.unit}
                            </span>
                            <span className="ml-2 text-[13px] text-[#525B68]">
                              {formatDisplayDate(entry.date)}
                            </span>
                            {entry.note && (
                              <p className="truncate text-[12px] text-[#525B68]">
                                {entry.note}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteBodyWeight(entry.id)}
                            aria-label={`Eliminar registro del ${entry.date}`}
                            className="tactile-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#525B68] hover:bg-white hover:text-[#DC2626]"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </>
          )}

          {activeTab === 'calendar' && (
            <WorkoutCalendar
              history={workoutHistory}
              manualRestDays={manualRestDays}
              weeklySessionsDone={weeklySessionsDone}
              weeklyTarget={profile.weeklyWorkoutTarget}
              weeklyCalories={weeklyCalories}
              unit={profile.unit}
              onToggleManualRestDay={onToggleManualRestDay}
              onDeleteSession={onDeleteHistorySession}
            />
          )}

          {activeTab === 'body' && (
            <BodyMuscleMap
              history={workoutHistory}
              currentDayRoutine={currentDayRoutine}
              currentDayProgress={currentDayProgress}
              setsCount={setsCount}
              unit={profile.unit}
            />
          )}

          {activeTab === 'settings' && (
            <>
              {/* Unit Preference */}
              <div className="rounded-2xl border border-[#E2E6EC] bg-white p-4">
                <h3 className="text-[15px] font-semibold text-[#111418]">
                  Unidad de peso
                </h3>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  {(['kg', 'lb'] as const).map((unitOpt) => (
                    <button
                      key={unitOpt}
                      type="button"
                      aria-pressed={profile.unit === unitOpt}
                      onClick={() =>
                        onUpdateProfile({ ...profile, unit: unitOpt })
                      }
                      className={[
                        'tactile-btn min-h-[46px] rounded-xl border text-[14px] font-semibold',
                        profile.unit === unitOpt
                          ? 'border-[#111418] bg-[#111418] text-white'
                          : 'border-[#E2E6EC] bg-[#F6F7F9] text-[#525B68]',
                      ].join(' ')}
                    >
                      {unitOpt === 'kg' ? 'Kilogramos (kg)' : 'Libras (lb)'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Screen Wake Lock */}
              <div className="rounded-2xl border border-[#E2E6EC] bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="flex items-center gap-1.5 text-[15px] font-semibold text-[#111418]">
                      <Smartphone className="h-4 w-4 text-[#525B68]" aria-hidden="true" />
                      Pantalla siempre activa
                    </h3>
                    <p className="mt-0.5 text-[13px] text-[#525B68]">
                      {wakeLockSupported
                        ? wakeLockActive
                          ? 'Activa ahora mientras entrenas.'
                          : 'Evita que el celular se bloquee entre series.'
                        : 'Tu navegador no soporta bloqueo de reposo web.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={profile.keepScreenAwake}
                    disabled={!wakeLockSupported}
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        keepScreenAwake: !profile.keepScreenAwake,
                      })
                    }
                    className={[
                      'tactile-btn min-h-[44px] min-w-[72px] rounded-xl border px-3 text-[13px] font-semibold',
                      profile.keepScreenAwake
                        ? 'border-[#16A34A] bg-[#16A34A] text-white'
                        : 'border-[#CBD2DC] bg-[#F6F7F9] text-[#525B68]',
                    ].join(' ')}
                  >
                    {profile.keepScreenAwake ? 'Activo' : 'Off'}
                  </button>
                </div>
              </div>

              {/* Manual Week Calibration */}
              <div className="rounded-2xl border border-[#E2E6EC] bg-white p-4">
                <h3 className="text-[15px] font-semibold text-[#111418]">
                  Calibración de semana
                </h3>
                <p className="mt-0.5 text-[13px] text-[#525B68]">
                  Semanas 1–2 usan 2 series (Readaptación); desde Semana 3 usan 3 series.
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[14px] font-medium text-[#111418]">
                    Semana actual
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Semana anterior"
                      onClick={() =>
                        onChangeWeekNumber(Math.max(1, weekNumber - 1))
                      }
                      className="tactile-btn flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-[#111418]"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="w-16 text-center font-mono text-[15px] font-semibold text-[#111418] tabular-nums">
                      Sem {weekNumber}
                    </span>
                    <button
                      type="button"
                      aria-label="Semana siguiente"
                      onClick={() =>
                        onChangeWeekNumber(Math.min(52, weekNumber + 1))
                      }
                      className="tactile-btn flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-[#111418]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Storage & Backup */}
              <div className="space-y-2.5 rounded-2xl border border-[#E2E6EC] bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-[15px] font-semibold text-[#111418]">
                    <Database className="h-4 w-4 text-[#525B68]" aria-hidden="true" />
                    Almacenamiento y respaldo
                  </h3>
                  <span className="font-mono text-[12px] text-[#525B68] tabular-nums">
                    {storageKb} KB / 5,120 KB ({storagePct}%)
                  </span>
                </div>
                <p className="text-[13px] text-[#525B68]">
                  1 año de sesiones ocupa ~450 KB. Exporta un `.json` periódicamente para no perder tu historial si limpias el navegador.
                </p>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className="tactile-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] px-3 text-[13px] font-semibold text-[#111418] hover:border-[#CBD2DC]"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Exportar
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="tactile-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#111418] px-3 text-[13px] font-semibold text-white hover:bg-[#232830]"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    Importar
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => void handleFileImport(e)}
                  className="hidden"
                />

                {importFeedback && (
                  <p
                    role="status"
                    className={[
                      'rounded-xl px-3 py-2 text-[13px] font-medium',
                      importFeedback.ok
                        ? 'bg-[#F0FDF4] text-[#15803D]'
                        : 'bg-[#FEF2F2] text-[#B91C1C]',
                    ].join(' ')}
                  >
                    {importFeedback.message}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
