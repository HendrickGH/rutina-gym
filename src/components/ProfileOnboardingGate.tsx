import { ArrowRight } from 'lucide-react';
import type { ProfileId } from '../types/routine';

interface ProfileOnboardingGateProps {
  onSelectProfile: (profileId: ProfileId) => void;
}

export function ProfileOnboardingGate({
  onSelectProfile,
}: ProfileOnboardingGateProps) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-[var(--bg-canvas)] px-5 py-10 text-[var(--ink-primary)]">
      <section
        aria-labelledby="onboarding-title"
        className="w-full max-w-md"
      >
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[var(--ink-secondary)]">
          Rutina Gym · Selección de perfil
        </p>

        <h1
          id="onboarding-title"
          className="font-display mt-2 text-[48px] font-bold uppercase leading-[0.95] tracking-tight text-[var(--ink-primary)]"
        >
          ¿Quién eres?
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-[var(--ink-secondary)]">
          Elige tu perfil para este dispositivo. Esta selección queda guardada de forma permanente y carga tu rutina personal.
        </p>

        <div className="mt-8 divide-y divide-[var(--divider-hairline)] border-y border-[var(--divider-hairline)]">
          <button
            type="button"
            onClick={() => onSelectProfile('perfil-1')}
            className="tactile-btn group flex min-h-[76px] w-full items-center justify-between gap-4 py-4 text-left"
          >
            <div className="min-w-0 border-l-2 border-[#C25E00] pl-3.5">
              <span className="block text-[18px] font-semibold text-[var(--ink-primary)]">
                Hendrick
              </span>
              <span className="mt-0.5 block text-[13px] text-[var(--ink-secondary)]">
                Torso · Pierna y Core · Full Body
              </span>
            </div>
            <ArrowRight
              className="h-5 w-5 shrink-0 text-[var(--ink-secondary)] transition-transform group-hover:translate-x-0.5 group-hover:text-[#C25E00]"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onSelectProfile('perfil-2')}
            className="tactile-btn group flex min-h-[76px] w-full items-center justify-between gap-4 py-4 text-left"
          >
            <div className="min-w-0 border-l-2 border-[#0369A1] pl-3.5">
              <span className="block text-[18px] font-semibold text-[var(--ink-primary)]">
                Ariana
              </span>
              <span className="mt-0.5 block text-[13px] text-[var(--ink-secondary)]">
                Pierna A · Torso Completo · Pierna B
              </span>
            </div>
            <ArrowRight
              className="h-5 w-5 shrink-0 text-[var(--ink-secondary)] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0369A1]"
              aria-hidden="true"
            />
          </button>
        </div>
      </section>
    </main>
  );
}
