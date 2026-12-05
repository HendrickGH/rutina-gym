import { ArrowRight, Droplets, Footprints, Moon } from 'lucide-react';
import type { DayKey, RestGuidance } from '../types/routine';

interface RestViewProps {
  guidance: RestGuidance;
  nextTrainingDay: { key: DayKey; label: string };
  onSelectDay: (day: DayKey) => void;
}

const TIP_ICONS = [Droplets, Footprints, Moon];

export function RestView({
  guidance,
  nextTrainingDay,
  onSelectDay,
}: RestViewProps) {
  return (
    <section
      aria-label="Guía de descanso"
      className="space-y-6 border-t border-[var(--divider-hairline)] pt-6"
    >
      <div>
        <h2 className="text-[20px] font-semibold text-[var(--ink-primary)]">
          {guidance.headline}
        </h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink-secondary)]">
          {guidance.summary}
        </p>

        <ul className="mt-5 divide-y divide-[var(--divider-hairline)] border-t border-[var(--divider-hairline)]">
          {guidance.tips.map((tip, index) => {
            const Icon = TIP_ICONS[index % TIP_ICONS.length];
            return (
              <li
                key={tip.title}
                className="flex items-start gap-3 py-4 last:pb-0"
              >
                <Icon
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-secondary)]"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                    {tip.title}
                  </h3>
                  <p className="mt-0.5 text-[14px] leading-relaxed text-[var(--ink-secondary)]">
                    {tip.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <button
        type="button"
        onClick={() => onSelectDay(nextTrainingDay.key)}
        className="tactile-btn flex min-h-[52px] w-full items-center justify-between border-y border-[var(--divider-hairline)] py-3 text-left text-[var(--ink-primary)] hover:border-[#111315]"
      >
        <span className="text-[14px] font-medium text-[var(--ink-secondary)]">
          Consultar siguiente sesión:{' '}
          <strong className="font-semibold text-[var(--ink-primary)]">
            {nextTrainingDay.label}
          </strong>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-[#C25E00]" aria-hidden="true" />
      </button>
    </section>
  );
}
