import { ChevronDown, ChevronUp, Wind } from 'lucide-react';
import { useState } from 'react';
import type { MediaExampleItem } from '../types/routine';
import { MediaExampleStrip } from './MediaExampleStrip';

interface CooldownBannerProps {
  text: string;
  examples: MediaExampleItem[];
  onZoomExample: (item: MediaExampleItem) => void;
}

export function CooldownBanner({
  text,
  examples,
  onZoomExample,
}: CooldownBannerProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section
      aria-label="Enfriamiento sugerido al terminar"
      className="border-t border-[var(--divider-hairline)] pt-5"
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="tactile-btn flex min-h-[44px] w-full items-center justify-between gap-3 text-left"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--divider-hairline)] text-[#0369A1]"
            aria-hidden="true"
          >
            <Wind className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold leading-snug text-[var(--ink-primary)]">
              Enfriamiento y estiramientos finales
            </span>
            <span className="block text-[12px] text-[var(--ink-secondary)]">
              {isOpen
                ? '5 a 10 min al cerrar · Toca para ocultar'
                : '5 a 10 min sugeridos · Toca para ver ejemplos en GIF'}
            </span>
          </span>
        </div>

        <span className="btn-ghost inline-flex h-11 w-11 shrink-0 items-center justify-center text-[var(--ink-secondary)]">
          {isOpen ? (
            <ChevronUp className="h-5 w-5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-5 w-5" aria-hidden="true" />
          )}
        </span>
      </button>

      {isOpen && (
        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start lg:gap-x-10">
          <p className="text-[14px] leading-relaxed text-[var(--ink-secondary)]">
            {text}
          </p>

          <MediaExampleStrip
            ariaLabel="Ejemplos de enfriamiento en GIF"
            examples={examples}
            onZoomExample={onZoomExample}
            className="w-full"
          />
        </div>
      )}
    </section>
  );
}
