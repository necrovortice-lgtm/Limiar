import React from 'react';
import { BookOpen, Check, Play, Sparkles, Terminal, X } from 'lucide-react';
import {
  LOBBY_STATIONS,
  MERCHANT_BLESSING_OFFERS,
  type LobbyStationId,
} from '../game/lobbyWorld';
import { LORE_CATALOG, getNpcDialogue, type SanctuaryNpcId } from '../game/lore';
import { MINIGAME_CATALOG, type MinigameId } from '../game/minigames';
import type { MerchantBlessingId, SaveData } from '../game/progressionTypes';

interface LobbyNpcModalProps {
  stationId: LobbyStationId;
  saveData: SaveData;
  onClose: () => void;
  onOpenArsenalTab: (subTab: 'weapons' | 'powers' | 'upgrades') => void;
  onOpenCodexTab: () => void;
  onStartMinigame: (id: MinigameId) => void;
  onBuyMerchantBlessing: (id: MerchantBlessingId, cost: number) => void;
  onBuyMerchantLore: () => void;
  onDiscoverSecretTerminal: () => void;
}

export const LobbyNpcModal: React.FC<LobbyNpcModalProps> = ({
  stationId,
  saveData,
  onClose,
  onOpenArsenalTab,
  onOpenCodexTab,
  onStartMinigame,
  onBuyMerchantBlessing,
  onBuyMerchantLore,
  onDiscoverSecretTerminal,
}) => {
  const station = LOBBY_STATIONS.find((s) => s.id === stationId);
  if (!station) return null;

  const discoveredLore = saveData.codex.discoveredLore ?? ['lore_limiar_origem'];
  const undiscoveredLoreCount = LORE_CATALOG.filter(
    (entry) => !discoveredLore.includes(entry.id)
  ).length;
  const terminalSecretFound = saveData.codex.discoveredSecrets.includes(
    'secret_santuario_antigo'
  );
  const terminalLore = LORE_CATALOG.find((l) => l.id === 'lore_santuario_secreto');

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#06090f]/82 p-3 sm:p-4 [@media(max-height:460px)]:p-2"
      role="dialog"
      aria-modal="true"
      aria-labelledby="npc-modal-title"
    >
      <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-700/90 bg-[#101824] p-4 shadow-2xl sm:p-6 [@media(max-height:460px)]:max-h-[95dvh] [@media(max-height:460px)]:p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: station.accentColor }}
            >
              Santuário do Limiar
            </div>
            <h2
              id="npc-modal-title"
              className="font-display mt-0.5 text-xl font-bold text-white [@media(max-height:460px)]:text-base"
            >
              {station.title}
            </h2>
            <p className="text-xs text-slate-400">{station.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#162131] text-slate-300 hover:text-white [@media(max-height:460px)]:h-9 [@media(max-height:460px)]:w-9"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* NPC Dialogue Box */}
        {station.npcId && (
          <div className="mt-4 rounded-lg border border-slate-800 bg-[#0b111a] p-3.5 text-sm leading-relaxed text-slate-200 [@media(max-height:460px)]:mt-2.5 [@media(max-height:460px)]:p-2.5 [@media(max-height:460px)]:text-xs">
            “{getNpcDialogue(station.npcId as SanctuaryNpcId, saveData)}”
          </div>
        )}

        {/* Blacksmith Actions */}
        {stationId === 'blacksmith' && (
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenArsenalTab('weapons');
              }}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 text-sm font-bold text-slate-950 hover:bg-amber-400"
            >
              Abrir Forja de Armas
            </button>
          </div>
        )}

        {/* Scholar Actions */}
        {stationId === 'scholar' && (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenArsenalTab('powers');
              }}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-purple-500 px-4 text-sm font-bold text-white hover:bg-purple-400"
            >
              Grimório de Poderes
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenArsenalTab('upgrades');
              }}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-sky-400/60 bg-sky-500/20 px-4 text-sm font-bold text-sky-200 hover:bg-sky-500/30"
            >
              Melhorias Permanentes
            </button>
          </div>
        )}

        {/* Chronicler Actions */}
        {stationId === 'chronicler' && (
          <div className="mt-4 space-y-3">
            <div className="font-mono-nums flex flex-wrap gap-x-4 gap-y-1 rounded-lg border border-slate-800 bg-[#0b111a] px-3.5 py-2.5 text-xs text-slate-300">
              <span>
                Crônicas: {discoveredLore.length}/{LORE_CATALOG.length}
              </span>
              <span>
                Elites Abatidos: {saveData.codex.elitesDefeated ?? 0}
              </span>
              <span>
                Desafios: {saveData.completedChallenges.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCodexTab();
              }}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 text-sm font-bold text-slate-950 hover:bg-amber-400"
            >
              <BookOpen className="h-4 w-4" />
              Abrir Códice e Crônicas
            </button>
          </div>
        )}

        {/* Merchant Vesper Shop */}
        {stationId === 'merchant' && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">
                Bênçãos de Uma Expedição
              </span>
              <span className="font-mono-nums font-bold text-cyan-300">
                Seus Fragmentos: {saveData.fragments}
              </span>
            </div>

            {saveData.activeMerchantBlessing && (
              <div className="rounded-lg border border-emerald-500/45 bg-emerald-950/35 px-3.5 py-2 text-xs font-semibold text-emerald-200">
                Bênção ativa para a próxima expedição:{' '}
                {MERCHANT_BLESSING_OFFERS.find(
                  (o) => o.id === saveData.activeMerchantBlessing
                )?.name ?? saveData.activeMerchantBlessing}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5">
              {MERCHANT_BLESSING_OFFERS.map((offer) => {
                const isSelected = saveData.activeMerchantBlessing === offer.id;
                const canBuy =
                  !saveData.activeMerchantBlessing && saveData.fragments >= offer.cost;
                return (
                  <div
                    key={offer.id}
                    className="flex flex-col justify-between gap-2.5 rounded-lg border border-slate-800 bg-[#0b111a] p-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div
                        className="text-sm font-bold"
                        style={{ color: offer.accentColor }}
                      >
                        {offer.name}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {offer.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!canBuy || isSelected}
                      onClick={() => onBuyMerchantBlessing(offer.id, offer.cost)}
                      className={`font-mono-nums min-h-[44px] shrink-0 rounded-lg px-3.5 text-xs font-bold transition-colors ${
                        isSelected
                          ? 'border border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                          : canBuy
                            ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                            : 'border border-slate-700 bg-slate-900/70 text-slate-500'
                      }`}
                    >
                      {isSelected ? 'Selada' : `${offer.cost} Frag.`}
                    </button>
                  </div>
                );
              })}

              <div className="flex flex-col justify-between gap-2.5 rounded-lg border border-slate-800 bg-[#0b111a] p-3 sm:flex-row sm:items-center">
                <div>
                  <div className="text-sm font-bold text-amber-300">
                    Decifrar Crônica Perdida
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {undiscoveredLoreCount > 0
                      ? `Revela um registro desconhecido do Códice (${undiscoveredLoreCount} restante(s)).`
                      : 'Todos os arquivos conhecidos já foram registrados no Códice.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={undiscoveredLoreCount === 0 || saveData.fragments < 15}
                  onClick={onBuyMerchantLore}
                  className={`font-mono-nums min-h-[44px] shrink-0 rounded-lg px-3.5 text-xs font-bold transition-colors ${
                    undiscoveredLoreCount === 0
                      ? 'border border-slate-800 bg-slate-900/70 text-emerald-400'
                      : saveData.fragments >= 15
                        ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                        : 'border border-slate-700 bg-slate-900/70 text-slate-500'
                  }`}
                >
                  {undiscoveredLoreCount === 0 ? 'Completo' : '15 Frag.'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Minigames Obelisk */}
        {stationId === 'minigames' && (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {MINIGAME_CATALOG.map((mg) => {
              const cleared = (saveData.minigamesCleared ?? []).includes(mg.id);
              return (
                <div
                  key={mg.id}
                  className="flex flex-col justify-between rounded-lg border border-slate-800 bg-[#0b111a] p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3
                        className="font-display text-sm font-bold"
                        style={{ color: mg.accentColor }}
                      >
                        {mg.name}
                      </h3>
                      {cleared && (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                          <Check className="h-3.5 w-3.5" />
                          Concluído
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{mg.description}</p>
                    <div className="font-mono-nums mt-2 text-[11px] text-amber-300">
                      Duração: {mg.duration}s · Prêmio:{' '}
                      {cleared ? `${mg.repeatReward} Frag.` : `${mg.firstClearReward} Frag.`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onStartMinigame(mg.id);
                    }}
                    className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-3 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Iniciar Treino
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Secret Ancient Terminal */}
        {stationId === 'secret_terminal' && (
          <div className="mt-4 space-y-3">
            <div className="rounded-lg border border-cyan-500/40 bg-[#09121d] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                <Terminal className="h-4 w-4" />
                <span>{terminalLore?.title ?? 'Registro Primordial #00-LIMIAR'}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-200">
                {terminalLore?.content}
              </p>
            </div>
            {!terminalSecretFound ? (
              <button
                type="button"
                onClick={onDiscoverSecretTerminal}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-400"
              >
                <Sparkles className="h-4 w-4" />
                Extrair Dados (+25 Fragmentos & Segredo)
              </button>
            ) : (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-3.5 py-2.5 text-center text-xs font-semibold text-emerald-300">
                Arquivo Primordial já registrado no Códice.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
