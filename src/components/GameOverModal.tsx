import React from 'react';
import {
  Compass,
  Infinity as InfinityIcon,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { HUDState } from '../game/types';

interface GameOverModalProps {
  hud: HUDState;
  onRestartExpedition: () => void;
  onReturnToLobby: () => void;
}

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatDamage(amount: number): string {
  return Math.max(0, Math.round(amount)).toLocaleString('pt-BR');
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  hud,
  onRestartExpedition,
  onReturnToLobby,
}) => {
  const reward = hud.runReward;
  const endless = reward?.endlessSummary ?? null;
  const isEndless = hud.endlessMode || Boolean(endless);

  const endlessTime =
    endless?.endlessElapsedTime ?? hud.endless?.elapsedTime ?? hud.elapsedTime;
  const totalTime = endless?.totalElapsedTime ?? hud.elapsedTime;
  const finalLevel = endless?.finalLevel ?? hud.level;
  const totalKills = endless?.totalKills ?? hud.kills;
  const endlessBosses =
    endless?.endlessBossesDefeated ?? hud.endless?.bossesDefeated ?? 0;
  const maxBossStreak =
    endless?.maxBossStreak ?? hud.endless?.maxBossStreak ?? 0;
  const regionName = endless?.regionName ?? hud.regionName;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#06090f]/86 p-3 sm:p-5 [@media(max-height:460px)]:p-2"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-heading"
    >
      <div
        className={`max-h-[92dvh] w-full overflow-y-auto rounded-xl border bg-[#101824] p-5 shadow-2xl sm:p-7 [@media(max-height:460px)]:max-h-[95dvh] [@media(max-height:460px)]:p-3.5 ${
          isEndless
            ? 'max-w-lg border-cyan-500/60'
            : 'max-w-lg border-rose-900/70'
        }`}
      >
        <div className="text-center">
          <div
            className={`flex items-center justify-center gap-1.5 text-xs font-semibold tracking-wider ${
              isEndless ? 'text-cyan-300' : 'text-rose-400'
            }`}
          >
            {isEndless && <InfinityIcon className="h-4 w-4 shrink-0" />}
            <span>
              {isEndless ? 'Modo Infinito Encerrado' : 'Sentinela Abatida'}
            </span>
          </div>
          <h2
            id="gameover-heading"
            className="font-display mt-1 text-2xl font-bold text-white sm:text-3xl [@media(max-height:460px)]:text-lg"
          >
            {isEndless ? 'Resultado da Sobrevivência' : 'Fim da Expedição'}
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            {hud.characterName} · <strong className="text-amber-200">{regionName}</strong>
            {isEndless && endless ? ` · Estágio ${endless.endlessStageReached}` : ` · ${hud.difficultyName}`}
          </p>
        </div>

        {isEndless ? (
          <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-lg border border-slate-800 bg-[#0b1017] p-3.5 text-center sm:grid-cols-3">
            <div>
              <div className="text-[11px] text-slate-400">Tempo no Infinito</div>
              <div className="font-mono-nums mt-0.5 text-base font-bold text-cyan-300 sm:text-lg">
                {formatTime(endlessTime)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Tempo Total</div>
              <div className="font-mono-nums mt-0.5 text-base font-bold text-slate-100 sm:text-lg">
                {formatTime(totalTime)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Nível Final</div>
              <div className="font-mono-nums mt-0.5 text-base font-bold text-sky-300 sm:text-lg">
                {finalLevel}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">
                Inimigos Derrotados
              </div>
              <div className="font-mono-nums mt-0.5 text-base font-bold text-amber-300 sm:text-lg">
                {totalKills}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Bosses (Infinito)</div>
              <div className="font-mono-nums mt-0.5 text-base font-bold text-rose-300 sm:text-lg">
                {endlessBosses}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Maior Sequência</div>
              <div className="font-mono-nums mt-0.5 text-base font-bold text-emerald-300 sm:text-lg">
                {maxBossStreak}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-lg border border-slate-800 bg-[#0b1017] p-3.5 text-center">
            <div>
              <div className="text-[11px] text-slate-400">Sobrevivência</div>
              <div className="font-mono-nums mt-0.5 text-base font-bold text-slate-100 sm:text-lg">
                {formatTime(hud.elapsedTime)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Derrotados</div>
              <div className="font-mono-nums mt-0.5 text-base font-bold text-amber-300 sm:text-lg">
                {hud.kills}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Nível Alcançado</div>
              <div className="font-mono-nums mt-0.5 text-base font-bold text-sky-300 sm:text-lg">
                {hud.level}
              </div>
            </div>
          </div>
        )}

        {/* Real Combat Damage Highlights */}
        <div className="mt-3 rounded-lg border border-slate-800 bg-[#0b1017] p-3.5">
          <div className="grid grid-cols-2 gap-2.5 text-center">
            <div className="rounded-md border border-slate-800/80 bg-[#0e1522] px-2.5 py-2">
              <div className="text-[11px] text-slate-400">Dano Total Causado</div>
              <div className="font-mono-nums mt-0.5 text-base font-bold text-amber-300">
                {formatDamage(hud.totalDamageDealt)}
              </div>
            </div>
            <div className="rounded-md border border-slate-800/80 bg-[#0e1522] px-2.5 py-2">
              <div className="text-[11px] text-slate-400">Dano Sofrido</div>
              <div className="font-mono-nums mt-0.5 text-base font-bold text-rose-300">
                {formatDamage(hud.damageTaken)}
              </div>
            </div>
          </div>

          <div className="mt-2.5 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
            <div className="flex items-center justify-between gap-2 rounded-md border border-slate-800/80 bg-[#0e1522] px-3 py-2">
              <div className="min-w-0">
                <div className="text-[10px] text-slate-400">Maior Dano (Arma)</div>
                <div className="truncate font-semibold text-slate-100">
                  {hud.topWeaponName ?? 'Nenhuma'}
                </div>
              </div>
              <span className="font-mono-nums shrink-0 font-bold text-sky-300">
                {hud.topWeaponDamage > 0 ? formatDamage(hud.topWeaponDamage) : '—'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-md border border-slate-800/80 bg-[#0e1522] px-3 py-2">
              <div className="min-w-0">
                <div className="text-[10px] text-slate-400">Maior Dano (Poder)</div>
                <div className="truncate font-semibold text-slate-100">
                  {hud.topPowerName ?? 'Nenhum'}
                </div>
              </div>
              <span className="font-mono-nums shrink-0 font-bold text-purple-300">
                {hud.topPowerDamage > 0 ? formatDamage(hud.topPowerDamage) : '—'}
              </span>
            </div>
          </div>
        </div>

        {isEndless && endless && (
          <div className="mt-3.5 rounded-lg border border-amber-500/35 bg-[#0e1522] p-3.5">
            <div className="flex items-center justify-between text-xs font-bold text-amber-300">
              <span className="flex items-center gap-1.5">
                <Trophy className="h-4 w-4 shrink-0" />
                Recordes Pessoais (Infinito)
              </span>
              {(endless.isNewBestEndlessTime ||
                endless.isNewBestEndlessBosses ||
                endless.isNewBestEndlessKills) && (
                <span className="text-[11px] font-bold text-emerald-300">
                  Novo Recorde
                </span>
              )}
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2 text-center text-xs">
              <div>
                <div className="text-[11px] text-slate-400">Melhor Tempo</div>
                <div className="font-mono-nums mt-0.5 font-bold text-slate-100">
                  {formatTime(endless.personalBestTime)}
                </div>
                {endless.isNewBestEndlessTime && (
                  <div className="text-[10px] font-bold text-emerald-300">
                    Superado
                  </div>
                )}
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Mais Bosses</div>
                <div className="font-mono-nums mt-0.5 font-bold text-rose-300">
                  {endless.personalBestBosses}
                </div>
                {endless.isNewBestEndlessBosses && (
                  <div className="text-[10px] font-bold text-emerald-300">
                    Superado
                  </div>
                )}
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Mais Abates</div>
                <div className="font-mono-nums mt-0.5 font-bold text-amber-300">
                  {endless.personalBestKills}
                </div>
                {endless.isNewBestEndlessKills && (
                  <div className="text-[10px] font-bold text-emerald-300">
                    Superado
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {reward && (
          <div className="mt-3.5 max-h-[38dvh] space-y-3 overflow-y-auto rounded-lg border border-cyan-900/70 bg-[#0b1420] p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-semibold text-cyan-200">
                <Sparkles className="h-4 w-4 text-cyan-400" />
                Fragmentos Coletados
              </span>
              <span className="font-mono-nums text-xl font-bold text-cyan-300">
                +{reward.totalFragments + (reward.challengeFragments || 0)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-slate-800/90 pt-2.5 text-center text-xs sm:grid-cols-4">
              <div>
                <div className="text-slate-400">Tempo</div>
                <div className="font-mono-nums font-semibold text-slate-200">
                  +{reward.timeFragments}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Abates</div>
                <div className="font-mono-nums font-semibold text-slate-200">
                  +{reward.killFragments}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Energia XP</div>
                <div className="font-mono-nums font-semibold text-slate-200">
                  +{reward.xpFragments}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Chefe / Fases</div>
                <div className="font-mono-nums font-semibold text-amber-300">
                  +{reward.bossFragments + (reward.bossPhaseFragments || 0)}
                </div>
              </div>
            </div>

            {reward.bossPhaseCountCleared > 0 && (
              <div className="flex items-center justify-between border-t border-slate-800/80 pt-2 text-xs">
                <span className="text-sky-300">
                  Fases de Chefe Superadas ({reward.bossPhaseCountCleared})
                </span>
                <span className="font-mono-nums font-bold text-sky-300">
                  +{reward.bossPhaseFragments} Frag.
                </span>
              </div>
            )}

            {reward.challengeFragments > 0 && (
              <div className="flex items-center justify-between border-t border-slate-800/80 pt-2 text-xs">
                <span className="text-emerald-300">
                  Bônus de Desafios & Segredos
                </span>
                <span className="font-mono-nums font-bold text-emerald-300">
                  +{reward.challengeFragments} Frag.
                </span>
              </div>
            )}

            {(reward.regionMultiplier > 1 || reward.difficultyMult > 1) && (
              <div className="text-center text-[11px] text-cyan-300/90">
                Região: {reward.regionMultiplier.toFixed(2)}x · Dificuldade:{' '}
                {reward.difficultyMult.toFixed(2)}x
              </div>
            )}

            {(reward.bossDefeatedName || reward.unlockedRegionName) && (
              <div className="space-y-1 border-t border-slate-800/90 pt-2.5 text-center text-xs">
                {reward.bossDefeatedName && (
                  <div className="font-semibold text-amber-300">
                    Chefe Derrotado: {reward.bossDefeatedName}
                  </div>
                )}
                {reward.unlockedRegionName && (
                  <div className="font-semibold text-emerald-300">
                    Nova Região Desbloqueada: {reward.unlockedRegionName}
                  </div>
                )}
              </div>
            )}

            {reward.newlyUnlockedNames && reward.newlyUnlockedNames.length > 0 && (
              <div className="space-y-1 border-t border-slate-800/90 pt-2.5 text-xs">
                <div className="font-semibold text-amber-300">
                  Novos Desbloqueios
                </div>
                <ul className="space-y-0.5 text-[11px] text-slate-200">
                  {reward.newlyUnlockedNames.map((entry) => (
                    <li key={entry}>· {entry}</li>
                  ))}
                </ul>
              </div>
            )}

            {!isEndless && (reward.isNewBestTime || reward.isNewBestKills) && (
              <div className="flex flex-wrap items-center justify-center gap-2 border-t border-slate-800/80 pt-2 text-xs font-semibold text-amber-300">
                <Trophy className="h-3.5 w-3.5" />
                {reward.isNewBestTime && <span>Novo Recorde de Tempo</span>}
                {reward.isNewBestTime && reward.isNewBestKills && (
                  <span className="text-slate-500">·</span>
                )}
                {reward.isNewBestKills && <span>Novo Recorde de Abates</span>}
              </div>
            )}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5 [@media(max-height:460px)]:mt-3 [@media(max-height:460px)]:flex-row [@media(max-height:460px)]:gap-2">
          <button
            type="button"
            onClick={onRestartExpedition}
            className="font-display flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-3 text-sm font-bold whitespace-nowrap text-slate-950 transition-colors hover:bg-amber-400 active:scale-[0.98] sm:text-base [@media(max-height:460px)]:min-h-[42px] [@media(max-height:460px)]:py-2"
          >
            <RotateCcw className="h-4 w-4 shrink-0" />
            Iniciar Nova Expedição
          </button>

          <button
            type="button"
            onClick={onReturnToLobby}
            className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#152030] px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-slate-200 transition-colors hover:border-slate-500 hover:text-white active:scale-[0.98] [@media(max-height:460px)]:min-h-[42px] [@media(max-height:460px)]:py-2"
          >
            <Compass className="h-4 w-4 shrink-0" />
            Retornar ao Santuário
          </button>
        </div>
      </div>
    </div>
  );
};
