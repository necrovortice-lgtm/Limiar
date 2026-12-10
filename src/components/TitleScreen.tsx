import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { ScreenOrientationButton } from './ScreenOrientationButton';

interface TitleScreenProps {
  muted: boolean;
  onStart: () => void;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  muted,
  onStart,
  onToggleMute,
}) => {
  return (
    <div className="safe-inset-hud fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto bg-gradient-to-b from-[#070b10]/70 via-[#070b10]/45 to-[#070b10]/85 p-5 sm:p-8 [@media(max-height:460px)]:p-3">
      {/* Top right orientation, install & audio controls */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <PWAInstallButton compact />
        <ScreenOrientationButton compact />
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Ativar som' : 'Silenciar som'}
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-700/80 bg-[#101824]/90 text-slate-200 transition-colors hover:border-sky-400/60 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      {/* Center Hero Title Lockup */}
      <div className="mx-auto my-auto flex w-full max-w-2xl flex-col items-center py-2 text-center [@media(max-height:460px)]:py-1">
        {/* Bespoke Techno-Fantasy Emblem + Title Lockup */}
        <svg
          viewBox="0 0 420 118"
          className="mb-3 w-full max-w-[360px] sm:max-w-[420px] [@media(max-height:460px)]:mb-1 [@media(max-height:460px)]:max-w-[230px]"
          role="img"
          aria-label="LIMIAR: Arena de Sobrevivência"
        >
          <defs>
            <linearGradient id="limiarGold" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id="limiarCyan" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="50%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>

          {/* Geometric arcane-tech crest */}
          <polygon
            points="210,4 224,18 210,32 196,18"
            fill="#0b1017"
            stroke="#38bdf8"
            strokeWidth="2"
          />
          <rect x="206" y="14" width="8" height="8" fill="#fbbf24" />
          <line x1="74" y1="18" x2="184" y2="18" stroke="url(#limiarCyan)" strokeWidth="2" strokeOpacity="0.6" />
          <line x1="236" y1="18" x2="346" y2="18" stroke="url(#limiarCyan)" strokeWidth="2" strokeOpacity="0.6" />

          {/* Main Title */}
          <text
            x="210"
            y="84"
            textAnchor="middle"
            fill="url(#limiarGold)"
            stroke="#090d14"
            strokeWidth="5"
            paintOrder="stroke"
            style={{
              fontFamily: 'Chakra Petch, sans-serif',
              fontSize: '62px',
              fontWeight: 700,
              letterSpacing: '0.16em',
            }}
          >
            LIMIAR
          </text>

          {/* Bottom divider */}
          <line x1="90" y1="102" x2="330" y2="102" stroke="#334155" strokeWidth="1.5" />
          <rect x="204" y="99" width="12" height="6" fill="#38bdf8" />
        </svg>

        <h1 className="font-display text-lg font-semibold tracking-wider text-sky-200 sm:text-xl [@media(max-height:460px)]:text-sm">
          Arena de Sobrevivência
        </h1>

        <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300 sm:text-base [@media(max-height:460px)]:mt-1.5 [@media(max-height:460px)]:text-xs">
          Resista às hordas corrompidas entre ruínas antigas, colete cristais de energia e evolua seu equipamento em combate.
        </p>

        <button
          type="button"
          onClick={onStart}
          className="font-display mt-8 inline-flex min-h-[52px] items-center justify-center rounded-lg border border-amber-300/60 bg-amber-500 px-8 py-3 text-base font-bold tracking-wide text-slate-950 shadow-lg transition-transform duration-150 hover:bg-amber-400 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 [@media(max-height:460px)]:mt-3 [@media(max-height:460px)]:min-h-[44px] [@media(max-height:460px)]:px-6 [@media(max-height:460px)]:py-2 [@media(max-height:460px)]:text-sm"
        >
          Entrar no Santuário
        </button>
      </div>

      {/* Single flat control hint line */}
      <div className="mx-auto max-w-2xl pb-1 text-center text-xs text-slate-300/85 sm:text-sm [@media(max-height:460px)]:text-[11px]">
        <span>Mover: WASD / Setas ou Joystick</span>
        <span className="mx-2 text-slate-500" aria-hidden="true">·</span>
        <span>Arma: Disparo Automático</span>
        <span className="mx-2 text-slate-500" aria-hidden="true">·</span>
        <span>Poderes Elementais: Q / Espaço e E</span>
        <span className="mx-2 text-slate-500" aria-hidden="true">·</span>
        <span>Pausar: Esc</span>
      </div>
    </div>
  );
};
