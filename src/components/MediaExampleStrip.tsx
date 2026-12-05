import { ImageOff, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { buildExerciseGifUrl } from '../data/routine';
import type { MediaExampleItem } from '../types/routine';
import { MediaTabs } from './MediaTabs';

interface MediaExampleStripProps {
  ariaLabel: string;
  examples: MediaExampleItem[];
  onZoomExample?: (item: MediaExampleItem) => void;
  className?: string;
}

export function MediaExampleStrip({
  ariaLabel,
  examples,
  onZoomExample,
  className ='',
}: MediaExampleStripProps) {
  const [selectedId, setSelectedId] = useState<string>(() => examples[0]?.id ?? '');
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [retrySeed, setRetrySeed] = useState(0);

  if (examples.length === 0) {
    return null;
  }

  const activeExample =
    examples.find((item) => item.id === selectedId) ?? examples[0];
  const hasError = Boolean(errors[activeExample.id]);
  const baseUrl = buildExerciseGifUrl(activeExample.gifPath);
  const src = retrySeed > 0 ? `${baseUrl}?retry=${retrySeed}` : baseUrl;

  const handleRetry = () => {
    setErrors((prev) => ({ ...prev, [activeExample.id]: false }));
    setRetrySeed((prev) => prev + 1);
  };

  return (
    <div className={className}>
      <div className="relative aspect-[3/2] w-full overflow-hidden rounded-lg bg-[#EAEAE5]">
        {hasError ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center">
            <ImageOff className="h-6 w-6 text-[var(--ink-muted)]" aria-hidden="true" />
            <p className="text-[13px] text-[var(--ink-secondary)]">
              Ejemplo no disponible sin conexión en este momento.
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="tactile-btn btn-ghost gap-1.5 px-3 text-[13px] font-medium text-[var(--ink-primary)]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Reintentar
            </button>
          </div>
        ) : onZoomExample ? (
          <button
            type="button"
            onClick={() => onZoomExample(activeExample)}
            aria-label={`Ampliar ejemplo de ${activeExample.label}`}
            className="relative flex h-full w-full cursor-zoom-in items-center justify-center bg-white p-2 focus-visible:outline-offset-[-2px]"
          >
            <img
              key={`${activeExample.id}-${retrySeed}`}
              src={src}
              crossOrigin="anonymous"
              alt={`${activeExample.label} — ejemplo en movimiento`}
              onLoad={() =>
                setErrors((prev) => ({ ...prev, [activeExample.id]: false }))
              }
              onError={() =>
                setErrors((prev) => ({ ...prev, [activeExample.id]: true }))
              }
              className="aspect-square h-full object-contain"
            />
          </button>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-white p-2">
            <img
              key={`${activeExample.id}-${retrySeed}`}
              src={src}
              crossOrigin="anonymous"
              alt={`${activeExample.label} — ejemplo en movimiento`}
              onLoad={() =>
                setErrors((prev) => ({ ...prev, [activeExample.id]: false }))
              }
              onError={() =>
                setErrors((prev) => ({ ...prev, [activeExample.id]: true }))
              }
              className="aspect-square h-full object-contain"
            />
          </div>
        )}
      </div>

      <MediaTabs
        ariaLabel={ariaLabel}
        items={examples.map((item) => ({
          id: item.id,
          label: item.label,
          accent: 'gif',
        }))}
        activeId={activeExample.id}
        onSelect={setSelectedId}
        onZoom={onZoomExample ? () => onZoomExample(activeExample) : undefined}
        zoomAriaLabel={`Abrir zoom de ${activeExample.label}`}
        layout="scroll"
      />

      <p className="pt-2.5 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
        {activeExample.detail}
      </p>
    </div>
  );
}
