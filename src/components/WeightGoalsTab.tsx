import {
  Check,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  Ruler,
  Target,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  BiologicalSex,
  BodyMeasurementEntry,
  BodyWeightEntry,
  FitnessGoalType,
  UserProfileSettings,
} from '../types/routine';
import { formatDisplayDate, getTodayIsoDate } from '../utils/time';

interface WeightGoalsTabProps {
  profile: UserProfileSettings;
  bodyWeightEntries: BodyWeightEntry[];
  bodyMeasurements: BodyMeasurementEntry[];
  onUpdateProfile: (next: UserProfileSettings) => void;
  onAddBodyWeight: (entry: Omit<BodyWeightEntry, 'id'>) => void;
  onDeleteBodyWeight: (id: string) => void;
  onAddBodyMeasurement: (entry: Omit<BodyMeasurementEntry, 'id'>) => void;
  onDeleteBodyMeasurement: (id: string) => void;
}

const GOAL_LABELS: Record<FitnessGoalType, string> = {
  lose_fat: 'Bajar grasa',
  recomp: 'Recomposición',
  gain_muscle: 'Ganar músculo',
  maintain: 'Mantener',
};

const MEASUREMENT_FIELDS: Array<{
  key: 'waistCm' | 'hipCm' | 'chestCm' | 'armCm' | 'thighCm';
  label: string;
}> = [
  { key: 'waistCm', label: 'Cintura' },
  { key: 'hipCm', label: 'Cadera' },
  { key: 'chestCm', label: 'Pecho' },
  { key: 'armCm', label: 'Brazo' },
  { key: 'thighCm', label: 'Muslo' },
];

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
  if (recent.length < 2) return null;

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
    <div className="border-t border-[var(--divider-hairline)] pt-5">
      <div className="mb-2 flex items-center justify-between text-[12px] text-[var(--ink-secondary)]">
        <span>Tendencia en {recent.length} registros</span>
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
            stroke="#15803D"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        )}
        <polyline
          fill="none"
          stroke="#111315"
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
            fill="#F8F8F6"
            stroke="#111315"
            strokeWidth="2"
          />
        ))}
      </svg>
    </div>
  );
}

export function WeightGoalsTab({
  profile,
  bodyWeightEntries,
  bodyMeasurements,
  onUpdateProfile,
  onAddBodyWeight,
  onDeleteBodyWeight,
  onAddBodyMeasurement,
  onDeleteBodyMeasurement,
}: WeightGoalsTabProps) {
  const [weightInput, setWeightInput] = useState('');
  const [weightDate, setWeightDate] = useState(() => getTodayIsoDate());
  const [weightNote, setWeightNote] = useState('');
  const [targetInput, setTargetInput] = useState(() =>
    profile.targetBodyWeight !== null ? String(profile.targetBodyWeight) : ''
  );

  const [showMeasurementsForm, setShowMeasurementsForm] = useState(false);
  const [measDate, setMeasDate] = useState(() => getTodayIsoDate());
  const [measDraft, setMeasDraft] = useState<Record<string, string>>({
    waistCm: '',
    hipCm: '',
    chestCm: '',
    armCm: '',
    thighCm: '',
  });

  useEffect(() => {
    setTargetInput(
      profile.targetBodyWeight !== null ? String(profile.targetBodyWeight) : ''
    );
  }, [profile.targetBodyWeight]);

  const latestWeightEntry =
    bodyWeightEntries.length > 0
      ? bodyWeightEntries[bodyWeightEntries.length - 1]
      : null;

  const weightDelta =
    latestWeightEntry && profile.targetBodyWeight !== null
      ? Math.round((profile.targetBodyWeight - latestWeightEntry.weight) * 10) /
        10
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

  const handleMeasurementsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const toVal = (raw: string) => {
      const n = Number(raw);
      return raw.trim() && Number.isFinite(n) && n > 0
        ? Math.round(n * 10) / 10
        : null;
    };
    const entry: Omit<BodyMeasurementEntry, 'id'> = {
      date: measDate || getTodayIsoDate(),
      waistCm: toVal(measDraft.waistCm),
      hipCm: toVal(measDraft.hipCm),
      chestCm: toVal(measDraft.chestCm),
      armCm: toVal(measDraft.armCm),
      thighCm: toVal(measDraft.thighCm),
    };
    const hasAny = MEASUREMENT_FIELDS.some((f) => entry[f.key] !== null);
    if (!hasAny) return;

    onAddBodyMeasurement(entry);
    setMeasDraft({
      waistCm: '',
      hipCm: '',
      chestCm: '',
      armCm: '',
      thighCm: '',
    });
    setShowMeasurementsForm(false);
  };

  const latestMeas =
    bodyMeasurements.length > 0
      ? bodyMeasurements[bodyMeasurements.length - 1]
      : null;
  const prevMeas =
    bodyMeasurements.length > 1
      ? bodyMeasurements[bodyMeasurements.length - 2]
      : null;

  return (
    <>
      {/* Monumental KPI Readout directly on paper */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
            Peso actual
          </span>
          <p className="font-display mt-1 whitespace-nowrap text-[32px] font-bold leading-none tracking-wide text-[var(--ink-primary)] tabular-nums sm:text-[38px]">
            {latestWeightEntry
              ? `${latestWeightEntry.weight} ${profile.unit}`
              : '—'}
          </p>
          {latestWeightEntry && (
            <span className="mt-1 block text-[12px] text-[var(--ink-secondary)]">
              {formatDisplayDate(latestWeightEntry.date)}
            </span>
          )}
        </div>

        <div className="border-l border-[var(--divider-hairline)] pl-4">
          <span className="flex items-center gap-1 text-[12px] font-medium text-[var(--ink-secondary)]">
            <Target className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
            Meta
          </span>
          <p className="font-display mt-1 whitespace-nowrap text-[32px] font-bold leading-none tracking-wide text-[var(--ink-primary)] tabular-nums sm:text-[38px]">
            {profile.targetBodyWeight !== null
              ? `${profile.targetBodyWeight} ${profile.unit}`
              : 'Sin definir'}
          </p>
          {weightDelta !== null && (
            <span className="mt-1 block font-mono text-[12px] font-medium text-[#15803D] tabular-nums">
              {weightDelta === 0
                ? 'Meta alcanzada'
                : `${weightDelta > 0 ? '+' : ''}${weightDelta} ${profile.unit}`}
            </span>
          )}
        </div>
      </div>

      {/* Log Body Weight — ledger inputs */}
      <form
        onSubmit={handleWeightSubmit}
        className="space-y-4 border-t border-[var(--divider-hairline)] pt-5"
      >
        <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">
          Registrar peso corporal
        </h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="bw-weight"
              className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]"
            >
              Peso en {profile.unit}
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
              className="field-line px-1 font-mono font-semibold tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="bw-date"
              className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]"
            >
              Fecha
            </label>
            <input
              id="bw-date"
              type="date"
              value={weightDate}
              onChange={(e) => setWeightDate(e.target.value)}
              className="field-line px-1"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="bw-note"
            className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]"
          >
            Nota opcional
          </label>
          <input
            id="bw-note"
            type="text"
            value={weightNote}
            onChange={(e) => setWeightNote(e.target.value)}
            placeholder="Ej. En ayunas"
            className="field-line !min-h-[44px] px-1"
          />
        </div>

        <button
          type="submit"
          className="tactile-btn min-h-[48px] w-full rounded-lg bg-[#111315] text-[14px] font-semibold text-white hover:bg-[#23262A]"
        >
          Guardar peso
        </button>
      </form>

      <WeightTrendChart
        entries={bodyWeightEntries}
        targetWeight={profile.targetBodyWeight}
        unit={profile.unit}
      />

      {/* Body Measurements */}
      <div className="space-y-3 border-t border-[var(--divider-hairline)] pt-5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--ink-primary)]">
              <Ruler className="h-4 w-4 text-[#0369A1]" aria-hidden="true" />
              Medidas corporales en cm
            </h3>
            <p className="text-[12px] text-[var(--ink-secondary)]">
              Útil para ver cambios cuando la báscula se estanca.
            </p>
          </div>
          <button
            type="button"
            aria-expanded={showMeasurementsForm}
            onClick={() => setShowMeasurementsForm((p) => !p)}
            className="tactile-btn btn-ghost shrink-0 gap-1 px-2.5 text-[12px] font-semibold text-[var(--ink-primary)]"
          >
            <span>{showMeasurementsForm ? 'Cerrar' : 'Registrar'}</span>
            {showMeasurementsForm ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {latestMeas && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
            {MEASUREMENT_FIELDS.map((f) => {
              const val = latestMeas[f.key];
              if (val == null) return null;
              const prevVal = prevMeas?.[f.key];
              const diff =
                prevVal != null
                  ? Math.round((val - prevVal) * 10) / 10
                  : null;
              return (
                <span key={f.key}>
                  <span className="text-[var(--ink-secondary)]">{f.label} </span>
                  <strong className="font-mono text-[var(--ink-primary)] tabular-nums">
                    {val} cm
                  </strong>
                  {diff !== null && diff !== 0 && (
                    <span className="ml-1 font-mono text-[11px] text-[#0369A1] tabular-nums">
                      {diff > 0 ? '+' : ''}
                      {diff}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        )}

        {showMeasurementsForm && (
          <form onSubmit={handleMeasurementsSubmit} className="space-y-3.5 pt-1">
            <div>
              <label
                htmlFor="meas-date"
                className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]"
              >
                Fecha
              </label>
              <input
                id="meas-date"
                type="date"
                value={measDate}
                onChange={(e) => setMeasDate(e.target.value)}
                className="field-line !min-h-[44px] px-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {MEASUREMENT_FIELDS.map((f) => (
                <div key={f.key}>
                  <label
                    htmlFor={`meas-${f.key}`}
                    className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]"
                  >
                    {f.label} en cm
                  </label>
                  <input
                    id={`meas-${f.key}`}
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min="10"
                    value={measDraft[f.key]}
                    onChange={(e) =>
                      setMeasDraft((prev) => ({
                        ...prev,
                        [f.key]: e.target.value,
                      }))
                    }
                    placeholder="—"
                    className="field-line !min-h-[44px] px-1 font-mono tabular-nums"
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="tactile-btn min-h-[46px] w-full rounded-lg bg-[#111315] text-[13px] font-semibold text-white hover:bg-[#23262A]"
            >
              Guardar medidas
            </button>
          </form>
        )}

        {bodyMeasurements.length > 0 && (
          <ul className="divide-y divide-[var(--divider-hairline)] border-t border-[var(--divider-hairline)]">
            {[...bodyMeasurements]
              .reverse()
              .slice(0, 4)
              .map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-[12px]"
                >
                  <span className="min-w-0 text-[var(--ink-primary)]">
                    <strong>{formatDisplayDate(entry.date)}</strong>
                    {' · '}
                    {MEASUREMENT_FIELDS.filter((f) => entry[f.key] != null)
                      .map((f) => `${f.label} ${entry[f.key]}cm`)
                      .join(' · ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteBodyMeasurement(entry.id)}
                    aria-label={`Eliminar medidas del ${entry.date}`}
                    className="tactile-btn btn-ghost h-11 w-11 shrink-0 hover:text-[#B91C1C]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
          </ul>
        )}
      </div>

      {/* Goal & Optional BMR Parameters */}
      <div className="space-y-4 border-t border-[var(--divider-hairline)] pt-5">
        <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">
          Tu meta personal
        </h3>

        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(GOAL_LABELS) as FitnessGoalType[]).map((goal) => {
            const active = profile.goalType === goal;
            return (
              <button
                key={goal}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdateProfile({ ...profile, goalType: goal })}
                className={[
                  'tactile-btn min-h-[44px] rounded-lg border px-3 text-[13px] font-semibold transition-colors',
                  active
                    ? 'border-[#111315] bg-[#111315] text-white'
                    : 'border-[var(--divider-hairline)] text-[var(--ink-secondary)] hover:border-[#111315] hover:text-[var(--ink-primary)]',
                ].join(' ')}
              >
                {GOAL_LABELS[goal]}
              </button>
            );
          })}
        </div>

        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label
              htmlFor="target-weight"
              className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]"
            >
              Peso meta en {profile.unit}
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
              className="field-line px-1 font-mono font-semibold tabular-nums"
            />
          </div>
          <button
            type="button"
            onClick={handleSaveTarget}
            className="tactile-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-lg border border-[var(--line-field)] px-4 text-[13px] font-semibold text-[var(--ink-primary)] hover:border-[#111315]"
          >
            <Check className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
            Fijar meta
          </button>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-[13px] font-medium text-[var(--ink-secondary)]">
            Meta semanal de entrenamientos
          </span>
          <div className="flex items-center gap-2">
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
              className="tactile-btn btn-ghost h-11 w-11 text-[var(--ink-primary)]"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="w-10 text-center font-mono text-[15px] font-semibold text-[var(--ink-primary)] tabular-nums">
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
              className="tactile-btn btn-ghost h-11 w-11 text-[var(--ink-primary)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="border-t border-[var(--divider-hairline)] pt-4">
          <p className="text-[13px] font-semibold text-[var(--ink-primary)]">
            Datos físicos para calorías en reposo con Mifflin-St Jeor
          </p>
          <div className="mt-3 grid grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="bmr-age"
                className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]"
              >
                Edad opcional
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
                className="field-line !min-h-[44px] px-1 font-mono"
              />
            </div>
            <div>
              <label
                htmlFor="bmr-height"
                className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]"
              >
                Altura en cm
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
                className="field-line !min-h-[44px] px-1 font-mono"
              />
            </div>
            <div>
              <label
                htmlFor="bmr-sex"
                className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]"
              >
                Sexo
              </label>
              <select
                id="bmr-sex"
                value={profile.biologicalSex ?? ''}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    biologicalSex: (e.target.value as BiologicalSex) || null,
                  })
                }
                className="field-line !min-h-[44px] px-1"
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
        <div className="space-y-2 border-t border-[var(--divider-hairline)] pt-5">
          <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
            Registros recientes
          </h3>
          <ul className="divide-y divide-[var(--divider-hairline)]">
            {[...bodyWeightEntries]
              .reverse()
              .slice(0, 10)
              .map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-2 py-2.5"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[15px] font-semibold text-[var(--ink-primary)] tabular-nums">
                      {entry.weight} {profile.unit}
                    </span>
                    <span className="ml-2 text-[13px] text-[var(--ink-secondary)]">
                      {formatDisplayDate(entry.date)}
                    </span>
                    {entry.note && (
                      <p className="truncate text-[12px] text-[var(--ink-secondary)]">
                        {entry.note}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteBodyWeight(entry.id)}
                    aria-label={`Eliminar registro del ${entry.date}`}
                    className="tactile-btn btn-ghost h-11 w-11 shrink-0 hover:text-[#B91C1C]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
          </ul>
        </div>
      )}
    </>
  );
}
