import { Maximize2 } from 'lucide-react';

export interface MediaTabItem<T extends string = string> {
  id: T;
  label: string;
  accent?: 'primary'|'gif';
}

interface MediaTabsProps<T extends string> {
  ariaLabel: string;
  items: ReadonlyArray<MediaTabItem<T>>;
  activeId: T;
  onSelect: (id: T) => void;
  onZoom?: () => void;
  zoomAriaLabel?: string;
  layout?: 'equal'|'scroll';
}

export function MediaTabs<T extends string>({
  ariaLabel,
  items,
  activeId,
  onSelect,
  onZoom,
  zoomAriaLabel,
  layout ='equal',
}: MediaTabsProps<T>) {
  const isScroll = layout === 'scroll';

  return (
    <div className="flex items-center justify-between gap-2">
      <div
        role="group"
        aria-label={ariaLabel}
        className={
          isScroll
            ? 'flex min-w-0 flex-1 items-center gap-4 overflow-x-auto no-scrollbar'
            : 'grid flex-1 grid-cols-3 gap-2'
        }
      >
        {items.map((item) => {
          const isSelected = item.id === activeId;
          const activeClass =
            item.accent === 'gif'
              ? 'text-[#C25E00]'
              : 'border-[#111315] text-[var(--ink-primary)]';

          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(item.id)}
              className={[
                'tactile-btn min-h-[44px] border-b-2 text-[13px] font-semibold transition-colors',
                isScroll ? 'shrink-0 whitespace-nowrap px-1' : 'px-1',
                isSelected
                  ? activeClass
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              ].join(' ')}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {onZoom && (
        <button
          type="button"
          onClick={onZoom}
          aria-label={zoomAriaLabel ?? 'Abrir zoom'}
          className="tactile-btn btn-ghost min-w-[44px] shrink-0 gap-1.5 px-2.5 text-[13px] font-medium"
        >
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Zoom</span>
        </button>
      )}
    </div>
  );
}
