import { ImageOff, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { buildExerciseGifUrl, buildExerciseImageUrl } from '../data/routine';
import type { ExerciseItem, ExerciseMediaMode } from '../types/routine';

interface ImageZoomModalProps {
  exercise: ExerciseItem | null;
  initialMode: ExerciseMediaMode;
  onClose: () => void;
}

export function ImageZoomModal({
  exercise,
  initialMode,
  onClose,
}: ImageZoomModalProps) {
  const [mode, setMode] = useState<ExerciseMediaMode>(initialMode);
  const [prevKey, setPrevKey] = useState<string>('');
  const [hasError, setHasError] = useState(false);

  const currentKey = exercise ? `${exercise.id}:${initialMode}` : '';
  if (currentKey !== prevKey) {
    setPrevKey(currentKey);
    setMode(initialMode);
    setHasError(false);
  }

  useEffect(() => {
    if (!exercise) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowLeft') {
        setMode('start');
        setHasError(false);
      } else if (event.key === 'ArrowRight') {
        setMode('end');
        setHasError(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [exercise, onClose]);

  if (!exercise) {
    return null;
  }

  const activeSrc =
    mode === 'gif'
      ? buildExerciseGifUrl(exercise.gifPath)
      : buildExerciseImageUrl(exercise.images[mode === 'start' ? 0 : 1]);

  const activeAlt =
    mode === 'gif'
      ? `${exercise.name} — demostración animada`
      : `${exercise.name} — ${mode === 'start' ? 'Posición inicial' : 'Posición final'}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="zoom-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111418]/50 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92svh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E2E6EC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E6EC] p-4">
          <div className="min-w-0">
            <h2
              id="zoom-modal-title"
              className="text-[18px] font-semibold leading-snug text-[#111418]"
            >
              {exercise.name}
            </h2>
            <p className="mt-0.5 text-[13px] text-[#525B68]">{exercise.target}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista ampliada"
            className="tactile-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-[#111418] hover:border-[#CBD2DC]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative flex min-h-[240px] flex-1 items-center justify-center bg-[#F6F7F9] p-3">
          {hasError ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <ImageOff className="h-8 w-8 text-[#64748B]" aria-hidden="true" />
              <p className="text-[14px] text-[#525B68]">
                No se pudo cargar este recurso sin conexión.
              </p>
            </div>
          ) : mode === 'gif' ? (
            <img
              src={activeSrc}
              alt={activeAlt}
              onError={() => setHasError(true)}
              className="aspect-square h-[300px] max-h-[52svh] w-auto rounded-2xl border border-[#E2E6EC] bg-white p-2 object-contain"
            />
          ) : (
            <img
              src={activeSrc}
              alt={activeAlt}
              onError={() => setHasError(true)}
              className="max-h-[55svh] w-full rounded-lg object-contain"
            />
          )}
        </div>

        <div className="space-y-3 border-t border-[#E2E6EC] bg-white p-4">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              aria-pressed={mode === 'start'}
              onClick={() => {
                setMode('start');
                setHasError(false);
              }}
              className={[
                'tactile-btn min-h-[48px] rounded-xl border px-2 text-[13px] font-semibold sm:text-[14px]',
                mode === 'start'
                  ? 'border-[#111418] bg-[#111418] text-white'
                  : 'border-[#E2E6EC] bg-[#F6F7F9] text-[#525B68]',
              ].join(' ')}
            >
              Inicio
            </button>
            <button
              type="button"
              aria-pressed={mode === 'end'}
              onClick={() => {
                setMode('end');
                setHasError(false);
              }}
              className={[
                'tactile-btn min-h-[48px] rounded-xl border px-2 text-[13px] font-semibold sm:text-[14px]',
                mode === 'end'
                  ? 'border-[#111418] bg-[#111418] text-white'
                  : 'border-[#E2E6EC] bg-[#F6F7F9] text-[#525B68]',
              ].join(' ')}
            >
              Fin
            </button>
            <button
              type="button"
              aria-pressed={mode === 'gif'}
              onClick={() => {
                setMode('gif');
                setHasError(false);
              }}
              className={[
                'tactile-btn min-h-[48px] rounded-xl border px-2 text-[13px] font-semibold sm:text-[14px]',
                mode === 'gif'
                  ? 'border-[#D97706] bg-[#D97706] text-white'
                  : 'border-[#E2E6EC] bg-[#F6F7F9] text-[#525B68]',
              ].join(' ')}
            >
              GIF animado
            </button>
          </div>

          <p className="rounded-xl border-l-2 border-[#D97706] bg-[#F6F7F9] px-3 py-2 text-[13px] leading-relaxed text-[#111418]">
            <strong className="font-semibold text-[#B45309]">Clave articular:</strong>{' '}
            {exercise.cue}
          </p>
        </div>
      </div>
    </div>
  );
}
