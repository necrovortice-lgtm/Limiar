import React from 'react';
import {
  ArrowRight,
  Compass,
  Crown,
  Infinity as InfinityIcon,
  Sparkles,
} from 'lucide-react';
import type { BossVictorySummary, RegionId } from '../game/progressionTypes';

interface BossVictoryModalProps {
  summary: BossVictorySummary;
  onContinueEndless: () => void;
  onProceedNextRegion: (regionId: RegionId) => void;
  onReturnToLobby: () => void;
}

function formatFightTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const BossVictoryModal: React.FC<BossVictoryModalProps> = ({
  summary,
  onContinueEndless,
  onProceedNextRegion,
  onReturnToLobby,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#05080e]/86 p-3 sm:p-6 [@media(max-height:460px)]:p-2"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-heading"
    >
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-amber-400/60 bg-[#101824] p-5 shadow-2xl sm:p-7 [@media(max-height:460px)]:max-h-[95dvh] [@media(max-height:460px)]:p-3.5">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-amber-400/50 bg-amber-500/15 text-amber-300 [@media(max-height:460px)]:h-9 [@media(max-height:460px)]:w-9">
            <Crown className="h-6 w-6 [@media(max-height:460px)]:h-5 [@media(max-height:460px)]:w-5" />
          </div>
          <div className="mt-2.5 text-xs font-semibold tracking-wider text-amber-300 [@media(max-height:460px)]:mt-1.5">
            Chefe Derrotado · {summary.difficultyName}
          </div>
          <h2
            id="victory-heading"
            className="font-display mt-1 text-2xl font-bold text-white sm:text-3xl [@media(max-height:460px)]:text-lg"
          >
            {summary.bossName}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">
            {summary.bossTitle}
          </p>
        </div>

        {/* Combat Summary Metrics */}
        <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-lg border border-slate-800 bg-[#0b1017] p-3.5 text-center">
          <div>
            <div className="text-[11px] text-slate-400">Duração da Luta</div>
            <div className="font-mono-nums mt-1 text-base font-bold text-slate-100 sm:text-lg">
              {formatFightTime(summary.fightTime)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Golpes Sofridos</div>
            <div className="font-mono-nums mt-1 text-base font-bold text-sky-300 sm:text-lg">
              {summary.hitsTaken}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Fragmentos</div>
            <div className="font-mono-nums mt-1 text-base font-bold text-cyan-300 sm:text-lg">
              +{summary.fragmentsGained}
            </div>
          </div>
        </div>

        {(typeof summary.totalDamageDealt === 'number' ||
          typeof summary.damageTaken === 'number') && (
          <div className="mt-2.5 grid grid-cols-2 gap-2.5 rounded-lg border border-slate-800/80 bg-[#0b1017] px-3.5 py-2.5 text-center text-xs">
            <div>
              <div className="text-[11px] text-slate-400">Dano Total na Partida</div>
              <div className="font-mono-nums mt-0.5 text-sm font-bold text-amber-300">
                {Math.round(summary.totalDamageDealt ?? 0).toLocaleString('pt-BR')}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Dano Sofrido</div>
              <div className="font-mono-nums mt-0.5 text-sm font-bold text-rose-300">
                {Math.round(summary.damageTaken ?? 0).toLocaleString('pt-BR')}
              </div>
            </div>
            {(summary.topWeaponName || summary.topPowerName) && (
              <div className="col-span-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-slate-800/80 pt-2 text-[11px] text-slate-300">
                {summary.topWeaponName && (
                  <span>
                    Arma Destaque:{' '}
                    <strong className="text-sky-300">{summary.topWeaponName}</strong>
                  </span>
                )}
                {summary.topPowerName && (
                  <span>
                    Poder Destaque:{' '}
                    <strong className="text-purple-300">{summary.topPowerName}</strong>
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {!summary.unlockedRegionId && (
          <div className="mt-3.5 rounded-lg border border-amber-400/60 bg-amber-500/12 px-4 py-3 text-center">
            <div className="font-display text-sm font-bold text-amber-200">
              Jornada 1.0 Concluída!
            </div>
            <p className="mt-1 text-xs text-slate-200">
              Você derrotou o Guardião final das regiões conhecidas. Continue no Modo Infinito ou retorne ao Santuário para receber seu Selo da Sentinela 1.0.
            </p>
          </div>
        )}

        {/* Rewards & Unlocks Breakdown */}
        <div className="mt-4 space-y-2.5 rounded-lg border border-slate-800/90 bg-[#0b1420] p-4">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-amber-300">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>Recompensas do Guardião</span>
          </div>

          {summary.rewards.length > 0 ? (
            <ul className="space-y-1.5 border-t border-slate-800/80 pt-2.5">
              {summary.rewards.map((item, idx) => (
                <li
                  key={`${item.label}-${idx}`}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium" style={{ color: item.accentColor }}>
                    {item.label}
                  </span>
                  <span className="font-mono-nums shrink-0 text-[11px] text-slate-400">
                    {item.category === 'guaranteed'
                      ? 'Garantido'
                      : item.category === 'unlock'
                        ? 'Desbloqueio'
                        : 'Espólio'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="border-t border-slate-800/80 pt-2 text-xs text-slate-300">
              +{summary.fragmentsGained} Fragmentos adicionados ao Arsenal.
            </div>
          )}

          {summary.unlockedRegionId && summary.unlockedRegionName && (
            <div className="border-t border-emerald-500/30 pt-2.5 text-xs font-semibold text-emerald-300">
              Nova Região Aberta: {summary.unlockedRegionName}
            </div>
          )}
        </div>

        {/* Post-Boss Choices */}
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onContinueEndless}
            className="font-display flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-cyan-400/60 bg-cyan-500/20 px-4 py-2.5 text-sm font-bold text-cyan-100 transition-colors hover:bg-cyan-500/30 active:scale-[0.98] sm:text-base"
          >
            <InfinityIcon className="h-5 w-5 shrink-0 text-cyan-300" />
            Continuar Expedição (Modo Infinito)
          </button>

          {summary.unlockedRegionId && summary.unlockedRegionName && (
            <button
              type="button"
              onClick={() => onProceedNextRegion(summary.unlockedRegionId!)}
              className="font-display flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 active:scale-[0.98] sm:text-base"
            >
              <ArrowRight className="h-5 w-5 shrink-0" />
              Avançar para {summary.unlockedRegionName}
            </button>
          )}

          <button
            type="button"
            onClick={onReturnToLobby}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#152030] px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:text-white active:scale-[0.98]"
          >
            <Compass className="h-4 w-4 shrink-0" />
            Retornar ao Lobby
          </button>
        </div>
      </div>
    </div>
  );
};
