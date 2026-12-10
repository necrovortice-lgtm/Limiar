import React from 'react';
import {
  Compass,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ScreenOrientationButton } from './ScreenOrientationButton';

interface PauseModalProps {
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
  autoPaused?: boolean;
  endlessMode?: boolean;
  runLevel?: number;
  pendingFragments?: number;
  pendingCharacterXp?: number;
  onResume: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onChangeMusicVolume: (volume: number) => void;
  onChangeSfxVolume: (volume: number) => void;
  onReturnToLobby: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  muted,
  musicVolume,
  sfxVolume,
  autoPaused = false,
  endlessMode = false,
  runLevel = 1,
  pendingFragments = 0,
  pendingCharacterXp = 0,
  onResume,
  onRestart,
  onToggleMute,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onReturnToLobby,
}) => {
  const musicPct = Math.round((musicVolume ?? 0.45) * 100);
  const sfxPct = Math.round((sfxVolume ?? 0.85) * 100);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#06090f]/82 p-3 sm:p-4 [@media(max-height:460px)]:p-2"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-heading"
    >
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-xl border border-slate-700/90 bg-[#101824] p-5 shadow-2xl [@media(max-height:460px)]:max-h-[95dvh] [@media(max-height:460px)]:p-3.5">
        <h2
          id="pause-heading"
          className="font-display text-center text-2xl font-bold text-white [@media(max-height:460px)]:text-lg"
        >
          Partida Pausada
        </h2>

        {autoPaused && (
          <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-amber-400/45 bg-amber-950/35 px-3 py-2 text-xs text-amber-200 [@media(max-height:460px)]:mt-1.5 [@media(max-height:460px)]:py-1.5 [@media(max-height:460px)]:text-[11px]">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-300" />
            <span>
              Pausado automaticamente ao sair da tela. Toque em <strong>Continuar</strong> quando estiver pronto.
            </span>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-2.5 [@media(max-height:460px)]:mt-2.5 [@media(max-height:460px)]:gap-2">
          <button
            type="button"
            onClick={onResume}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 font-display text-base font-bold text-slate-950 transition-colors hover:bg-amber-400 active:scale-[0.98] [@media(max-height:460px)]:min-h-[42px] [@media(max-height:460px)]:text-sm"
          >
            <Play className="h-4 w-4 fill-current" />
            Continuar
          </button>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 [@media(max-height:460px)]:grid-cols-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#162131] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-sky-400/60 hover:text-white [@media(max-height:460px)]:min-h-[40px]"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              {muted ? 'Som: Desativado' : 'Som: Ativado'}
            </button>

            <ScreenOrientationButton fullWidth />
          </div>

          <div className="rounded-lg border border-slate-700 bg-[#162131] px-3.5 py-2.5 [@media(max-height:460px)]:grid [@media(max-height:460px)]:grid-cols-2 [@media(max-height:460px)]:gap-3 [@media(max-height:460px)]:py-2">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-200">
                <span>Música</span>
                <span className="font-mono-nums font-bold text-sky-300">{musicPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={musicPct}
                onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                aria-label="Volume da Música"
                className="mt-1.5 h-2 w-full cursor-pointer accent-sky-400"
              />
            </div>

            <div className="mt-2.5 [@media(max-height:460px)]:mt-0">
              <div className="flex items-center justify-between text-xs text-slate-200">
                <span>Efeitos</span>
                <span className="font-mono-nums font-bold text-amber-300">{sfxPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={sfxPct}
                onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
                aria-label="Volume dos Efeitos"
                className="mt-1.5 h-2 w-full cursor-pointer accent-amber-400"
              />
            </div>
          </div>

          {(pendingFragments > 0 || pendingCharacterXp > 0) && (
            <div className="rounded-lg border border-cyan-500/35 bg-[#0b1422] px-3.5 py-2 text-xs">
              <div className="flex items-center justify-between gap-2 font-semibold text-cyan-200">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                  Ganhos preservados ao voltar
                </span>
                <span className="font-mono-nums text-[11px] text-amber-300">
                  {endlessMode ? 'Infinito' : `Nível ${runLevel}`}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-slate-300">
                <span>
                  Pedras:{' '}
                  <strong className="font-mono-nums text-cyan-300">
                    +{pendingFragments} Frag.
                  </strong>
                </span>
                <span>
                  Personagem:{' '}
                  <strong className="font-mono-nums text-sky-300">
                    +{pendingCharacterXp} XP
                  </strong>
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 [@media(max-height:460px)]:grid-cols-2">
            <button
              type="button"
              onClick={onRestart}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#162131] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-400/60 hover:text-white [@media(max-height:460px)]:min-h-[40px]"
            >
              <RotateCcw className="h-4 w-4 shrink-0" />
              Reiniciar Partida
            </button>

            <button
              type="button"
              onClick={onReturnToLobby}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-cyan-500/45 bg-[#122033] px-3 py-2 text-xs font-semibold text-cyan-100 transition-colors hover:border-cyan-400 hover:bg-cyan-500/20 [@media(max-height:460px)]:min-h-[40px]"
            >
              <Compass className="h-4 w-4 shrink-0 text-cyan-300" />
              Lobby (Manter Ganhos)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

