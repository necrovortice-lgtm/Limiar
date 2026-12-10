import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  BookOpen,
  Check,
  Compass,
  Gamepad2,
  HelpCircle,
  Lock,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { BOSS_CATALOG } from '../game/bosses';
import {
  POWER_UNLOCK_COSTS,
  getPowerBaseUpgradeCost,
} from '../game/contentRegistry';
import {
  ALL_DIFFICULTY_IDS,
  DIFFICULTY_CATALOG,
} from '../game/difficulty';
import {
  CIRCLE_COLORS,
  ELEMENT_CATALOG,
  computePowerAffinityBonus,
  computeWeaponAffinityBonus,
  type SelectableElementId,
} from '../game/elements';
import type { LobbyStationId } from '../game/lobbyWorld';
import {
  ALL_PERMANENT_STAT_IDS,
  PERMANENT_STATS_CATALOG,
  computePlayerMetaStats,
  getPermanentStatCost,
} from '../game/metaUpgrades';
import type { MinigameId } from '../game/minigames';
import { ALL_POWER_IDS, POWER_CATALOG } from '../game/powers';
import type {
  CharacterProfile,
  CharacterStore,
  DifficultyId,
  JoystickSizeOption,
  MerchantBlessingId,
  PermanentStatId,
  RegionId,
  SaveData,
  WeaponId,
} from '../game/progressionTypes';
import { ALL_REGION_IDS, REGION_CATALOG } from '../game/regions';
import { SYNERGY_REGISTRY } from '../game/synergies';
import type { HUDState, PowerId } from '../game/types';
import {
  ALL_WEAPON_IDS,
  WEAPON_CATALOG,
  computeWeaponStats,
  getEquipSlotUnlockCost,
  getWeaponUpgradeCost,
} from '../game/weapons';
import { PowerIcon, StatIcon, WeaponIcon } from './ItemIcons';
import { LobbyCharactersTab } from './LobbyCharactersTab';
import { LobbyCodexTab } from './LobbyCodexTab';
import { LobbyNpcModal } from './LobbyNpcModal';
import { PWAInstallButton } from './PWAInstallButton';
import { ScreenOrientationButton } from './ScreenOrientationButton';
import { VirtualJoystick } from './VirtualJoystick';

type LobbyTab = 'sanctuary' | 'characters' | 'arsenal' | 'codex';
type ArsenalSubTab = 'weapons' | 'powers' | 'upgrades';

interface LobbyScreenProps {
  characterStore: CharacterStore;
  activeCharacter: CharacterProfile;
  saveData: SaveData;
  hud: HUDState;
  joystickSize?: JoystickSizeOption;
  joystickSensitivity?: number;
  settingsOpen: boolean;
  externalModalOpen?: boolean;
  activeNpcStation: LobbyStationId | null;
  onSetActiveNpcStation: (station: LobbyStationId | null) => void;
  onSelectCharacter: (id: string) => void;
  onCreateCharacter: (name: string, element: SelectableElementId) => void;
  onRenameCharacter: (
    id: string,
    newName: string
  ) => { ok: true } | { ok: false; error: string };
  onDeleteCharacter: (id: string) => void;
  onJoystickMove: (nx: number, ny: number) => void;
  onLobbyMovementEnabledChange: (enabled: boolean) => void;
  onStartMinigame: (id: MinigameId) => void;
  onExitMinigame: () => void;
  onBuyMerchantBlessing: (id: MerchantBlessingId, cost: number) => void;
  onBuyMerchantLore: () => void;
  onDiscoverSecretTerminal: () => void;
  onEnterPortal: () => void;
  onSelectRegion: (id: RegionId) => void;
  onSelectDifficulty: (id: DifficultyId) => void;
  onUnlockWeapon: (id: WeaponId) => void;
  onUpgradeWeapon: (id: WeaponId) => void;
  onToggleEquipWeapon: (id: WeaponId) => void;
  onUnlockEquipSlot: () => void;
  onUpgradeStat: (id: PermanentStatId) => void;
  onUnlockPower: (id: PowerId) => void;
  onUpgradePowerBase: (id: PowerId) => void;
  onOpenSettings: () => void;
  onOpenTutorial: () => void;
  onOpenJourneySummary: () => void;
}

function formatBestTime(seconds: number): string {
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  characterStore,
  activeCharacter,
  saveData,
  hud,
  joystickSize = 'normal',
  joystickSensitivity = 1,
  settingsOpen,
  externalModalOpen = false,
  activeNpcStation,
  onSetActiveNpcStation,
  onSelectCharacter,
  onCreateCharacter,
  onRenameCharacter,
  onDeleteCharacter,
  onJoystickMove,
  onLobbyMovementEnabledChange,
  onStartMinigame,
  onExitMinigame,
  onBuyMerchantBlessing,
  onBuyMerchantLore,
  onDiscoverSecretTerminal,
  onEnterPortal,
  onSelectRegion,
  onSelectDifficulty,
  onUnlockWeapon,
  onUpgradeWeapon,
  onToggleEquipWeapon,
  onUnlockEquipSlot,
  onUpgradeStat,
  onUnlockPower,
  onUpgradePowerBase,
  onOpenSettings,
  onOpenTutorial,
  onOpenJourneySummary,
}) => {
  const [activeTab, setActiveTab] = useState<LobbyTab>('sanctuary');
  const [arsenalSubTab, setArsenalSubTab] = useState<ArsenalSubTab>('weapons');
  const [portalModalOpen, setPortalModalOpen] = useState(false);

  const activeElementDef = ELEMENT_CATALOG[activeCharacter.element];

  const metaStats = useMemo(
    () => computePlayerMetaStats(saveData.statUpgrades),
    [saveData.statUpgrades]
  );

  const slotUnlockCost = getEquipSlotUnlockCost(saveData.maxEquipSlots);
  const canUnlockSlot =
    saveData.maxEquipSlots < 4 && saveData.fragments >= slotUnlockCost;

  const activeRegion =
    REGION_CATALOG[saveData.selectedRegion] ?? REGION_CATALOG.ruinas_esquecidas;
  const activeRegionBoss = BOSS_CATALOG[activeRegion.bossId];
  const isBossDefeated = saveData.defeatedBosses.includes(activeRegion.bossId);
  const totalBossCount = Object.keys(BOSS_CATALOG).length;

  useEffect(() => {
    if (activeNpcStation === 'portal') {
      setPortalModalOpen(true);
      onSetActiveNpcStation(null);
    }
  }, [activeNpcStation, onSetActiveNpcStation]);

  useEffect(() => {
    const canWalk =
      activeTab === 'sanctuary' &&
      !portalModalOpen &&
      !activeNpcStation &&
      !settingsOpen &&
      !externalModalOpen;
    onLobbyMovementEnabledChange(canWalk);
  }, [
    activeTab,
    portalModalOpen,
    activeNpcStation,
    settingsOpen,
    externalModalOpen,
    onLobbyMovementEnabledChange,
  ]);

  // Handle station interaction requested from Canvas/Engine (when stationId === 'portal', open Portal modal)
  const handleNearInteract = () => {
    if (!hud.nearLobbyStation) return;
    if (hud.nearLobbyStation.id === 'portal') {
      setPortalModalOpen(true);
    } else {
      onSetActiveNpcStation(hud.nearLobbyStation.id as LobbyStationId);
    }
  };

  // Active Minigame HUD inside Sanctuary
  if (hud.minigame) {
    const mg = hud.minigame;
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="pointer-events-auto max-w-sm rounded-xl border border-cyan-500/45 bg-[#0c1421]/92 px-4 py-2.5 shadow-xl">
            <div className="font-display text-sm font-bold text-cyan-300">
              {mg.name}
            </div>
            <div className="mt-0.5 text-xs text-slate-300">{mg.objectiveText}</div>
            <div className="font-mono-nums mt-1.5 flex items-center gap-3 text-xs font-bold">
              <span className="text-amber-300">
                Progresso: {mg.score}/{mg.targetScore}
              </span>
              <span className="text-slate-200">
                Tempo: {mg.timeRemaining.toFixed(1)}s
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitMinigame}
            className="pointer-events-auto flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0d131d]/92 px-3.5 text-xs font-bold text-slate-200 hover:border-rose-400/60 hover:text-white"
          >
            <X className="h-4 w-4" />
            Sair do Treino
          </button>
        </div>

        {hud.bannerText && (
          <div className="mx-auto rounded-lg border border-amber-400/60 bg-[#101722]/94 px-4 py-2 text-center shadow-lg">
            <span className="font-display text-sm font-bold text-amber-300">
              {hud.bannerText}
            </span>
          </div>
        )}

        <div className="flex items-end justify-between pb-2">
          <VirtualJoystick
            onVectorChange={onJoystickMove}
            size={joystickSize}
            sensitivity={joystickSensitivity}
          />
        </div>
      </div>
    );
  }

  const isFreeWalkOverlay =
    activeTab === 'sanctuary' && !portalModalOpen && !activeNpcStation;

  return (
    <div
      className={`safe-inset-hud fixed inset-0 z-20 flex flex-col justify-between ${
        isFreeWalkOverlay
          ? 'pointer-events-none'
          : 'bg-[#070b10]/86'
      }`}
    >
      {/* Top Bar */}
      <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0b1017]/92 px-3 py-2.5 sm:px-6 sm:py-3 [@media(max-height:460px)]:py-1.5">
        <div className="flex items-center gap-3">
          <div className="font-display text-lg font-bold tracking-wider text-amber-400 sm:text-xl">
            LIMIAR
          </div>
          <span className="hidden text-xs text-slate-400 sm:inline">
            Santuário Interativo · {activeRegion.name}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <div className="hidden items-center gap-3 text-xs text-slate-300 md:flex">
            <span>
              Recorde:{' '}
              <strong className="font-mono-nums text-slate-100">
                {formatBestTime(saveData.records.bestTime)}
              </strong>
            </span>
            {(saveData.records.endlessBestTime ?? 0) > 0 && (
              <>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span>
                  Infinito:{' '}
                  <strong className="font-mono-nums text-cyan-300">
                    {formatBestTime(saveData.records.endlessBestTime)}
                  </strong>
                </span>
              </>
            )}
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span>
              Chefes:{' '}
              <strong className="font-mono-nums text-amber-300">
                {saveData.defeatedBosses.length}/{totalBossCount}
              </strong>
            </span>
          </div>

          <div
            className="flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-[#101c2b] px-3 py-1.5"
            title="Fragmentos permanentes"
          >
            <span className="inline-block h-2.5 w-2.5 rotate-45 bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
            <span className="font-mono-nums text-sm font-bold text-cyan-200 sm:text-base">
              {saveData.fragments}
            </span>
            <span className="text-[11px] font-medium text-cyan-300/85 sm:text-xs">
              Fragmentos
            </span>
          </div>

          {saveData.journeyCompleted && (
            <button
              type="button"
              onClick={onOpenJourneySummary}
              aria-label="Ver conclusão da Jornada 1.0"
              className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/15 px-2.5 text-xs font-bold whitespace-nowrap text-amber-200 transition-colors hover:bg-amber-500/25"
            >
              <Trophy className="h-4 w-4 shrink-0 text-amber-300" />
              <span className="hidden sm:inline">Jornada 1.0</span>
            </button>
          )}

          <PWAInstallButton compact />

          <ScreenOrientationButton compact />

          <button
            type="button"
            onClick={onOpenTutorial}
            aria-label="Abrir tutorial"
            title="Tutorial"
            className="flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#121a26] px-2.5 text-xs font-semibold whitespace-nowrap text-sky-300 transition-colors hover:border-sky-400/60 hover:text-white"
          >
            <HelpCircle className="h-5 w-5 shrink-0" />
            <span className="hidden lg:inline">Tutorial</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Abrir configurações"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-700/80 bg-[#121a26] text-slate-200 transition-colors hover:border-sky-400/60 hover:text-white"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div
        className={`relative flex-1 ${
          isFreeWalkOverlay
            ? 'pointer-events-none flex flex-col justify-between p-3 sm:p-5'
            : 'overflow-y-auto px-3 py-3 sm:px-6 sm:py-4'
        }`}
      >
        {/* TAB 1: PLAYABLE SANCTUARY FREE-WALK HUD */}
        {activeTab === 'sanctuary' && (
          <>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="pointer-events-auto rounded-lg border border-slate-800/90 bg-[#0d141f]/90 px-3.5 py-2">
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-800/80 pb-1.5 text-xs">
                  <span className="font-display font-bold text-white">
                    {activeCharacter.name}
                  </span>
                  <span className="font-mono-nums text-[11px] font-bold text-amber-300">
                    Nv.{activeCharacter.characterLevel}
                  </span>
                  <span
                    className="rounded border px-1.5 py-0.5 text-[10px] font-bold"
                    style={{
                      borderColor: `${activeElementDef.color}60`,
                      color: activeElementDef.color,
                    }}
                  >
                    {activeElementDef.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('characters')}
                    className="ml-1 text-[11px] font-semibold text-sky-300 hover:text-sky-200"
                  >
                    Trocar
                  </button>
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-xs font-semibold text-sky-300">
                  <Compass className="h-4 w-4" />
                  <span>{activeRegion.name}</span>
                  <span className="font-mono-nums text-[11px] text-amber-300">
                    · {activeRegion.fragmentMultiplier.toFixed(2)}x Frag.
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  Chefe: <strong className="text-slate-200">{activeRegionBoss.name}</strong>
                  {' · '}
                  {isBossDefeated ? 'Derrotado' : 'Guardião Ativo'}
                </div>
                {saveData.activeMerchantBlessing && (
                  <div className="mt-1 text-[11px] font-semibold text-emerald-300">
                    Bênção do Mercador pronta para próxima partida
                  </div>
                )}
              </div>

              <div className="pointer-events-auto hidden rounded-lg border border-slate-800/90 bg-[#0d141f]/90 px-3.5 py-2 text-right sm:block">
                <div className="text-[11px] text-slate-400">
                  Use WASD / Joystick para caminhar
                </div>
                <div className="text-[11px] font-semibold text-cyan-300">
                  Aproxime-se de NPCs, Obelisco ou Portal (E)
                </div>
              </div>
            </div>

            {hud.bannerText && (
              <div className="mx-auto mt-2 w-fit rounded-lg border border-amber-400/50 bg-[#101722]/92 px-4 py-1.5 text-center shadow-lg">
                <span className="font-display text-xs font-bold text-amber-300 sm:text-sm">
                  {hud.bannerText}
                </span>
              </div>
            )}

            {/* Bottom Free-Walk Controls: Joystick + Contextual Interact + Quick Launch */}
            <div className="mt-auto flex items-end justify-between gap-3 pt-4 [@media(max-height:460px)]:pt-1">
              <VirtualJoystick
                onVectorChange={onJoystickMove}
                size={joystickSize}
                sensitivity={joystickSensitivity}
              />

              <div className="pointer-events-auto flex flex-col items-end gap-2">
                {hud.nearLobbyStation && (
                  <button
                    type="button"
                    onClick={handleNearInteract}
                    style={{ borderColor: hud.nearLobbyStation.accentColor }}
                    className="flex min-h-[48px] items-center gap-2 rounded-xl border-2 bg-[#0f1928]/95 px-4 py-2 text-left shadow-xl transition-transform active:scale-95"
                  >
                    <Sparkles
                      className="h-4 w-4 shrink-0"
                      style={{ color: hud.nearLobbyStation.accentColor }}
                    />
                    <div>
                      <div className="text-xs font-bold text-white">
                        {hud.nearLobbyStation.actionLabel} (E)
                      </div>
                      <div className="text-[10px] text-slate-300">
                        {hud.nearLobbyStation.title}
                      </div>
                    </div>
                  </button>
                )}

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onSetActiveNpcStation('minigames')}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-cyan-500/45 bg-[#0e1929]/94 px-3 text-xs font-bold text-cyan-200 hover:bg-cyan-500/20"
                  >
                    <Gamepad2 className="h-4 w-4" />
                    Minigames
                  </button>
                  <button
                    type="button"
                    onClick={() => setPortalModalOpen(true)}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-sky-400/55 bg-[#0e1b2d]/94 px-3.5 text-xs font-bold text-sky-200 hover:bg-sky-500/20"
                  >
                    <Compass className="h-4 w-4" />
                    Regiões & Portal
                  </button>
                  <button
                    type="button"
                    onClick={onEnterPortal}
                    className="font-display flex min-h-[44px] items-center gap-1.5 rounded-lg border border-amber-300/60 bg-amber-500 px-4 text-xs font-bold text-slate-950 shadow-lg hover:bg-amber-400 active:scale-95 sm:text-sm"
                  >
                    <Sparkles className="h-4 w-4" />
                    Entrar em {activeRegion.name}
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* PORTAL & EXPEDITION MODAL */}
        {portalModalOpen && activeTab === 'sanctuary' && (
          <div
            className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#06090f]/82 p-3 sm:p-4 [@media(max-height:460px)]:p-2"
            role="dialog"
            aria-modal="true"
            aria-label="Portal de Expedição"
          >
            <div className="max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-xl border border-sky-500/45 bg-[#0d1522] p-4 shadow-2xl sm:p-6 [@media(max-height:460px)]:max-h-[95dvh] [@media(max-height:460px)]:p-3">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3 [@media(max-height:460px)]:pb-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-sky-200 sm:text-xl [@media(max-height:460px)]:text-base">
                    Portal de Expedição
                  </h2>
                  <p className="text-xs text-slate-400 [@media(max-height:460px)]:hidden">
                    Escolha região, dificuldade e revise suas armas equipadas antes de partir.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPortalModalOpen(false)}
                  aria-label="Fechar Portal"
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-700 bg-[#152031] text-slate-300 hover:text-white [@media(max-height:460px)]:h-9 [@media(max-height:460px)]:w-9"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12 [@media(max-height:460px)]:mt-2.5 [@media(max-height:460px)]:grid-cols-12 [@media(max-height:460px)]:gap-2.5">
                {/* Sentinel & Arsenal Summary */}
                <div className="rounded-xl border border-slate-800 bg-[#0b111b] p-3.5 md:col-span-6 sm:p-4 [@media(max-height:460px)]:col-span-6 [@media(max-height:460px)]:p-2.5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#090e16] px-3 py-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-display truncate font-bold text-white">
                          {activeCharacter.name}
                        </span>
                        <span className="font-mono-nums text-[11px] font-bold text-amber-300">
                          Nv.{activeCharacter.characterLevel}
                        </span>
                        <span
                          className="text-[11px] font-bold"
                          style={{ color: activeElementDef.color }}
                        >
                          {activeElementDef.name}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Afinidade ativa em armas e poderes de {activeElementDef.name}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPortalModalOpen(false);
                        setActiveTab('characters');
                      }}
                      className="text-xs font-semibold text-sky-300 hover:text-sky-200 whitespace-nowrap"
                    >
                      Trocar Personagem
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold text-slate-200 sm:text-sm">
                      Armas Equipadas ({saveData.equippedWeapons.length}/{saveData.maxEquipSlots})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPortalModalOpen(false);
                        setActiveTab('arsenal');
                      }}
                      className="text-xs font-semibold text-sky-300 hover:text-sky-200"
                    >
                      Gerenciar no Arsenal
                    </button>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    {Array.from({ length: saveData.maxEquipSlots }).map((_, idx) => {
                      const wid = saveData.equippedWeapons[idx];
                      if (!wid) {
                        return (
                          <button
                            key={`empty-${idx}`}
                            type="button"
                            onClick={() => {
                              setPortalModalOpen(false);
                              setArsenalSubTab('weapons');
                              setActiveTab('arsenal');
                            }}
                            className="flex min-h-[50px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-700 bg-[#090e16] p-2 text-[11px] text-slate-400 hover:border-sky-500/60 hover:text-sky-300"
                          >
                            Arma Livre
                          </button>
                        );
                      }
                      const def = WEAPON_CATALOG[wid];
                      const lv = saveData.weaponLevels[wid] ?? 1;
                      return (
                        <div
                          key={wid}
                          className="flex min-h-[50px] items-center gap-2 rounded-lg border border-slate-700/80 bg-[#131d2d] px-2.5 py-1.5"
                        >
                          <WeaponIcon id={wid} className="h-4 w-4 shrink-0" />
                          <div className="min-w-0">
                            <div className="truncate text-[11px] font-semibold text-slate-100">
                              {lv >= 5 ? def.evolvedName : def.name}
                            </div>
                            <div className="font-mono-nums text-[10px] text-amber-300">
                              Nível {lv}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-800 pt-2.5 text-[11px] text-slate-300">
                    <span>
                      Vida:{' '}
                      <strong className="font-mono-nums text-emerald-300">
                        {Math.round(metaStats.maxHp)}
                      </strong>
                    </span>
                    <span>
                      Dano:{' '}
                      <strong className="font-mono-nums text-amber-300">
                        {Math.round(metaStats.globalDamageMult * 100)}%
                      </strong>
                    </span>
                    <span>
                      Armadura:{' '}
                      <strong className="font-mono-nums text-slate-100">
                        {metaStats.armor.toFixed(1)}
                      </strong>
                    </span>
                    <span>
                      Crítico:{' '}
                      <strong className="font-mono-nums text-amber-200">
                        {(metaStats.critChance * 100).toFixed(1)}%
                      </strong>
                    </span>
                    <span>
                      Vel.:{' '}
                      <strong className="font-mono-nums text-sky-300">
                        {Math.round(metaStats.moveSpeed)}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Region & Difficulty Selector */}
                <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0b111b] p-3.5 md:col-span-6 sm:p-4 [@media(max-height:460px)]:col-span-6 [@media(max-height:460px)]:p-2.5">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-200">Regiões</span>
                      <span className="font-mono-nums font-semibold text-cyan-300">
                        {saveData.unlockedRegions.length}/{ALL_REGION_IDS.length} Abertas
                      </span>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      {ALL_REGION_IDS.map((rid) => {
                        const reg = REGION_CATALOG[rid];
                        const unlocked = saveData.unlockedRegions.includes(rid);
                        const selected = saveData.selectedRegion === rid;
                        const bossCleared = saveData.defeatedBosses.includes(reg.bossId);
                        return (
                          <button
                            key={rid}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => onSelectRegion(rid)}
                            className={`flex min-h-[44px] flex-col justify-center rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                              selected
                                ? 'border-amber-400 bg-amber-500/15 text-white'
                                : unlocked
                                  ? 'border-slate-700/80 bg-[#0a111c] text-slate-200 hover:border-sky-400/60'
                                  : 'border-slate-800/80 bg-[#080d14] text-slate-500'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                              <span className="truncate">{reg.name}</span>
                              {!unlocked ? (
                                <Lock className="h-3 w-3 shrink-0 text-slate-500" />
                              ) : bossCleared ? (
                                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                              ) : null}
                            </div>
                            <div className="font-mono-nums text-[10px] text-slate-400">
                              {unlocked
                                ? `${reg.fragmentMultiplier.toFixed(2)}x Frag.`
                                : 'Derrote chefe anterior'}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3 border-t border-slate-800/80 pt-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-300">Dificuldade</span>
                        <span
                          className="font-mono-nums font-semibold"
                          style={{
                            color:
                              DIFFICULTY_CATALOG[saveData.selectedDifficulty ?? 'normal']
                                .accentColor,
                          }}
                        >
                          {DIFFICULTY_CATALOG[saveData.selectedDifficulty ?? 'normal'].rewardMult.toFixed(2)}x Frag.
                        </span>
                      </div>
                      <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                        {ALL_DIFFICULTY_IDS.map((did) => {
                          const d = DIFFICULTY_CATALOG[did];
                          const unlocked = saveData.unlockedDifficulties.includes(did);
                          const selected = saveData.selectedDifficulty === did;
                          return (
                            <button
                              key={did}
                              type="button"
                              disabled={!unlocked}
                              onClick={() => onSelectDifficulty(did)}
                              className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg border px-1.5 py-1 text-center transition-colors ${
                                selected
                                  ? 'bg-slate-800/90 text-white'
                                  : unlocked
                                    ? 'border-slate-700/80 bg-[#0a111c] text-slate-300 hover:border-slate-500'
                                    : 'border-slate-800/80 bg-[#080d14] text-slate-500'
                              }`}
                              style={selected ? { borderColor: d.accentColor } : undefined}
                            >
                              <span className="text-[11px] font-bold">{d.name}</span>
                              <span className="font-mono-nums text-[10px] text-slate-400">
                                {unlocked
                                  ? `${d.rewardMult.toFixed(2)}x`
                                  : `${d.unlockBossCount} Chefe(s)`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPortalModalOpen(false);
                      onEnterPortal();
                    }}
                    className="font-display mt-3 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-lg border border-amber-300/60 bg-amber-500 px-5 py-3 text-base font-bold tracking-wide text-slate-950 shadow-lg hover:bg-amber-400 active:scale-[0.98]"
                  >
                    <Sparkles className="h-5 w-5" />
                    Entrar em {activeRegion.name}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ARSENAL (WEAPONS, POWERS, PERMANENT UPGRADES) */}
        {activeTab === 'arsenal' && (
          <div className="mx-auto max-w-5xl space-y-4 pb-2">
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-800 bg-[#0e1521]/95 p-3 sm:flex">
              {(
                [
                  { id: 'weapons', label: 'Armas', icon: Swords },
                  { id: 'powers', label: 'Poderes', icon: Sparkles },
                  { id: 'upgrades', label: 'Melhorias', icon: Shield },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = arsenalSubTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setArsenalSubTab(item.id)}
                    className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                      active
                        ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                        : 'border-slate-800 bg-[#090e16] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* WEAPONS */}
            {arsenalSubTab === 'weapons' && (
              <>
                <div className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-base font-bold text-white sm:text-lg">
                        Espaços de Armas ({saveData.equippedWeapons.length}/
                        {saveData.maxEquipSlots})
                      </h2>
                      <p className="text-xs text-slate-400">
                        Equipe até {saveData.maxEquipSlots} armas para iniciar a expedição. No nível 5+, as armas despertam.
                      </p>
                    </div>

                    {saveData.maxEquipSlots < 4 && (
                      <button
                        type="button"
                        disabled={!canUnlockSlot}
                        onClick={onUnlockEquipSlot}
                        className={`min-h-[44px] rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
                          canUnlockSlot
                            ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30'
                            : 'border-slate-700 bg-slate-900/70 text-slate-500'
                        }`}
                      >
                        + Desbloquear Espaço ({slotUnlockCost} Frag.)
                      </button>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, idx) => {
                      const isSlotLocked = idx >= saveData.maxEquipSlots;
                      const wid = saveData.equippedWeapons[idx];

                      if (isSlotLocked) {
                        return (
                          <div
                            key={`locked-${idx}`}
                            className="flex min-h-[58px] items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#090d14] px-2 text-xs text-slate-500"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            <span>Espaço Bloqueado</span>
                          </div>
                        );
                      }

                      if (!wid) {
                        return (
                          <div
                            key={`open-${idx}`}
                            className="flex min-h-[58px] items-center justify-center rounded-lg border border-dashed border-slate-700 bg-[#0a1019] px-2 text-xs text-slate-400"
                          >
                            Espaço {idx + 1} Vazio
                          </div>
                        );
                      }

                      const def = WEAPON_CATALOG[wid];
                      const lv = saveData.weaponLevels[wid] ?? 1;
                      return (
                        <button
                          key={wid}
                          type="button"
                          onClick={() => onToggleEquipWeapon(wid)}
                          className="flex min-h-[58px] items-center justify-between gap-2 rounded-lg border border-amber-400/50 bg-[#152033] px-3 py-2 text-left hover:border-rose-400/60"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <WeaponIcon id={wid} className="h-5 w-5 shrink-0" />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-slate-100">
                                {lv >= 5 ? def.evolvedName : def.name}
                              </div>
                              <div className="font-mono-nums text-[10px] text-amber-300">
                                Nv. {lv} · Toque p/ remover
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {ALL_WEAPON_IDS.map((id) => {
                    const def = WEAPON_CATALOG[id];
                    const isUnlocked = saveData.unlockedWeapons.includes(id);
                    const isEquipped = saveData.equippedWeapons.includes(id);
                    const lv = saveData.weaponLevels[id] ?? 1;
                    const stats = computeWeaponStats(id, lv);
                    const isMax = lv >= def.maxLevel;
                    const upgCost = getWeaponUpgradeCost(def, lv);
                    const canAffordUnlock = saveData.fragments >= def.unlockCost;
                    const canAffordUpgrade = saveData.fragments >= upgCost;
                    const slotsFull =
                      saveData.equippedWeapons.length >= saveData.maxEquipSlots;

                    const elemDef = ELEMENT_CATALOG[def.element];
                    const wAffinity = computeWeaponAffinityBonus(
                      id,
                      def.element,
                      activeCharacter.element,
                      lv
                    );
                    const wSynergies = SYNERGY_REGISTRY.filter((s) => s.requiredWeapon === id);

                    return (
                      <div
                        key={id}
                        className={`flex flex-col justify-between rounded-xl border p-4 ${
                          isEquipped
                            ? 'border-amber-400/60 bg-[#121d2d]/95'
                            : wAffinity.hasAffinity
                              ? 'border-slate-700 bg-[#0e1724]/95'
                              : 'border-slate-800 bg-[#0e1521]/95'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-[#0a1019]">
                                <WeaponIcon id={id} className="h-5 w-5" />
                              </div>
                              <div>
                                <h3 className="font-display text-base font-bold text-white">
                                  {stats.isEvolved ? def.evolvedName : def.name}
                                </h3>
                                <div className="text-[11px] text-slate-400">
                                  <span>
                                    {def.category} · {def.rangeClass}
                                  </span>
                                  <span className="mx-1.5 text-slate-600">·</span>
                                  <span style={{ color: elemDef.color }}>{elemDef.name}</span>
                                  <span className="mx-1.5 text-slate-600">·</span>
                                  <span style={{ color: CIRCLE_COLORS[1] }}>1º</span>
                                  <span className="mx-0.5 text-slate-500">→</span>
                                  <span style={{ color: CIRCLE_COLORS[4] }}>4º Círculo</span>
                                  <span className="mx-1.5 text-slate-600">·</span>
                                  {isUnlocked ? (
                                    <span className="font-mono-nums text-amber-300">
                                      Nv. {lv}/{def.maxLevel}
                                      {stats.isEvolved ? ' · Desperta' : ''}
                                    </span>
                                  ) : (
                                    <span>Bloqueada</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {isEquipped && (
                              <span className="flex items-center gap-1 text-xs font-bold text-amber-300">
                                <Check className="h-4 w-4" />
                                Equipada
                              </span>
                            )}
                          </div>

                          <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                            {def.description}
                          </p>
                          <p className="mt-1 text-[11px] text-sky-300/90">
                            {def.specialText}
                          </p>
                          {wAffinity.hasAffinity && (
                            <p
                              className="mt-1.5 rounded border px-2 py-1 text-[11px] font-semibold"
                              style={{
                                borderColor: `${elemDef.color}50`,
                                backgroundColor: `${elemDef.color}12`,
                                color: elemDef.color,
                              }}
                            >
                              {wAffinity.summaryText} ({activeCharacter.name})
                            </p>
                          )}
                          {wSynergies.length > 0 && (
                            <p className="mt-1 text-[11px] text-amber-300/90">
                              Sinergia: {wSynergies.map((s) => s.name.replace('Sinergia: ', '')).join(' · ')}
                            </p>
                          )}

                          <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-lg border border-slate-800/80 bg-[#090e16] px-2.5 py-2 text-center text-[11px]">
                            <div>
                              <div className="text-slate-400">Dano</div>
                              <div className="font-mono-nums font-bold text-slate-100">
                                {stats.damage}
                              </div>
                            </div>
                            <div>
                              <div className="text-slate-400">Recarga</div>
                              <div className="font-mono-nums font-bold text-slate-100">
                                {stats.cooldown.toFixed(2)}s
                              </div>
                            </div>
                            <div>
                              <div className="text-slate-400">Alcance</div>
                              <div className="font-mono-nums font-bold text-slate-100">
                                {stats.range}
                              </div>
                            </div>
                            <div>
                              <div className="text-slate-400">Crítico</div>
                              <div className="font-mono-nums font-bold text-amber-300">
                                {Math.round(stats.critChance * 100)}%
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3.5 flex gap-2">
                          {!isUnlocked ? (
                            <button
                              type="button"
                              disabled={!canAffordUnlock}
                              onClick={() => onUnlockWeapon(id)}
                              className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${
                                canAffordUnlock
                                  ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                                  : 'border border-slate-700 bg-slate-900/70 text-slate-500'
                              }`}
                            >
                              <Unlock className="h-4 w-4" />
                              Desbloquear · {def.unlockCost} Frag.
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={!isEquipped && slotsFull}
                                onClick={() => onToggleEquipWeapon(id)}
                                className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border text-xs font-bold transition-colors ${
                                  isEquipped
                                    ? 'border-amber-400/70 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                                    : slotsFull
                                      ? 'border-slate-800 bg-slate-900/60 text-slate-500'
                                      : 'border-sky-400/60 bg-sky-500/20 text-sky-200 hover:bg-sky-500/30'
                                }`}
                              >
                                <Swords className="h-4 w-4" />
                                {isEquipped
                                  ? saveData.equippedWeapons.length <= 1
                                    ? 'Equipada'
                                    : 'Desequipar'
                                  : slotsFull
                                    ? 'Espaços Cheios'
                                    : 'Equipar'}
                              </button>

                              <button
                                type="button"
                                disabled={isMax || !canAffordUpgrade}
                                onClick={() => onUpgradeWeapon(id)}
                                className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${
                                  isMax
                                    ? 'border border-slate-800 bg-slate-900/60 text-emerald-400'
                                    : canAffordUpgrade
                                      ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                                      : 'border border-slate-700 bg-slate-900/70 text-slate-500'
                                }`}
                              >
                                <ArrowUpCircle className="h-4 w-4" />
                                {isMax ? 'Nível Máximo' : `Evoluir · ${upgCost} Frag.`}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* POWERS */}
            {arsenalSubTab === 'powers' && (
              <>
                <div className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4">
                  <h2 className="font-display text-base font-bold text-white sm:text-lg">
                    Grimório de Poderes Sobrenaturais
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Desbloqueie e fortaleça poderes para suas expedições. Em partida, todos iniciam no 1º Círculo e evoluem até o 4º Círculo, ampliando poder e afinidade elemental.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {ALL_POWER_IDS.map((id) => {
                    const def = POWER_CATALOG[id];
                    const isUnlocked = saveData.unlockedPowers.includes(id);
                    const baseLv = saveData.powerBaseLevels[id] ?? 1;
                    const unlockCost = POWER_UNLOCK_COSTS[id];
                    const baseUpgCost = getPowerBaseUpgradeCost(baseLv);
                    const isBaseMax = baseLv >= 3;
                    const canAffordUnlock = saveData.fragments >= unlockCost;
                    const canAffordBase = saveData.fragments >= baseUpgCost;

                    const elemDef = ELEMENT_CATALOG[def.element];
                    const pAffinity = computePowerAffinityBonus(
                      id,
                      def.element,
                      activeCharacter.element,
                      baseLv
                    );
                    const pSynergies = SYNERGY_REGISTRY.filter((s) => s.requiredPower === id);

                    return (
                      <div
                        key={id}
                        className={`flex flex-col justify-between rounded-xl border p-4 ${
                          pAffinity.hasAffinity
                            ? 'border-slate-700 bg-[#0e1724]/95'
                            : 'border-slate-800 bg-[#0e1521]/95'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-[#0a1019]">
                                <PowerIcon id={id} className="h-5 w-5" />
                              </div>
                              <div>
                                <h3 className="font-display text-base font-bold text-white">
                                  {def.name}
                                </h3>
                                <div className="text-[11px] text-slate-400">
                                  <span className="text-sky-300">{def.category}</span>
                                  <span className="mx-1.5 text-slate-600">·</span>
                                  <span style={{ color: elemDef.color }}>{elemDef.name}</span>
                                  <span className="mx-1.5 text-slate-600">·</span>
                                  <span style={{ color: CIRCLE_COLORS[1] }}>1º</span>
                                  <span className="mx-0.5 text-slate-500">→</span>
                                  <span style={{ color: CIRCLE_COLORS[4] }}>4º Círculo</span>
                                  <span className="mx-1.5 text-slate-600">·</span>
                                  {isUnlocked
                                    ? `Nv. ${baseLv}/3`
                                    : 'Bloqueado'}
                                </div>
                              </div>
                            </div>
                          </div>

                          <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                            {def.shortDesc}
                          </p>
                          {pAffinity.hasAffinity ? (
                            <p
                              className="mt-1.5 rounded border px-2 py-1 text-[11px] font-semibold"
                              style={{
                                borderColor: `${elemDef.color}50`,
                                backgroundColor: `${elemDef.color}12`,
                                color: elemDef.color,
                              }}
                            >
                              {pAffinity.summaryText} ({activeCharacter.name})
                            </p>
                          ) : def.element === 'medo' ? (
                            <p className="mt-1.5 rounded border border-slate-200/35 bg-slate-100/10 px-2 py-1 text-[11px] font-semibold text-white">
                              Medo Progressivo · +10 de dano e maior eficácia a cada ativação na partida
                            </p>
                          ) : null}
                          {pSynergies.length > 0 && (
                            <p className="mt-1 text-[11px] text-amber-300/90">
                              Sinergia: {pSynergies.map((s) => s.name.replace('Sinergia: ', '')).join(' · ')}
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-300">
                            <span>
                              Dano Base:{' '}
                              <strong className="font-mono-nums text-slate-100">
                                {Math.round(
                                  def.baseStats.damage * (1 + (baseLv - 1) * 0.2)
                                )}
                              </strong>
                            </span>
                            <span>
                              Recarga:{' '}
                              <strong className="font-mono-nums text-slate-100">
                                {(
                                  def.baseStats.maxCooldown * Math.pow(0.92, baseLv - 1)
                                ).toFixed(2)}
                                s
                              </strong>
                            </span>
                            <span>
                              Alcance:{' '}
                              <strong className="font-mono-nums text-slate-100">
                                {Math.round(
                                  def.baseStats.range * (1 + (baseLv - 1) * 0.08)
                                )}
                              </strong>
                            </span>
                          </div>
                        </div>

                        <div className="mt-3.5">
                          {!isUnlocked ? (
                            <button
                              type="button"
                              disabled={!canAffordUnlock}
                              onClick={() => onUnlockPower(id)}
                              className={`flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${
                                canAffordUnlock
                                  ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                                  : 'border border-slate-700 bg-slate-900/70 text-slate-500'
                              }`}
                            >
                              <Unlock className="h-4 w-4" />
                              Desbloquear Poder · {unlockCost} Frag.
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBaseMax || !canAffordBase}
                              onClick={() => onUpgradePowerBase(id)}
                              className={`flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${
                                isBaseMax
                                  ? 'border border-slate-800 bg-slate-900/60 text-emerald-400'
                                  : canAffordBase
                                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                                    : 'border border-slate-700 bg-slate-900/70 text-slate-500'
                              }`}
                            >
                              <ArrowUpCircle className="h-4 w-4" />
                              {isBaseMax
                                ? 'Poder Base Máximo'
                                : `Fortalecer Poder Base · ${baseUpgCost} Frag.`}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* PERMANENT UPGRADES */}
            {arsenalSubTab === 'upgrades' && (
              <>
                <div className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4">
                  <h2 className="font-display text-base font-bold text-white sm:text-lg">
                    Melhorias Permanentes do Santuário
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Atributos permanentes aplicados à Sentinela em todas as expedições.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {ALL_PERMANENT_STAT_IDS.map((id) => {
                    const def = PERMANENT_STATS_CATALOG[id];
                    const lv = saveData.statUpgrades[id] ?? 0;
                    const isMax = lv >= def.maxLevel;
                    const cost = getPermanentStatCost(def, lv);
                    const canAfford = saveData.fragments >= cost;

                    return (
                      <div
                        key={id}
                        className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <StatIcon id={id} className="h-5 w-5 shrink-0" />
                              <h3 className="font-display text-sm font-bold text-white">
                                {def.name}
                              </h3>
                            </div>
                            <span className="font-mono-nums text-xs font-semibold text-slate-300">
                              {lv}/{def.maxLevel}
                            </span>
                          </div>

                          <p className="mt-2 text-xs text-slate-300">{def.description}</p>

                          <div className="mt-3 flex gap-1">
                            {Array.from({ length: def.maxLevel }).map((_, i) => (
                              <div
                                key={i}
                                className={`h-1.5 flex-1 rounded-xs ${
                                  i < lv ? 'bg-amber-400' : 'bg-slate-800'
                                }`}
                              />
                            ))}
                          </div>

                          <div className="mt-2 text-[11px] font-semibold text-sky-300">
                            {def.unitLabel} por nível
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isMax || !canAfford}
                          onClick={() => onUpgradeStat(id)}
                          className={`mt-3.5 flex min-h-[44px] w-full items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                            isMax
                              ? 'border border-slate-800 bg-slate-900/60 text-emerald-400'
                              : canAfford
                                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                                : 'border border-slate-700 bg-slate-900/70 text-slate-500'
                          }`}
                        >
                          {isMax ? 'Máximo' : `Melhorar · ${cost} Frag.`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 2: PERSONAGENS */}
        {activeTab === 'characters' && (
          <LobbyCharactersTab
            store={characterStore}
            activeCharacter={activeCharacter}
            onSelectCharacter={onSelectCharacter}
            onCreateCharacter={onCreateCharacter}
            onRenameCharacter={onRenameCharacter}
            onDeleteCharacter={onDeleteCharacter}
          />
        )}

        {/* TAB 4: CODEX */}
        {activeTab === 'codex' && (
          <LobbyCodexTab saveData={saveData} activeCharacter={activeCharacter} />
        )}
      </div>

      {/* Bottom 4-Tab Navigation Bar */}
      <nav
        aria-label="Navegação do Lobby"
        className="pointer-events-auto border-t border-slate-800/90 bg-[#0b1017]/95 px-2 py-2 sm:px-6 [@media(max-height:460px)]:py-1"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-4 gap-1.5 sm:gap-3">
          {(
            [
              { id: 'sanctuary', label: 'Santuário', icon: Compass },
              { id: 'characters', label: 'Personagens', icon: Users },
              { id: 'arsenal', label: 'Arsenal', icon: Swords },
              { id: 'codex', label: 'Codex', icon: BookOpen },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setPortalModalOpen(false);
                  onSetActiveNpcStation(null);
                  setActiveTab(tab.id);
                }}
                className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-lg border px-1.5 py-1.5 text-[11px] font-semibold transition-colors sm:flex-row sm:gap-2 sm:px-3 sm:text-sm [@media(max-height:460px)]:min-h-[38px] [@media(max-height:460px)]:flex-row [@media(max-height:460px)]:gap-1.5 [@media(max-height:460px)]:py-1 ${
                  active
                    ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                    : 'border-transparent bg-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Sanctuary NPC / Minigame / Secret Terminal Modal */}
      {activeNpcStation && activeNpcStation !== 'portal' && (
        <LobbyNpcModal
          stationId={activeNpcStation}
          saveData={saveData}
          onClose={() => onSetActiveNpcStation(null)}
          onOpenArsenalTab={(sub) => {
            setArsenalSubTab(sub);
            setActiveTab('arsenal');
          }}
          onOpenCodexTab={() => setActiveTab('codex')}
          onStartMinigame={onStartMinigame}
          onBuyMerchantBlessing={onBuyMerchantBlessing}
          onBuyMerchantLore={onBuyMerchantLore}
          onDiscoverSecretTerminal={onDiscoverSecretTerminal}
        />
      )}
    </div>
  );
};
