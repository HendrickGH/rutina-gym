import { ImageOff, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { buildExerciseGifUrl, buildExerciseImageUrl } from '../data/routine';
import { useDialogFocus } from '../hooks/useDialogFocus';
import type {
  ExerciseItem,
  ExerciseMediaMode,
  MediaExampleItem,
} from '../types/routine';

export type ZoomMediaTarget =
  | {
      kind: 'exercise';
      exercise: ExerciseItem;
      initialMode: ExerciseMediaMode;
    }
  | {
      kind: 'example';
      title: string;
      subtitle: string;
      example: MediaExampleItem;
    };

interface ImageZoomModalProps {
  target: ZoomMediaTarget | null;
  onClose: () => void;
}

export function ImageZoomModal({ target, onClose }: ImageZoomModalProps) {
  const initialExerciseMode =
    target?.kind === 'exercise' ? target.initialMode : 'gif';
  const [mode, setMode] = useState<ExerciseMediaMode>(initialExerciseMode);
  const [prevKey, setPrevKey] = useState<string>('');
  const [hasError, setHasError] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const currentKey = !target
    ? ''
    : target.kind === 'exercise'
      ? `ex:${target.exercise.id}:${target.initialMode}`
      : `sample:${target.example.id}`;

  if (currentKey !== prevKey) {
    setPrevKey(currentKey);
    setMode(initialExerciseMode);
    setHasError(false);
  }

  useDialogFocus(target !== null, onClose, dialogRef);

  useEffect(() => {
    if (target?.kind !== 'exercise') return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        setMode('start');
        setHasError(false);
      } else if (event.key === 'ArrowRight') {
        setMode('end');
        setHasError(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [target]);

  if (!target) {
    return null;
  }

  const isGif = target.kind === 'example' || mode === 'gif';
  const title =
    target.kind === 'exercise' ? target.exercise.name : target.title;
  const subtitle =
    target.kind === 'exercise' ? target.exercise.target : target.subtitle;
  const activeSrc =
    target.kind === 'example'
      ? buildExerciseGifUrl(target.example.gifPath)
      : mode === 'gif'
        ? buildExerciseGifUrl(target.exercise.gifPath)
        : buildExerciseImageUrl(
            target.exercise.images[mode === 'start' ? 0 : 1]
          );
  const activeAlt =
    target.kind === 'example'
      ? `${target.title} — demostración animada`
      : mode === 'gif'
        ? `${target.exercise.name} — demostración animada`
        : `${target.exercise.name} — ${mode === 'start' ? 'Posición inicial' : 'Posición final'}`;
  const cueText =
    target.kind === 'exercise' ? target.exercise.cue : target.example.detail;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="zoom-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111315]/50 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="flex max-h-[92svh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-[#F8F8F6] shadow-[var(--shadow-floating)] focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--divider-hairline)] p-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="zoom-modal-title"
              className="text-[18px] font-semibold leading-snug text-[var(--ink-primary)]"
            >
              {title}
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)]">
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista ampliada"
            className="tactile-btn btn-ghost h-11 w-11 shrink-0 text-[var(--ink-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative flex min-h-[240px] flex-1 items-center justify-center bg-[#EAEAE5] p-3">
          {hasError ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <ImageOff
                className="h-8 w-8 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
              <p className="text-[14px] text-[var(--ink-secondary)]">
                No se pudo cargar este recurso sin conexión.
              </p>
            </div>
          ) : isGif ? (
            <img
              src={activeSrc}
              crossOrigin="anonymous"
              alt={activeAlt}
              onError={() => setHasError(true)}
              className="aspect-square h-[300px] max-h-[52svh] w-auto rounded-lg bg-white p-2 object-contain"
            />
          ) : (
            <img
              src={activeSrc}
              crossOrigin="anonymous"
              alt={activeAlt}
              onError={() => setHasError(true)}
              className="max-h-[55svh] w-full rounded-lg object-contain"
            />
          )}
        </div>

        <div className="space-y-3.5 bg-[#F8F8F6] p-4 sm:px-6">
          {target.kind === 'exercise' && (
            <div className="grid grid-cols-3 gap-2 border-b border-[var(--divider-hairline)]">
              <button
                type="button"
                aria-pressed={mode === 'start'}
                onClick={() => {
                  setMode('start');
                  setHasError(false);
                }}
                className={[
                  'tactile-btn min-h-[46px] border-b-2 px-2 text-[13px] font-semibold transition-colors sm:text-[14px]',
                  mode === 'start'
                    ? 'border-[#111315] text-[var(--ink-primary)]'
                    : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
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
                  'tactile-btn min-h-[46px] border-b-2 px-2 text-[13px] font-semibold transition-colors sm:text-[14px]',
                  mode === 'end'
                    ? 'border-[#111315] text-[var(--ink-primary)]'
                    : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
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
                  'tactile-btn min-h-[46px] border-b-2 px-2 text-[13px] font-semibold transition-colors sm:text-[14px]',
                  mode === 'gif'
                    ? 'border-[#C25E00] text-[#C25E00]'
                    : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
                ].join(' ')}
              >
                GIF animado
              </button>
            </div>
          )}

          <p className="border-l-2 border-[#C25E00] py-0.5 pl-3 text-[13px] leading-relaxed text-[var(--ink-primary)]">
            <strong className="font-semibold text-[#C25E00]">
              {target.kind === 'exercise' ? 'Clave articular:' : 'Indicaciones:'}
            </strong>{' '}
            {cueText}
          </p>
        </div>
      </div>
    </div>
  );
}
