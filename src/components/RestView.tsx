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
    <section aria-label="Guía de descanso" className="space-y-3">
      <div className="rounded-2xl border border-[#E2E6EC] bg-white p-4 sm:p-5">
        <h2 className="text-[18px] font-semibold text-[#111418]">
          {guidance.headline}
        </h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[#525B68]">
          {guidance.summary}
        </p>

        <ul className="mt-4 space-y-2.5">
          {guidance.tips.map((tip, index) => {
            const Icon = TIP_ICONS[index % TIP_ICONS.length];
            return (
              <li
                key={tip.title}
                className="flex items-start gap-3 rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] p-3.5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#525B68] border border-[#E2E6EC]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-[15px] font-semibold text-[#111418]">
                    {tip.title}
                  </h3>
                  <p className="mt-0.5 text-[14px] leading-relaxed text-[#525B68]">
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
        className="tactile-btn flex min-h-[52px] w-full items-center justify-between rounded-2xl border border-[#E2E6EC] bg-white px-4 py-3 text-left text-[#111418] hover:border-[#CBD2DC]"
      >
        <span className="text-[14px] font-medium text-[#525B68]">
          Consultar siguiente sesión:{' '}
          <strong className="font-semibold text-[#111418]">
            {nextTrainingDay.label}
          </strong>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
      </button>
    </section>
  );
}
