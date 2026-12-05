import { Disc, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useDialogFocus } from '../hooks/useDialogFocus';
import type { WeightUnit } from '../types/routine';
import {
  PLATE_BAR_OPTIONS,
  calculatePlatesPerSide,
  getDefaultBarWeight,
} from '../utils/plates';

interface PlateCalculatorModalProps {
  isOpen: boolean;
  exerciseName: string;
  exerciseDbId: string;
  initialWeight: number | null;
  unit: WeightUnit;
  onClose: () => void;
}

export function PlateCalculatorModal({
  isOpen,
  exerciseName,
  exerciseDbId,
  initialWeight,
  unit,
  onClose,
}: PlateCalculatorModalProps) {
  const [targetWeightStr, setTargetWeightStr] = useState('');
  const [barWeight, setBarWeight] = useState<number>(() =>
    getDefaultBarWeight(exerciseDbId, unit)
  );
  const [prevKey, setPrevKey] = useState('');
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const openKey = isOpen ? `${exerciseDbId}:${initialWeight ?? ''}:${unit}` : '';
  if (openKey !== prevKey) {
    setPrevKey(openKey);
    if (isOpen) {
      setTargetWeightStr(
        initialWeight !== null && initialWeight > 0
          ? String(initialWeight)
          : unit === 'lb'
            ? '135'
            : '60'
      );
      setBarWeight(getDefaultBarWeight(exerciseDbId, unit));
    }
  }

  useDialogFocus(isOpen, onClose, dialogRef);

  if (!isOpen) return null;

  const parsedTarget = Number(targetWeightStr);
  const safeTarget = Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : 0;
  const result = calculatePlatesPerSide(safeTarget, unit, barWeight);
  const barOptions = PLATE_BAR_OPTIONS[unit];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="plate-calc-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111315]/50 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md overflow-hidden rounded-xl bg-[#F8F8F6] shadow-[var(--shadow-floating)] focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--divider-hairline)] p-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Disc className="h-5 w-5 shrink-0 text-[#C25E00]" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="plate-calc-title"
                className="text-[18px] font-semibold text-[var(--ink-primary)]"
              >
                Calculadora de discos
              </h2>
              <p className="truncate text-[13px] text-[var(--ink-secondary)]">
                {exerciseName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar calculadora de discos"
            className="tactile-btn btn-ghost h-11 w-11 shrink-0 text-[var(--ink-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-4 sm:p-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="plate-target-weight"
                className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]"
              >
                Peso total en {unit}
              </label>
              <input
                id="plate-target-weight"
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0"
                value={targetWeightStr}
                onChange={(e) => setTargetWeightStr(e.target.value)}
                className="field-line px-1 font-mono font-semibold tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="plate-bar-select"
                className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]"
              >
                Barra / carro
              </label>
              <select
                id="plate-bar-select"
                value={barWeight}
                onChange={(e) => setBarWeight(Number(e.target.value))}
                className="field-line px-1 font-medium"
              >
                {barOptions.map((opt) => (
                  <option key={opt.weight} value={opt.weight}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-t border-[var(--divider-hairline)] pt-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                Discos por lado
              </span>
              <span className="font-mono text-[13px] font-semibold text-[#15803D] tabular-nums">
                Total: {result.achievedTotal} {unit}
              </span>
            </div>

            {result.perSide.length === 0 ? (
              <p className="mt-2.5 text-[13px] text-[var(--ink-secondary)]">
                {safeTarget <= barWeight
                  ? `El peso objetivo no supera el peso base de ${barWeight} ${unit}. No necesitas agregar discos.`
                  : 'Ingresa un peso objetivo válido.'}
              </p>
            ) : (
              <div className="mt-3 divide-y divide-[var(--divider-hairline)] border-t border-[var(--divider-hairline)]">
                {result.perSide.map((item) => (
                  <div
                    key={item.plate}
                    className="flex items-baseline justify-between py-2.5 last:pb-0"
                  >
                    <span className="font-display text-[28px] font-bold leading-none text-[var(--ink-primary)] tabular-nums">
                      {item.count} ×
                    </span>
                    <span className="font-mono text-[15px] font-semibold text-[#C25E00] tabular-nums">
                      {item.plate} {unit}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {Math.abs(result.remainder) >= 0.1 && (
              <p className="mt-2.5 text-[12px] text-[#C25E00]">
                Diferencia por discos estándar: {result.remainder > 0 ? '+' : ''}
                {result.remainder} {unit}.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
