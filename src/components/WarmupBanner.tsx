import { Check, ChevronDown, ChevronUp, Flame } from 'lucide-react';
import { useState } from 'react';

interface WarmupBannerProps {
  text: string;
  isDone: boolean;
  onToggleDone: () => void;
}

export function WarmupBanner({ text, isDone, onToggleDone }: WarmupBannerProps) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <section
      aria-label="Calentamiento recomendado"
      className={[
        'rounded-2xl border transition-colors',
        isDone
          ? 'border-[#16A34A]/40 bg-[#F0FDF4]'
          : 'border-[#E2E6EC] bg-white',
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-2 p-3 sm:px-4">
        <button
          type="button"
          aria-pressed={isDone}
          onClick={onToggleDone}
          className="tactile-btn flex min-h-[44px] flex-1 items-center gap-3 rounded-xl px-1 text-left"
        >
          <span
            className={[
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors',
              isDone
                ? 'border-[#16A34A] bg-[#16A34A] text-white'
                : 'border-[#CBD2DC] bg-[#F6F7F9] text-[#D97706]',
            ].join(' ')}
            aria-hidden="true"
          >
            {isDone ? (
              <Check className="h-4 w-4 stroke-[3]" />
            ) : (
              <Flame className="h-4 w-4" />
            )}
          </span>

          <span className="min-w-0 flex-1">
            <span
              className={[
                'block text-[15px] font-semibold leading-snug',
                isDone
                  ? 'text-[#15803D] line-through decoration-[#16A34A]/50'
                  : 'text-[#111418]',
              ].join(' ')}
            >
              Calentamiento previo (10–15 min)
            </span>
            <span className="block text-[12px] text-[#525B68]">
              {isDone ? 'Completado · Toca para desmarcar' : 'Toca para marcar como hecho'}
            </span>
          </span>
        </button>

        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Ocultar detalle de calentamiento' : 'Ver detalle de calentamiento'}
          onClick={() => setIsOpen((prev) => !prev)}
          className="tactile-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-[#525B68] hover:text-[#111418]"
        >
          {isOpen ? (
            <ChevronUp className="h-5 w-5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {isOpen && (
        <div
          className={[
            'border-t px-4 pt-2.5 pb-3.5',
            isDone ? 'border-[#16A34A]/20' : 'border-[#E2E6EC]',
          ].join(' ')}
        >
          <p className="text-[14px] leading-relaxed text-[#525B68]">{text}</p>
        </div>
      )}
    </section>
  );
}
