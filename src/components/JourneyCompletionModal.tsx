import React from 'react';
import { Award, CheckCircle2, Crown, Infinity as InfinityIcon, Sparkles, X } from 'lucide-react';
import { ELEMENT_CATALOG } from '../game/elements';
import type { CharacterProfile, SaveData } from '../game/progressionTypes';
import { CHALLENGE_CATALOG } from '../game/unlocks';

interface JourneyCompletionModalProps {
  activeCharacter: CharacterProfile;
  saveData: SaveData;
  firstTimeRewarded: boolean;
  onClose: () => void;
}

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const JourneyCompletionModal: React.FC<JourneyCompletionModalProps> = ({
  activeCharacter,
  saveData,
  firstTimeRewarded,
  onClose,
}) => {
  const elem = ELEMENT_CATALOG[activeCharacter.element];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#05080f]/86 p-3 sm:p-5 [@media(max-height:460px)]:p-2"
      role="dialog"
      aria-modal="true"
      aria-labelledby="journey-heading"
    >
      <div className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-xl border border-amber-400/70 bg-[#101824] p-5 shadow-2xl sm:p-7 [@media(max-height:460px)]:max-h-[95dvh] [@media(max-height:460px)]:p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-400/60 bg-amber-500/15 text-amber-300 [@media(max-height:460px)]:h-9 [@media(max-height:460px)]:w-9">
              <Crown className="h-6 w-6 [@media(max-height:460px)]:h-5 [@media(max-height:460px)]:w-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold tracking-wider text-amber-300 uppercase">
                Selo da Sentinela · LIMIAR 1.0
              </div>
              <h2
                id="journey-heading"
                className="font-display text-xl font-bold text-white sm:text-2xl [@media(max-height:460px)]:text-base"
              >
                Jornada Principal Concluída
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar resumo da jornada"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#162131] text-slate-300 hover:text-white [@media(max-height:460px)]:h-9 [@media(max-height:460px)]:w-9"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Active Character Identity */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0b1017] px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-white">
              {activeCharacter.name}
            </span>
            <span className="font-mono-nums font-bold text-amber-300">
              Nv.{activeCharacter.characterLevel}
            </span>
            <span
              className="rounded border px-1.5 py-0.5 text-[10px] font-bold"
              style={{ borderColor: `${elem.color}65`, color: elem.color }}
            >
              {elem.name}
            </span>
          </div>
          <span className="flex items-center gap-1 font-semibold text-emerald-300">
            <Award className="h-4 w-4" />
            Selo da Sentinela 1.0
          </span>
        </div>

        {/* First-time Reward Banner */}
        <div className="mt-3 rounded-lg border border-cyan-500/45 bg-cyan-500/10 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-bold text-cyan-200 sm:text-sm">
              <Sparkles className="h-4 w-4 shrink-0 text-cyan-300" />
              {firstTimeRewarded
                ? 'Recompensa de Conclusão Concedida'
                : 'Marco da Sentinela Registrado'}
            </span>
            <span className="font-mono-nums text-sm font-bold text-cyan-300">
              {firstTimeRewarded ? '+150 Frag.' : '6/6 Guardiões'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-300">
            Todas as 6 Regiões do Limiar foram abertas e todos os Guardiões foram derrotados por este personagem.
          </p>
        </div>

        {/* Progress Milestones */}
        <div className="mt-3.5 grid grid-cols-2 gap-2.5 text-center sm:grid-cols-4">
          <div className="rounded-lg border border-slate-800 bg-[#0b1017] p-2.5">
            <div className="text-[11px] text-slate-400">Regiões</div>
            <div className="font-mono-nums mt-0.5 text-base font-bold text-emerald-300">
              {saveData.unlockedRegions.length}/6
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0b1017] p-2.5">
            <div className="text-[11px] text-slate-400">Chefes</div>
            <div className="font-mono-nums mt-0.5 text-base font-bold text-amber-300">
              {saveData.defeatedBosses.length}/6
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0b1017] p-2.5">
            <div className="text-[11px] text-slate-400">Desafios</div>
            <div className="font-mono-nums mt-0.5 text-base font-bold text-sky-300">
              {saveData.completedChallenges.length}/{CHALLENGE_CATALOG.length}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0b1017] p-2.5">
            <div className="text-[11px] text-slate-400">Partidas</div>
            <div className="font-mono-nums mt-0.5 text-base font-bold text-slate-100">
              {saveData.records.totalRuns}
            </div>
          </div>
        </div>

        {/* Lifetime Combat Records */}
        <div className="mt-3 grid grid-cols-2 gap-2.5 rounded-lg border border-slate-800 bg-[#0b1017] p-3.5 text-xs sm:grid-cols-4">
          <div>
            <div className="text-[11px] text-slate-400">Dano Total</div>
            <div className="font-mono-nums mt-0.5 font-bold text-amber-300">
              {(saveData.records.totalDamageDealt ?? 0).toLocaleString('pt-BR')}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Inimigos Abatidos</div>
            <div className="font-mono-nums mt-0.5 font-bold text-slate-100">
              {saveData.records.totalKills.toLocaleString('pt-BR')}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Melhor Tempo</div>
            <div className="font-mono-nums mt-0.5 font-bold text-sky-300">
              {formatTime(saveData.records.bestTime)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Infinito Recorde</div>
            <div className="font-mono-nums mt-0.5 font-bold text-cyan-300">
              {formatTime(saveData.records.endlessBestTime ?? 0)}
            </div>
          </div>
        </div>

        {/* Open-World Continuation Confirmation */}
        <div className="mt-3.5 flex items-start gap-2.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-slate-200">
          <InfinityIcon className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
          <div>
            <strong className="text-emerald-200">A jornada continua livremente:</strong>{' '}
            o Modo Infinito, todas as 6 regiões em qualquer dificuldade, o Codex, o Arsenal e a criação de novos personagens permanecem totalmente abertos.
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="font-display mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 active:scale-[0.98]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Continuar no Santuário
        </button>
      </div>
    </div>
  );
};
