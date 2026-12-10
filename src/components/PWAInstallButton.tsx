import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  fullWidth?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  fullWidth = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Instalar aplicativo LIMIAR"
        title="Instalar app no dispositivo"
        className={`flex items-center justify-center gap-2 rounded-lg border border-cyan-400/55 bg-[#102033]/92 font-semibold whitespace-nowrap text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white active:scale-[0.98] ${
          fullWidth
            ? 'min-h-[48px] w-full px-4 py-2.5 text-sm'
            : compact
              ? 'h-11 px-3 text-xs'
              : 'h-11 px-3.5 text-xs sm:text-sm'
        }`}
      >
        <Download className="h-4 w-4 shrink-0 text-cyan-300" />
        <span>Instalar App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Como instalar no iPhone ou iPad"
          title="Instalar no iPhone / iPad"
          className={`flex items-center justify-center gap-2 rounded-lg border border-cyan-400/50 bg-[#102033]/92 font-semibold whitespace-nowrap text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white active:scale-[0.98] ${
            fullWidth
              ? 'min-h-[48px] w-full px-4 py-2.5 text-sm'
              : compact
                ? 'h-11 px-3 text-xs'
                : 'h-11 px-3.5 text-xs sm:text-sm'
          }`}
        >
          <Smartphone className="h-4 w-4 shrink-0 text-cyan-300" />
          <span>Instalar no iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#06090f]/85 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-heading"
          >
            <div className="max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-xl border border-cyan-500/45 bg-[#101824] p-5 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <h3
                  id="ios-install-heading"
                  className="font-display text-lg font-bold text-white"
                >
                  Instalar no iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fechar instruções"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#162131] text-slate-300 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="font-mono-nums font-bold text-cyan-300">1.</span>
                  <span>
                    Toque no botão <strong className="inline-flex items-center gap-1 text-white">Compartilhar <Share className="inline h-3.5 w-3.5 text-sky-300" /></strong> na barra do Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono-nums font-bold text-cyan-300">2.</span>
                  <span>
                    Role para baixo e toque em <strong className="text-white">Adicionar à Tela de Início</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono-nums font-bold text-cyan-300">3.</span>
                  <span>
                    Abra o <strong className="text-amber-300">LIMIAR</strong> pelo ícone instalado e gire o celular na horizontal para jogar em tela cheia.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-lg bg-amber-500 px-4 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
