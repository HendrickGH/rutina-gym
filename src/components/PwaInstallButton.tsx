import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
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

  useEffect(() => {
    if (!showHelpModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowHelpModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showHelpModal]);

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
      <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#16A34A]/30 bg-[#F0FDF4] px-3 text-[13px] font-semibold text-[#15803D]">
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
        className="tactile-btn inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#111418] px-2.5 text-[12px] font-semibold text-white hover:bg-[#232830] sm:px-3.5 sm:text-[13px]"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111418]/45 p-4 backdrop-blur-xs"
          onClick={() => setShowHelpModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#E2E6EC] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECEFF3] text-[#111418]">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="pwa-install-title"
                    className="text-[17px] font-semibold text-[#111418]"
                  >
                    Instalar como aplicación (PWA)
                  </h2>
                  <p className="text-[13px] text-[#525B68]">
                    Acceso directo y uso offline en el gimnasio
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                aria-label="Cerrar instrucciones de instalación"
                className="tactile-btn flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] text-[#111418]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 text-[14px] leading-relaxed text-[#525B68]">
              <div className="rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] p-3">
                <p className="font-semibold text-[#111418]">
                  En iPhone / iPad (Safari)
                </p>
                <p className="mt-0.5 flex items-center gap-1.5">
                  Toca <Share className="inline h-4 w-4 text-[#111418]" aria-hidden="true" />{' '}
                  <strong>Compartir</strong> y elige{' '}
                  <strong>Agregar a pantalla de inicio</strong>.
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E6EC] bg-[#F6F7F9] p-3">
                <p className="font-semibold text-[#111418]">
                  En Android / Chrome / Edge
                </p>
                <p className="mt-0.5">
                  Abre el menú del navegador y toca{' '}
                  <strong>Instalar aplicación</strong> o{' '}
                  <strong>Agregar a pantalla principal</strong>.
                </p>
              </div>

              {offlineStatus.supported && (
                <p className="px-1 text-[13px] text-[#525B68]">
                  Caché offline actual:{' '}
                  <strong className="font-mono text-[#111418] tabular-nums">
                    {offlineStatus.cachedCount}/{offlineStatus.totalCount}
                  </strong>{' '}
                  recursos guardados.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowHelpModal(false)}
              className="tactile-btn mt-4 min-h-[46px] w-full rounded-xl bg-[#111418] text-[14px] font-semibold text-white"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
