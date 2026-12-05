import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useDialogFocus } from '../hooks/useDialogFocus';
import type { OfflineCacheStatus } from '../utils/offlineCache';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PwaInstallButtonProps {
  offlineStatus: OfflineCacheStatus;
}

export function PwaInstallButton({ offlineStatus }: PwaInstallButtonProps) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    );
  });
  const [showHelpModal, setShowHelpModal] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useDialogFocus(showHelpModal, () => setShowHelpModal(false), dialogRef);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowHelpModal(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    setShowHelpModal(true);
  };

  if (isInstalled) {
    return (
      <span className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-semibold text-[#15803D]">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        App instalada
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleInstallClick()}
        aria-label="Instalar aplicación PWA"
        className="tactile-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg bg-[#111315] px-3.5 text-[13px] font-semibold text-white hover:bg-[#23262A]"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          Instalar<span className="hidden sm:inline"> app</span>
        </span>
      </button>

      {showHelpModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111315]/45 p-4 backdrop-blur-xs"
          onClick={() => setShowHelpModal(false)}
        >
          <div
            ref={dialogRef}
            tabIndex={-1}
            className="w-full max-w-md rounded-xl bg-[#F8F8F6] p-5 shadow-[var(--shadow-floating)] focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--divider-hairline)] pb-3.5">
              <div className="flex items-center gap-2.5">
                <Smartphone className="h-5 w-5 text-[var(--ink-primary)]" aria-hidden="true" />
                <div>
                  <h2
                    id="pwa-install-title"
                    className="text-[17px] font-semibold text-[var(--ink-primary)]"
                  >
                    Instalar como app PWA
                  </h2>
                  <p className="text-[13px] text-[var(--ink-secondary)]">
                    Acceso directo y uso offline en el gimnasio
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                aria-label="Cerrar instrucciones de instalación"
                className="tactile-btn btn-ghost h-11 w-11 shrink-0 text-[var(--ink-primary)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-[var(--divider-hairline)] text-[14px] leading-relaxed text-[var(--ink-secondary)]">
              <div className="pb-3.5">
                <p className="font-semibold text-[var(--ink-primary)]">
                  En iPhone o iPad desde Safari
                </p>
                <p className="mt-0.5 flex items-center gap-1.5">
                  Toca <Share className="inline h-4 w-4 text-[var(--ink-primary)]" aria-hidden="true" />{' '}
                  <strong>Compartir</strong> y elige{' '}
                  <strong>Agregar a pantalla de inicio</strong>.
                </p>
              </div>

              <div className="py-3.5">
                <p className="font-semibold text-[var(--ink-primary)]">
                  En Android / Chrome / Edge
                </p>
                <p className="mt-0.5">
                  Abre el menú del navegador y toca{' '}
                  <strong>Instalar aplicación</strong> o{' '}
                  <strong>Agregar a pantalla principal</strong>.
                </p>
              </div>

              {offlineStatus.supported && (
                <p className="pt-3 text-[13px] text-[var(--ink-secondary)]">
                  Caché offline actual:{' '}
                  <strong className="font-mono text-[var(--ink-primary)] tabular-nums">
                    {offlineStatus.cachedCount}/{offlineStatus.totalCount}
                  </strong>{' '}
                  recursos guardados.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowHelpModal(false)}
              className="tactile-btn mt-4 min-h-[46px] w-full rounded-lg bg-[#111315] text-[14px] font-semibold text-white hover:bg-[#23262A]"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
