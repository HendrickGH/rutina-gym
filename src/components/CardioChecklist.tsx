import { Check } from 'lucide-react';
import type { CardioBlockItem } from '../types/routine';

interface CardioChecklistProps {
  blocks: CardioBlockItem[];
  checkedMap: Record<string, boolean>;
  onToggleBlock: (blockId: string) => void;
}

export function CardioChecklist({
  blocks,
  checkedMap,
  onToggleBlock,
}: CardioChecklistProps) {
  return (
    <section
      aria-label="Bloques de cardio"
      className="grid grid-cols-1 gap-3 lg:grid-cols-2"
    >
      {blocks.map((block, index) => {
        const isDone = Boolean(checkedMap[block.id]);

        return (
          <button
            key={block.id}
            type="button"
            aria-pressed={isDone}
            onClick={() => onToggleBlock(block.id)}
            className={[
              'tactile-btn flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left',
              isDone
                ? 'border-[#16A34A]/40 bg-[#F0FDF4]'
                : 'border-[#E2E6EC] bg-white hover:border-[#CBD2DC]',
            ].join(' ')}
          >
            <span
              className={[
                'mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors',
                isDone
                  ? 'border-[#16A34A] bg-[#16A34A] text-white'
                  : 'border-[#E2E6EC] bg-[#F6F7F9] text-[#525B68]',
              ].join(' ')}
            >
              {isDone ? (
                <Check className="h-6 w-6 stroke-[2.75]" aria-hidden="true" />
              ) : (
                <span className="font-mono text-[14px] font-semibold">
                  {index + 1}
                </span>
              )}
            </span>

            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={[
                    'text-[17px] font-semibold leading-snug',
                    isDone
                      ? 'text-[#15803D] line-through decoration-[#16A34A]/50'
                      : 'text-[#111418]',
                  ].join(' ')}
                >
                  {block.title}
                </span>
                <span className="rounded-md bg-[#F0F9FF] px-2 py-0.5 font-mono text-[12px] font-medium text-[#0369A1] tabular-nums">
                  {block.duration}
                </span>
              </span>
              <span className="mt-1.5 block text-[14px] leading-relaxed text-[#525B68]">
                {block.description}
              </span>
            </span>
          </button>
        );
      })}
    </section>
  );
}
