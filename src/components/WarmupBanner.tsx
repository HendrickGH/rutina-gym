import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import type { MediaExampleItem } from '../types/routine';
import { MediaExampleStrip } from './MediaExampleStrip';

interface WarmupBannerProps {
  text: string;
  examples?: MediaExampleItem[];
  isDone: boolean;
  onToggleDone: () => void;
  onZoomExample?: (item: MediaExampleItem) => void;
}

export function WarmupBanner({
  text,
  examples = [],
  isDone,
  onToggleDone,
  onZoomExample,
}: WarmupBannerProps) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <section
      aria-label="Calentamiento recomendado"
      className="border-t border-[var(--divider-hairline)] pt-5"
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-pressed={isDone}
          onClick={onToggleDone}
          className="tactile-btn flex min-h-[44px] flex-1 items-center gap-3 text-left"
        >
          <span
            className={[
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors',
              isDone
                ? 'border-[#16A34A] bg-[#16A34A] text-white'
                : 'border-[var(--line-field)] text-transparent',
            ].join(' ')}
            aria-hidden="true"
          >
            <Check className="h-4 w-4 stroke-[2.75]" />
          </span>

          <span className="min-w-0 flex-1">
            <span
              className={[
                'block text-[15px] font-semibold leading-snug',
                isDone
                  ? 'text-[#15803D] line-through decoration-[#16A34A]/50'
                  : 'text-[var(--ink-primary)]',
              ].join(' ')}
            >
              Calentamiento previo de 10 a 15 min
            </span>
            <span className="block text-[12px] text-[var(--ink-secondary)]">
              {isDone ? 'Completado · Toca para desmarcar' : 'Toca para marcar como hecho'}
            </span>
          </span>
        </button>

        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Ocultar detalle de calentamiento' : 'Ver detalle de calentamiento'}
          onClick={() => setIsOpen((prev) => !prev)}
          className="tactile-btn btn-ghost h-11 w-11 shrink-0"
        >
          {isOpen ? (
            <ChevronUp className="h-5 w-5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {isOpen && (
        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start lg:gap-x-10">
          <p className="text-[14px] leading-relaxed text-[var(--ink-secondary)]">
            {text}
          </p>

          {examples.length > 0 && (
            <MediaExampleStrip
              ariaLabel="Ejemplos de calentamiento en GIF"
              examples={examples}
              onZoomExample={onZoomExample}
              className="w-full"
            />
          )}
        </div>
      )}
    </section>
  );
}
