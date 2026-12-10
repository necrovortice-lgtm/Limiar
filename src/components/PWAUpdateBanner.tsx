import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, WifiOff, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

interface PWAUpdateBannerProps {
  isInCombat: boolean;
}

export const PWAUpdateBanner: React.FC<PWAUpdateBannerProps> = ({
  isInCombat,
}) => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [dismissedUpdate, setDismissedUpdate] = useState(false);

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      window.setInterval(() => {
        if (navigator.onLine) {
          registration.update().catch(() => {});
        }
      }, 60 * 60 * 1000);
    },
  });

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!offlineReady) return;
    const timer = window.setTimeout(() => {
      setOfflineReady(false);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [offlineReady, setOfflineReady]);

  // Never interrupt active combat with update, offline-ready, or offline banners
  if (isInCombat) {
    return null;
  }

  const showUpdate = needRefresh && !dismissedUpdate;
  const showOfflineReady = offlineReady && !showUpdate;
  const showOffline = !isOnline;

  if (!showUpdate && !showOfflineReady && !showOffline) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-50 flex flex-col items-center gap-2 px-3 [@media(max-height:460px)]:bottom-2">
      {showUpdate && (
        <div
          role="status"
          className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-2.5 rounded-xl border border-cyan-400/60 bg-[#0d1726]/96 px-3.5 py-2.5 shadow-2xl"
        >
          <div className="min-w-0">
            <div className="text-xs font-bold text-cyan-200">
              Nova atualização do LIMIAR pronta
            </div>
            <div className="text-[11px] text-slate-300">
              Seu progresso salvo permanece intacto ao atualizar.
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateServiceWorker(true)}
              className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-cyan-500 px-3 text-xs font-bold text-slate-950 hover:bg-cyan-400"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Atualizar
            </button>
            <button
              type="button"
              onClick={() => {
                setDismissedUpdate(true);
                setNeedRefresh(false);
              }}
              aria-label="Adiar atualização"
              className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-slate-700 bg-[#152031] text-slate-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {showOfflineReady && (
        <div
          role="status"
          className="pointer-events-auto flex items-center gap-2 rounded-lg border border-emerald-400/50 bg-[#0d1f1b]/95 px-3 py-1.5 text-[11px] font-semibold text-emerald-200 shadow-lg"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <span>LIMIAR salvo localmente — pronto para jogar 100% offline.</span>
          <button
            type="button"
            onClick={() => setOfflineReady(false)}
            aria-label="Fechar aviso offline"
            className="ml-1 text-emerald-300/80 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {showOffline && (
        <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-amber-400/50 bg-[#161c26]/95 px-3 py-1.5 text-[11px] font-semibold text-amber-200 shadow-lg">
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>Modo Offline — Jogando com cache e progresso local.</span>
        </div>
      )}
    </div>
  );
};
