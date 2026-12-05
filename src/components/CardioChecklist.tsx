import { Check } from 'lucide-react';
import type { CardioBlockItem, MediaExampleItem } from '../types/routine';
import { MediaExampleStrip } from './MediaExampleStrip';

interface CardioChecklistProps {
  blocks: CardioBlockItem[];
  checkedMap: Record<string, boolean>;
  onToggleBlock: (blockId: string) => void;
  onZoomExample?: (item: MediaExampleItem, contextTitle: string) => void;
}

export function CardioChecklist({
  blocks,
  checkedMap,
  onToggleBlock,
  onZoomExample,
}: CardioChecklistProps) {
  return (
    <section
      aria-label="Bloques de cardio y enfriamiento"
      className="grid grid-cols-1 gap-y-10 lg:grid-cols-2 lg:items-start lg:gap-x-10"
    >
      {blocks.map((block, index) => {
        const isDone = Boolean(checkedMap[block.id]);

        return (
          <article
            key={block.id}
            aria-label={block.title}
            className="space-y-4 border-t border-[var(--divider-hairline)] pt-5"
          >
            <button
              type="button"
              aria-pressed={isDone}
              onClick={() => onToggleBlock(block.id)}
              className="tactile-btn flex w-full items-start gap-3.5 text-left"
            >
              <span
                className={[
                  'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-colors',
                  isDone
                    ? 'border-[#16A34A] bg-[#16A34A] text-white'
                    : 'border-[var(--line-field)] text-[var(--ink-primary)]',
                ].join(' ')}
              >
                {isDone ? (
                  <Check className="h-5 w-5 stroke-[2.75]" aria-hidden="true" />
                ) : (
                  <span className="font-display text-[20px] font-bold leading-none">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                )}
              </span>

              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline justify-between gap-2">
                  <span
                    className={[
                      'text-[18px] font-semibold leading-snug',
                      isDone
                        ? 'text-[#15803D] line-through decoration-[#16A34A]/50'
                        : 'text-[var(--ink-primary)]',
                    ].join(' ')}
                  >
                    {block.title}
                  </span>
                  <span className="font-mono text-[12px] font-semibold text-[#0369A1] tabular-nums">
                    {block.duration}
                  </span>
                </span>
                <span className="mt-1.5 block text-[14px] leading-relaxed text-[var(--ink-secondary)]">
                  {block.description}
                </span>
              </span>
            </button>

            {block.examples && block.examples.length > 0 && (
              <MediaExampleStrip
                ariaLabel={`Ejemplos de ${block.title}`}
                examples={block.examples}
                onZoomExample={
                  onZoomExample
                    ? (item) => onZoomExample(item, block.title)
                    : undefined
                }
                className="w-full"
              />
            )}
          </article>
        );
      })}
    </section>
  );
}
