import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import type {
  MediaExampleItem,
  OptionalPostCardioNote,
} from '../types/routine';
import { MediaExampleStrip } from './MediaExampleStrip';

interface PostWorkoutCardioBannerProps {
  item: OptionalPostCardioNote;
  isDone: boolean;
  onToggleDone: () => void;
  onZoomExample?: (item: MediaExampleItem) => void;
}

export function PostWorkoutCardioBanner({
  item,
  isDone,
  onToggleDone,
  onZoomExample,
}: PostWorkoutCardioBannerProps) {
  const [showExamples, setShowExamples] = useState(false);
  const examples = item.examples ?? [];

  return (
    <section
      aria-label={item.title}
      className="border-t border-[var(--divider-hairline)] pt-6"
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          aria-pressed={isDone}
          onClick={onToggleDone}
          className="tactile-btn flex min-h-[44px] flex-1 items-start gap-3.5 text-left"
        >
          <span
            className={[
              'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors',
              isDone
                ? 'border-[#16A34A] bg-[#16A34A] text-white'
                : 'border-[#0369A1]/45 text-transparent',
            ].join(' ')}
            aria-hidden="true"
          >
            <Check className="h-4 w-4 stroke-[2.75]" />
          </span>

          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline justify-between gap-2">
              <span
                className={[
                  'text-[16px] font-semibold leading-snug',
                  isDone
                    ? 'text-[#15803D] line-through decoration-[#16A34A]/50'
                    : 'text-[var(--ink-primary)]',
                ].join(' ')}
              >
                {item.title}
              </span>
              <span
                className={[
                  'text-[11px] font-semibold uppercase tracking-wider',
                  isDone ? 'text-[#15803D]' : 'text-[#0369A1]',
                ].join(' ')}
              >
                {isDone ? 'Hecho' : 'Opcional'}
              </span>
            </span>
            <span className="mt-1 block text-[14px] leading-relaxed text-[var(--ink-secondary)]">
              {item.note}
            </span>
          </span>
        </button>

        {examples.length > 0 && (
          <button
            type="button"
            aria-expanded={showExamples}
            aria-label={
              showExamples
                ? 'Ocultar ejemplos de cardio en GIF'
                : 'Ver ejemplos de cardio en GIF'
            }
            onClick={() => setShowExamples((prev) => !prev)}
            className="tactile-btn btn-ghost h-11 w-11 shrink-0"
          >
            {showExamples ? (
              <ChevronUp className="h-5 w-5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {showExamples && examples.length > 0 && (
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 lg:gap-x-10">
          <MediaExampleStrip
            ariaLabel="Ejemplos de cardio post-pesas en GIF"
            examples={examples}
            onZoomExample={onZoomExample}
            className="w-full"
          />
        </div>
      )}
    </section>
  );
}
