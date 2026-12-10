import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BossVictoryModal } from './components/BossVictoryModal';
import { GameHUD } from './components/GameHUD';
import { GameOverModal } from './components/GameOverModal';
import { JourneyCompletionModal } from './components/JourneyCompletionModal';
import { LevelUpModal } from './components/LevelUpModal';
import { LobbyScreen } from './components/LobbyScreen';
import { PauseModal } from './components/PauseModal';
import { PWAUpdateBanner } from './components/PWAUpdateBanner';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { TutorialModal } from './components/TutorialModal';
import { soundEngine } from './game/audio';
import { mergeRunIntoCodex } from './game/codex';
import {
  POWER_UNLOCK_COSTS,
  getPowerBaseUpgradeCost,
} from './game/contentRegistry';
import {
  DIFFICULTY_CATALOG,
  getUnlockedDifficultiesForBossCount,
} from './game/difficulty';
import { SurvivorEngine } from './game/engine';
import type { SelectableElementId } from './game/elements';
import type { LobbyStationId } from './game/lobbyWorld';
import { LORE_CATALOG } from './game/lore';
import {
  PERMANENT_STATS_CATALOG,
  getPermanentStatCost,
} from './game/metaUpgrades';
import type { MinigameId } from './game/minigames';
import type {
  BossProgressRecord,
  CharacterProfile,
  CharacterStore,
  DifficultyId,
  JoystickSizeOption,
  MerchantBlessingId,
  PermanentStatId,
  RegionId,
  RunRewardSummary,
  SaveData,
  WeaponId,
} from './game/progressionTypes';
import { REGION_CATALOG } from './game/regions';
import {
  addCharacterToStore,
  appendMatchHistory,
  applyImportedCharacterStore,
  calculateCharacterRunXp,
  deleteCharacterFromStore,
  getActiveCharacter,
  getCharacterXpRequired,
  grantCharacterXp,
  loadCharacterStore,
  persistCharacterStore,
  renameCharacterInStore,
  resetCharacterInStore,
  switchCharacterInStore,
  updateCharacterInStore,
} from './game/storage';
import type { HUDState, PowerId, UpgradeId } from './game/types';
import { evaluateUnlocksAndChallenges } from './game/unlocks';
import {
  WEAPON_CATALOG,
  getEquipSlotUnlockCost,
  getWeaponUpgradeCost,
} from './game/weapons';

const MAX_EQUIP_SLOTS = 4;
const MAX_POWER_BASE_LEVEL = 3;

const INITIAL_HUD: HUDState = {
  status: 'TITLE',
  characterId: 'char_starter_1',
  characterName: 'Sentinela Inicial',
  characterLevel: 1,
  characterXp: 0,
  characterXpNext: getCharacterXpRequired(1),
  playerElement: 'energia',
  regionId: 'ruinas_esquecidas',
  regionName: REGION_CATALOG.ruinas_esquecidas.name,
  difficultyName: DIFFICULTY_CATALOG.normal.name,
  endlessMode: false,
  endless: null,
  hp: 100,
  maxHp: 100,
  shield: 0,
  maxShield: 0,
  tempRegenActive: false,
  curseActive: false,
  cinerariaActive: false,
  coincidenceActive: false,
  level: 1,
  xp: 0,
  xpToNext: 10,
  elapsedTime: 0,
  kills: 0,
  totalDamageDealt: 0,
  damageTaken: 0,
  topWeaponId: null,
  topWeaponName: null,
  topWeaponDamage: 0,
  topPowerId: null,
  topPowerName: null,
  topPowerDamage: 0,
  skillName: 'Pulso do Limiar',
  skillColor: '#38bdf8',
  skillCooldown: 0,
  skillMaxCooldown: 7,
  skillReady: true,
  fixedSkills: [],
  upgradeChoices: [],
  rerollsRemaining: 1,
  appliedUpgrades: {},
  activeWeapons: [],
  activePowers: [],
  activeSynergies: [],
  boss: null,
  bossIntro: null,
  bossVictory: null,
  worldEvent: null,
  minigame: null,
  nearLobbyStation: null,
  arenaEventBanner: null,
  bannerText: null,
  bannerOpacity: 1,
  arenaEventBannerOpacity: 1,
  bossIntroOpacity: 1,
  worldEventOpacity: 1,
  muted: false,
  runReward: null,
  pendingExtractionRewards: null,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SurvivorEngine | null>(null);
  const [hud, setHud] = useState<HUDState>(INITIAL_HUD);
  const [characterStore, setCharacterStore] = useState<CharacterStore>(() =>
    loadCharacterStore()
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [journeyModalOpen, setJourneyModalOpen] = useState(false);
  const [journeyJustRewarded, setJourneyJustRewarded] = useState(false);
  const [activeNpcStation, setActiveNpcStation] =
    useState<LobbyStationId | null>(null);
  const [runExtras, setRunExtras] = useState<Partial<RunRewardSummary> | null>(null);

  const activeCharacter = useMemo(
    () => getActiveCharacter(characterStore),
    [characterStore]
  );
  const saveData = activeCharacter.saveData;

  const characterStoreRef = useRef<CharacterStore>(characterStore);
  characterStoreRef.current = characterStore;

  const activeCharacterRef = useRef<CharacterProfile>(activeCharacter);
  activeCharacterRef.current = activeCharacter;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const mutateActiveSave = (
      mutator: (prev: SaveData, char: CharacterProfile) => CharacterProfile
    ) => {
      setCharacterStore((prevStore) => {
        const nextStore = updateCharacterInStore(
          prevStore,
          prevStore.activeCharacterId,
          (char) => mutator(char.saveData, char)
        );
        persistCharacterStore(nextStore);
        return nextStore;
      });
    };

    const engine = new SurvivorEngine(canvas, (nextHud) => {
      setHud(nextHud);
    });
    engine.syncSaveData(
      activeCharacterRef.current.saveData,
      activeCharacterRef.current
    );

    engine.setOnBossEncountered((bossId) => {
      mutateActiveSave((prev, char) => {
        const cur: BossProgressRecord = prev.bossProgress[bossId] ?? {
          encounters: 0,
          defeats: 0,
          highestPhaseReached: 1,
          bestKillTime: null,
          minHitsTaken: null,
          highestDifficultyCleared: null,
        };
        const discoveredBosses = prev.codex.discoveredBosses.includes(bossId)
          ? prev.codex.discoveredBosses
          : [...prev.codex.discoveredBosses, bossId];
        return {
          ...char,
          saveData: {
            ...prev,
            codex: { ...prev.codex, discoveredBosses },
            bossProgress: {
              ...prev.bossProgress,
              [bossId]: { ...cur, encounters: cur.encounters + 1 },
            },
          },
        };
      });
    });

    engine.setOnBossPhaseCleared((bossId, phase, rewardFragments) => {
      mutateActiveSave((prev, char) => {
        const cur: BossProgressRecord = prev.bossProgress[bossId] ?? {
          encounters: 1,
          defeats: 0,
          highestPhaseReached: 1,
          bestKillTime: null,
          minHitsTaken: null,
          highestDifficultyCleared: null,
        };
        const nextPhase = Math.min(3, Math.max(cur.highestPhaseReached, phase)) as 1 | 2 | 3;
        return {
          ...char,
          saveData: {
            ...prev,
            fragments: prev.fragments + rewardFragments,
            bossProgress: {
              ...prev.bossProgress,
              [bossId]: { ...cur, highestPhaseReached: nextPhase },
            },
            records: {
              ...prev.records,
              totalFragmentsEarned:
                prev.records.totalFragmentsEarned + rewardFragments,
            },
          },
        };
      });
    });

    engine.setOnBossDefeated((payload) => {
      const {
        bossId,
        nextRegionId,
        defeatBonusFragments,
        difficultyId,
        killTime,
        hitsTaken,
        newlyUnlockedWeapons,
        newlyUnlockedPowers,
        bonusRerollsGained,
        statUpgradesGained,
      } = payload;
      mutateActiveSave((prev, char) => {
        const defeatedBosses = prev.defeatedBosses.includes(bossId)
          ? prev.defeatedBosses
          : [...prev.defeatedBosses, bossId];
        const unlockedRegions =
          nextRegionId && !prev.unlockedRegions.includes(nextRegionId)
            ? [...prev.unlockedRegions, nextRegionId]
            : prev.unlockedRegions;
        const discoveredBosses = prev.codex.discoveredBosses.includes(bossId)
          ? prev.codex.discoveredBosses
          : [...prev.codex.discoveredBosses, bossId];

        const unlockedWeapons = [...prev.unlockedWeapons];
        const weaponLevels = { ...prev.weaponLevels };
        for (const wid of newlyUnlockedWeapons) {
          if (!unlockedWeapons.includes(wid)) {
            unlockedWeapons.push(wid);
          }
          weaponLevels[wid] = Math.max(1, weaponLevels[wid] ?? 1);
        }

        const unlockedPowers = [...prev.unlockedPowers];
        const powerBaseLevels = { ...prev.powerBaseLevels };
        for (const pid of newlyUnlockedPowers) {
          if (!unlockedPowers.includes(pid)) {
            unlockedPowers.push(pid);
          }
          powerBaseLevels[pid] = Math.max(1, powerBaseLevels[pid] ?? 1);
        }

        const statUpgrades = { ...prev.statUpgrades };
        for (const key of Object.keys(statUpgradesGained) as PermanentStatId[]) {
          const delta = statUpgradesGained[key] ?? 0;
          if (delta > 0) {
            const maxLv = PERMANENT_STATS_CATALOG[key].maxLevel;
            statUpgrades[key] = Math.min(maxLv, (statUpgrades[key] ?? 0) + delta);
          }
        }

        const bonusRerollsPerLevel = Math.min(
          3,
          (prev.bonusRerollsPerLevel ?? 0) + bonusRerollsGained
        );

        const unlockedDifficulties = Array.from(
          new Set([
            ...prev.unlockedDifficulties,
            ...getUnlockedDifficultiesForBossCount(defeatedBosses.length),
          ])
        );

        const diffOrder: Record<DifficultyId, number> = {
          normal: 0,
          hard: 1,
          nightmare: 2,
          abyss: 3,
        };
        const cur: BossProgressRecord = prev.bossProgress[bossId] ?? {
          encounters: 1,
          defeats: 0,
          highestPhaseReached: 3,
          bestKillTime: null,
          minHitsTaken: null,
          highestDifficultyCleared: null,
        };
        const bestDiff =
          cur.highestDifficultyCleared &&
          diffOrder[cur.highestDifficultyCleared] > diffOrder[difficultyId]
            ? cur.highestDifficultyCleared
            : difficultyId;

        return {
          ...char,
          saveData: {
            ...prev,
            fragments: prev.fragments + defeatBonusFragments,
            unlockedWeapons,
            weaponLevels,
            unlockedPowers,
            powerBaseLevels,
            bonusRerollsPerLevel,
            statUpgrades,
            defeatedBosses,
            unlockedRegions,
            unlockedDifficulties,
            codex: {
              ...prev.codex,
              discoveredBosses,
            },
            bossProgress: {
              ...prev.bossProgress,
              [bossId]: {
                ...cur,
                defeats: cur.defeats + 1,
                highestPhaseReached: 3,
                bestKillTime:
                  cur.bestKillTime === null
                    ? killTime
                    : Math.min(cur.bestKillTime, killTime),
                minHitsTaken:
                  cur.minHitsTaken === null
                    ? hitsTaken
                    : Math.min(cur.minHitsTaken, hitsTaken),
                highestDifficultyCleared: bestDiff,
              },
            },
            records: {
              ...prev.records,
              totalFragmentsEarned:
                prev.records.totalFragmentsEarned + defeatBonusFragments,
            },
          },
        };
      });
    });

    engine.setOnLobbyStationInteract((stationId) => {
      soundEngine.unlock();
      setActiveNpcStation(stationId);
    });

    engine.setOnMinigameComplete((_id, won, rewardFragments) => {
      if (!won) return;
      mutateActiveSave((prev, char) => {
        const gainedFrags = Math.max(0, rewardFragments);
        const updated = {
          ...char,
          saveData: {
            ...prev,
            fragments: prev.fragments + gainedFrags,
            records: {
              ...prev.records,
              totalFragmentsEarned:
                prev.records.totalFragmentsEarned + gainedFrags,
            },
          },
        };
        return grantCharacterXp(updated, 25);
      });
    });

    engine.setOnWorldEventCompleted((fragments, loreId) => {
      mutateActiveSave((prev, char) => {
        const prevLore = prev.codex.discoveredLore ?? ['lore_limiar_origem'];
        const discoveredLore =
          loreId && !prevLore.includes(loreId)
            ? [...prevLore, loreId]
            : prevLore;
        return {
          ...char,
          saveData: {
            ...prev,
            fragments: prev.fragments + fragments,
            codex: {
              ...prev.codex,
              discoveredLore,
            },
            records: {
              ...prev.records,
              totalFragmentsEarned: prev.records.totalFragmentsEarned + fragments,
            },
          },
        };
      });
    });

    engine.setOnLoreDiscovered((loreId) => {
      mutateActiveSave((prev, char) => {
        const prevLore = prev.codex.discoveredLore ?? ['lore_limiar_origem'];
        if (prevLore.includes(loreId)) return char;
        return {
          ...char,
          saveData: {
            ...prev,
            codex: {
              ...prev.codex,
              discoveredLore: [...prevLore, loreId],
            },
          },
        };
      });
    });

    engine.setOnEliteDefeated((bonusFragments) => {
      mutateActiveSave((prev, char) => {
        const prevLore = prev.codex.discoveredLore ?? ['lore_limiar_origem'];
        const discoveredLore = prevLore.includes('lore_elites')
          ? prevLore
          : [...prevLore, 'lore_elites'];
        return {
          ...char,
          saveData: {
            ...prev,
            fragments: prev.fragments + bonusFragments,
            codex: {
              ...prev.codex,
              discoveredLore,
            },
            records: {
              ...prev.records,
              totalFragmentsEarned:
                prev.records.totalFragmentsEarned + bonusFragments,
            },
          },
        };
      });
    });

    engine.setOnConsumeMerchantBlessing(() => {
      mutateActiveSave((prev, char) => {
        if (!prev.activeMerchantBlessing) return char;
        return {
          ...char,
          saveData: {
            ...prev,
            activeMerchantBlessing: null,
          },
        };
      });
    });

    engine.setOnRunEnd((reward, stats) => {
      // Boss phase & defeat fragments were already persisted immediately upon clearing each phase/boss to avoid double-awarding.
      const runOnlyFragments = Math.max(
        0,
        reward.totalFragments - reward.bossFragments - reward.bossPhaseFragments
      );
      const xpGained = calculateCharacterRunXp({
        elapsedTime: stats.elapsedTime,
        kills: stats.kills,
        level: stats.level,
        defeatedBossCount: stats.defeatedBossIdsInRun.length,
        elitesDefeated: stats.elitesDefeatedInRun,
      });
      mutateActiveSave((prev, char) => {
        const nextCodex = mergeRunIntoCodex(
          prev.codex,
          stats.encounteredEnemies,
          stats.enemyKillsByKind,
          stats.encounteredBosses,
          stats.elitesDefeatedInRun,
          [],
          stats.usedWeapons,
          stats.usedPowers
        );
        const prevEndlessBestTime = prev.records.endlessBestTime ?? 0;
        const endlessElapsed = stats.endlessElapsedTime ?? 0;
        const endlessBosses = stats.endlessBossesDefeated ?? 0;
        const isEndless = Boolean(stats.endlessMode);

        const updatedPreEval: SaveData = {
          ...prev,
          fragments: prev.fragments + runOnlyFragments,
          codex: nextCodex,
          records: {
            ...prev.records,
            bestTime: Math.max(prev.records.bestTime, stats.elapsedTime),
            bestKills: Math.max(prev.records.bestKills, stats.kills),
            totalRuns: prev.records.totalRuns + 1,
            totalKills: prev.records.totalKills + stats.kills,
            totalFragmentsEarned:
              prev.records.totalFragmentsEarned + runOnlyFragments,
            totalDamageDealt:
              (prev.records.totalDamageDealt ?? 0) +
              Math.max(0, Math.round(stats.totalDamageDealt)),
            bestDamage: Math.max(
              prev.records.bestDamage ?? 0,
              Math.max(0, Math.round(stats.totalDamageDealt))
            ),
            endlessBestTime: isEndless
              ? Math.max(prevEndlessBestTime, endlessElapsed)
              : prevEndlessBestTime,
            endlessBestBosses: isEndless
              ? Math.max(prev.records.endlessBestBosses ?? 0, endlessBosses)
              : prev.records.endlessBestBosses ?? 0,
            endlessBestKills: isEndless
              ? Math.max(prev.records.endlessBestKills ?? 0, stats.kills)
              : prev.records.endlessBestKills ?? 0,
            endlessTotalRuns:
              (prev.records.endlessTotalRuns ?? 0) + (isEndless ? 1 : 0),
            endlessBestRegion:
              isEndless && endlessElapsed > prevEndlessBestTime && stats.regionId
                ? stats.regionId
                : prev.records.endlessBestRegion,
          },
        };

        const evalRes = evaluateUnlocksAndChallenges(updatedPreEval, stats);
        const historyEntry = {
          id: `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          timestamp: Date.now(),
          regionId: stats.regionId ?? prev.selectedRegion,
          difficultyId: stats.difficultyUsed,
          elapsedTime: stats.elapsedTime,
          levelReached: stats.level,
          kills: stats.kills,
          bossesDefeated: isEndless
            ? Math.max(stats.defeatedBossIdsInRun.length, endlessBosses)
            : stats.defeatedBossIdsInRun.length,
          elitesDefeated: stats.elitesDefeatedInRun,
          totalDamageDealt: Math.max(0, Math.round(stats.totalDamageDealt)),
          damageTaken: Math.max(0, Math.round(stats.damageTaken)),
          topWeaponId: stats.topWeaponId,
          topWeaponName: stats.topWeaponName,
          topWeaponDamage: Math.max(0, Math.round(stats.topWeaponDamage)),
          topPowerId: stats.topPowerId,
          topPowerName: stats.topPowerName,
          topPowerDamage: Math.max(0, Math.round(stats.topPowerDamage)),
          fragmentsEarned: reward.totalFragments + evalRes.challengeFragments,
          outcome: isEndless
            ? ('endless' as const)
            : stats.defeatedBossIdsInRun.length > 0
              ? ('victory' as const)
              : stats.extractedEarly
                ? ('extracted' as const)
                : ('defeat' as const),
          endlessMode: isEndless,
          endlessStageReached: isEndless ? stats.endlessStageReached : undefined,
        };

        const saveWithHistory: SaveData = {
          ...evalRes.next,
          records: {
            ...evalRes.next.records,
            runHistory: appendMatchHistory(evalRes.next.records.runHistory, historyEntry),
          },
        };

        setRunExtras({
          challengeFragments: evalRes.challengeFragments,
          newlyUnlockedNames: evalRes.newlyUnlockedNames,
        });

        return grantCharacterXp(
          {
            ...char,
            saveData: saveWithHistory,
          },
          xpGained
        );
      });
    });

    engineRef.current = engine;
    engine.startLoop();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.syncSaveData(saveData, activeCharacter);
  }, [saveData, activeCharacter]);

  const commitSaveData = useCallback(
    (updater: (prev: SaveData) => SaveData | null, checkUnlocks = false) => {
      setCharacterStore((prevStore) => {
        const curChar = getActiveCharacter(prevStore);
        const next = updater(curChar.saveData);
        if (!next) return prevStore;
        const finalNext = checkUnlocks
          ? evaluateUnlocksAndChallenges(next).next
          : next;
        const nextStore = updateCharacterInStore(
          prevStore,
          curChar.id,
          (char) => ({
            ...char,
            saveData: finalNext,
          })
        );
        persistCharacterStore(nextStore);
        return nextStore;
      });
    },
    []
  );

  // Auto-open first-time interactive tutorial ONLY for fresh characters in Lobby
  useEffect(() => {
    if (hud.status === 'LOBBY' && !saveData.tutorialCompleted && !tutorialOpen) {
      setTutorialOpen(true);
    }
  }, [hud.status, saveData.tutorialCompleted, tutorialOpen]);

  // Detect 1.0 Journey completion when entering/updating Lobby (6/6 regions + 6/6 bosses)
  useEffect(() => {
    if (
      hud.status === 'LOBBY' &&
      !saveData.journeyCompleted &&
      saveData.unlockedRegions.length >= 6 &&
      saveData.defeatedBosses.length >= 6
    ) {
      soundEngine.playImportantUnlock();
      commitSaveData((prev) => {
        if (prev.journeyCompleted) return null;
        return {
          ...prev,
          fragments: prev.fragments + 150,
          journeyCompleted: true,
          journeyCompletedAt: Date.now(),
          records: {
            ...prev.records,
            totalFragmentsEarned: prev.records.totalFragmentsEarned + 150,
          },
        };
      });
      setJourneyJustRewarded(true);
      setJourneyModalOpen(true);
    }
  }, [
    hud.status,
    saveData.journeyCompleted,
    saveData.unlockedRegions.length,
    saveData.defeatedBosses.length,
    commitSaveData,
  ]);

  const handleCompleteTutorial = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playButton();
    setTutorialOpen(false);
    commitSaveData((prev) =>
      prev.tutorialCompleted ? null : { ...prev, tutorialCompleted: true }
    );
  }, [commitSaveData]);

  const handleEnterLobby = useCallback(() => {
    setSettingsOpen(false);
    setActiveNpcStation(null);
    setRunExtras(null);
    const active = activeCharacterRef.current;
    engineRef.current?.enterLobby(active.saveData, active);
  }, []);

  const handleExtractToLobby = useCallback(() => {
    setSettingsOpen(false);
    setActiveNpcStation(null);
    engineRef.current?.finalizeRunAndReturnToLobby();
    setRunExtras(null);
  }, []);

  const handleEnterPortal = useCallback(() => {
    setSettingsOpen(false);
    setActiveNpcStation(null);
    setRunExtras(null);
    const active = activeCharacterRef.current;
    engineRef.current?.startNewGame(active.saveData, active);
  }, []);

  const handleSelectRegion = useCallback(
    (regionId: RegionId) => {
      soundEngine.unlock();
      commitSaveData((prev) => {
        if (!prev.unlockedRegions.includes(regionId)) return null;
        if (prev.selectedRegion === regionId) return null;
        soundEngine.playButton();
        return {
          ...prev,
          selectedRegion: regionId,
        };
      });
    },
    [commitSaveData]
  );

  const handleSelectDifficulty = useCallback(
    (difficultyId: DifficultyId) => {
      soundEngine.unlock();
      commitSaveData((prev) => {
        if (!prev.unlockedDifficulties.includes(difficultyId)) return null;
        if (prev.selectedDifficulty === difficultyId) return null;
        soundEngine.playButton();
        return {
          ...prev,
          selectedDifficulty: difficultyId,
        };
      });
    },
    [commitSaveData]
  );

  const handlePause = useCallback(() => {
    engineRef.current?.pauseGame();
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.resumeGame();
  }, []);

  const handleToggleMute = useCallback(() => {
    soundEngine.unlock();
    commitSaveData((prev) => {
      const nextMuted = !prev.settings.muted;
      if (!nextMuted) {
        soundEngine.setMuted(false);
        soundEngine.playButton();
      }
      return {
        ...prev,
        settings: {
          ...prev.settings,
          muted: nextMuted,
        },
      };
    });
  }, [commitSaveData]);

  const handleToggleDamageNumbers = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playButton();
    commitSaveData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        showDamageNumbers: !prev.settings.showDamageNumbers,
      },
    }));
  }, [commitSaveData]);

  const handleChangeMusicVolume = useCallback(
    (volume: number) => {
      const clamped = Math.max(0, Math.min(1, volume));
      commitSaveData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          musicVolume: clamped,
        },
      }));
    },
    [commitSaveData]
  );

  const handleChangeSfxVolume = useCallback(
    (volume: number) => {
      const clamped = Math.max(0, Math.min(1, volume));
      commitSaveData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          sfxVolume: clamped,
        },
      }));
    },
    [commitSaveData]
  );

  const handleResetSave = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playButton();
    setCharacterStore((prevStore) => {
      const nextStore = resetCharacterInStore(
        prevStore,
        prevStore.activeCharacterId
      );
      persistCharacterStore(nextStore);
      const nextActive = getActiveCharacter(nextStore);
      engineRef.current?.syncSaveData(nextActive.saveData, nextActive);
      return nextStore;
    });
    setActiveNpcStation(null);
    setSettingsOpen(false);
  }, []);

  const handleSelectCharacter = useCallback((id: string) => {
    soundEngine.unlock();
    soundEngine.playButton();
    setCharacterStore((prevStore) => {
      const nextStore = switchCharacterInStore(prevStore, id);
      persistCharacterStore(nextStore);
      const nextActive = getActiveCharacter(nextStore);
      engineRef.current?.enterLobby(nextActive.saveData, nextActive);
      return nextStore;
    });
    setActiveNpcStation(null);
  }, []);

  const handleCreateCharacter = useCallback(
    (name: string, element: SelectableElementId) => {
      soundEngine.unlock();
      soundEngine.playImportantUnlock();
      setCharacterStore((prevStore) => {
        const { store: nextStore, created } = addCharacterToStore(
          prevStore,
          name,
          element
        );
        persistCharacterStore(nextStore);
        engineRef.current?.enterLobby(created.saveData, created);
        return nextStore;
      });
      setActiveNpcStation(null);
    },
    []
  );

  const handleChangeJoystickSize = useCallback(
    (joystickSize: JoystickSizeOption) => {
      soundEngine.unlock();
      soundEngine.playButton();
      commitSaveData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          joystickSize,
        },
      }));
    },
    [commitSaveData]
  );

  const handleChangeJoystickSensitivity = useCallback(
    (sensitivity: number) => {
      const clamped = Math.max(0.75, Math.min(1.4, Number(sensitivity.toFixed(2))));
      commitSaveData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          joystickSensitivity: clamped,
        },
      }));
    },
    [commitSaveData]
  );

  const handleImportBackup = useCallback(
    (importedStore: CharacterStore): { ok: true } | { ok: false; error: string } => {
      const applied = applyImportedCharacterStore(importedStore);
      if (!applied.ok) {
        return applied;
      }
      soundEngine.unlock();
      soundEngine.playImportantUnlock();
      setCharacterStore(applied.store);
      setActiveNpcStation(null);
      setRunExtras(null);
      const nextActive = getActiveCharacter(applied.store);
      engineRef.current?.enterLobby(nextActive.saveData, nextActive);
      return { ok: true };
    },
    []
  );

  const handleRenameCharacter = useCallback(
    (
      id: string,
      newName: string
    ): { ok: true } | { ok: false; error: string } => {
      const result = renameCharacterInStore(characterStoreRef.current, id, newName);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      soundEngine.unlock();
      soundEngine.playButton();
      persistCharacterStore(result.store);
      setCharacterStore(result.store);
      const nextActive = getActiveCharacter(result.store);
      if (nextActive.id === id) {
        engineRef.current?.syncSaveData(nextActive.saveData, nextActive);
      }
      return { ok: true };
    },
    []
  );

  const handleDeleteCharacter = useCallback((id: string) => {
    soundEngine.unlock();
    soundEngine.playButton();
    setCharacterStore((prevStore) => {
      const nextStore = deleteCharacterFromStore(prevStore, id);
      persistCharacterStore(nextStore);
      const nextActive = getActiveCharacter(nextStore);
      engineRef.current?.enterLobby(nextActive.saveData, nextActive);
      return nextStore;
    });
    setActiveNpcStation(null);
  }, []);

  const handleLobbyMovementEnabledChange = useCallback((enabled: boolean) => {
    engineRef.current?.setLobbyMovementEnabled(enabled);
  }, []);

  const handleStartMinigame = useCallback((id: MinigameId) => {
    soundEngine.unlock();
    soundEngine.playInteract();
    setActiveNpcStation(null);
    engineRef.current?.startMinigame(id);
  }, []);

  const handleExitMinigame = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playButton();
    engineRef.current?.exitMinigame();
  }, []);

  const handleBuyMerchantBlessing = useCallback(
    (id: MerchantBlessingId, cost: number) => {
      soundEngine.unlock();
      commitSaveData((prev) => {
        if (prev.fragments < cost) return null;
        if (prev.activeMerchantBlessing === id) return null;
        soundEngine.playEventSuccess();
        return {
          ...prev,
          fragments: prev.fragments - cost,
          activeMerchantBlessing: id,
        };
      });
    },
    [commitSaveData]
  );

  const handleBuyMerchantLore = useCallback(() => {
    soundEngine.unlock();
    const LORE_TRADE_COST = 15;
    commitSaveData((prev) => {
      if (prev.fragments < LORE_TRADE_COST) return null;
      const discovered = prev.codex.discoveredLore ?? ['lore_limiar_origem'];
      const locked = LORE_CATALOG.filter((l) => !discovered.includes(l.id));
      if (locked.length === 0) return null;
      const picked = locked[Math.floor(Math.random() * locked.length)];
      soundEngine.playEventSuccess();
      return {
        ...prev,
        fragments: prev.fragments - LORE_TRADE_COST,
        codex: {
          ...prev.codex,
          discoveredLore: [...discovered, picked.id],
        },
      };
    });
  }, [commitSaveData]);

  const handleDiscoverSecretTerminal = useCallback(() => {
    soundEngine.unlock();
    commitSaveData((prev) => {
      if (prev.codex.discoveredSecrets.includes('secret_santuario_antigo')) {
        return null;
      }
      soundEngine.playEventSuccess();
      const prevLore = prev.codex.discoveredLore ?? ['lore_limiar_origem'];
      const discoveredLore = prevLore.includes('lore_santuario_secreto')
        ? prevLore
        : [...prevLore, 'lore_santuario_secreto'];
      return {
        ...prev,
        fragments: prev.fragments + 25,
        codex: {
          ...prev.codex,
          discoveredSecrets: [
            ...prev.codex.discoveredSecrets,
            'secret_santuario_antigo',
          ],
          discoveredLore,
        },
        records: {
          ...prev.records,
          totalFragmentsEarned: prev.records.totalFragmentsEarned + 25,
        },
      };
    });
  }, [commitSaveData]);

  // WEAPONS
  const handleUnlockWeapon = useCallback(
    (id: WeaponId) => {
      soundEngine.unlock();
      commitSaveData((prev) => {
        if (prev.unlockedWeapons.includes(id)) return null;
        const cost = WEAPON_CATALOG[id].unlockCost;
        if (prev.fragments < cost) return null;

        soundEngine.playImportantUnlock();
        const shouldAutoEquip = prev.equippedWeapons.length < prev.maxEquipSlots;
        return {
          ...prev,
          fragments: prev.fragments - cost,
          unlockedWeapons: [...prev.unlockedWeapons, id],
          weaponLevels: {
            ...prev.weaponLevels,
            [id]: Math.max(1, prev.weaponLevels[id] ?? 1),
          },
          equippedWeapons: shouldAutoEquip
            ? [...prev.equippedWeapons, id]
            : prev.equippedWeapons,
        };
      });
    },
    [commitSaveData]
  );

  const handleUpgradeWeapon = useCallback(
    (id: WeaponId) => {
      soundEngine.unlock();
      commitSaveData((prev) => {
        if (!prev.unlockedWeapons.includes(id)) return null;
        const def = WEAPON_CATALOG[id];
        const currentLv = prev.weaponLevels[id] ?? 1;
        if (currentLv >= def.maxLevel) return null;
        const cost = getWeaponUpgradeCost(def, currentLv);
        if (prev.fragments < cost) return null;

        soundEngine.playButton();
        return {
          ...prev,
          fragments: prev.fragments - cost,
          weaponLevels: {
            ...prev.weaponLevels,
            [id]: currentLv + 1,
          },
        };
      });
    },
    [commitSaveData]
  );

  const handleToggleEquipWeapon = useCallback(
    (id: WeaponId) => {
      soundEngine.unlock();
      commitSaveData((prev) => {
        if (!prev.unlockedWeapons.includes(id)) return null;
        const isEquipped = prev.equippedWeapons.includes(id);

        if (isEquipped) {
          if (prev.equippedWeapons.length <= 1) return null;
          soundEngine.playButton();
          return {
            ...prev,
            equippedWeapons: prev.equippedWeapons.filter((w) => w !== id),
          };
        }

        if (prev.equippedWeapons.length >= prev.maxEquipSlots) return null;
        soundEngine.playButton();
        return {
          ...prev,
          equippedWeapons: [...prev.equippedWeapons, id],
        };
      });
    },
    [commitSaveData]
  );

  const handleUnlockEquipSlot = useCallback(() => {
    soundEngine.unlock();
    commitSaveData((prev) => {
      if (prev.maxEquipSlots >= MAX_EQUIP_SLOTS) return null;
      const cost = getEquipSlotUnlockCost(prev.maxEquipSlots);
      if (prev.fragments < cost) return null;

      soundEngine.playImportantUnlock();
      return {
        ...prev,
        fragments: prev.fragments - cost,
        maxEquipSlots: prev.maxEquipSlots + 1,
      };
    });
  }, [commitSaveData]);

  // PERMANENT STATS & POWERS
  const handleUpgradeStat = useCallback(
    (id: PermanentStatId) => {
      soundEngine.unlock();
      commitSaveData((prev) => {
        const def = PERMANENT_STATS_CATALOG[id];
        const currentLv = prev.statUpgrades[id] ?? 0;
        if (currentLv >= def.maxLevel) return null;
        const cost = getPermanentStatCost(def, currentLv);
        if (prev.fragments < cost) return null;

        soundEngine.playButton();
        return {
          ...prev,
          fragments: prev.fragments - cost,
          statUpgrades: {
            ...prev.statUpgrades,
            [id]: currentLv + 1,
          },
        };
      });
    },
    [commitSaveData]
  );

  const handleUnlockPower = useCallback(
    (id: PowerId) => {
      soundEngine.unlock();
      commitSaveData((prev) => {
        if (prev.unlockedPowers.includes(id)) return null;
        const cost = POWER_UNLOCK_COSTS[id];
        if (prev.fragments < cost) return null;

        soundEngine.playImportantUnlock();
        return {
          ...prev,
          fragments: prev.fragments - cost,
          unlockedPowers: [...prev.unlockedPowers, id],
          powerBaseLevels: {
            ...prev.powerBaseLevels,
            [id]: Math.max(1, prev.powerBaseLevels[id] ?? 1),
          },
        };
      });
    },
    [commitSaveData]
  );

  const handleUpgradePowerBase = useCallback(
    (id: PowerId) => {
      soundEngine.unlock();
      commitSaveData((prev) => {
        if (!prev.unlockedPowers.includes(id)) return null;
        const currentTier = prev.powerBaseLevels[id] ?? 1;
        if (currentTier >= MAX_POWER_BASE_LEVEL) return null;
        const cost = getPowerBaseUpgradeCost(currentTier);
        if (prev.fragments < cost) return null;

        soundEngine.playButton();
        return {
          ...prev,
          fragments: prev.fragments - cost,
          powerBaseLevels: {
            ...prev.powerBaseLevels,
            [id]: currentTier + 1,
          },
        };
      });
    },
    [commitSaveData]
  );

  const handleJoystickMove = useCallback((nx: number, ny: number) => {
    engineRef.current?.setJoystickVector(nx, ny);
  }, []);

  const handleTriggerFixedSkill = useCallback((slot: 0 | 1) => {
    engineRef.current?.triggerFixedSkill(slot);
  }, []);

  const handleSelectUpgrade = useCallback((id: UpgradeId) => {
    engineRef.current?.selectUpgrade(id);
  }, []);

  const handleRerollUpgrades = useCallback(() => {
    engineRef.current?.rerollUpgrades();
  }, []);

  const handleContinueAfterVictory = useCallback(() => {
    engineRef.current?.continueAfterVictory();
  }, []);

  const handleProceedToNextRegion = useCallback(
    (nextRegionId: RegionId) => {
      setSettingsOpen(false);
      setRunExtras(null);
      const curChar = activeCharacterRef.current;
      const updatedSave: SaveData = {
        ...curChar.saveData,
        selectedRegion: nextRegionId,
      };
      setCharacterStore((prevStore) => {
        const nextStore = updateCharacterInStore(
          prevStore,
          prevStore.activeCharacterId,
          (char) => ({
            ...char,
            saveData: {
              ...char.saveData,
              selectedRegion: nextRegionId,
            },
          })
        );
        persistCharacterStore(nextStore);
        return nextStore;
      });
      engineRef.current?.proceedToNextRegion(nextRegionId, updatedSave);
    },
    []
  );

  const handleReturnFromVictoryToLobby = useCallback(() => {
    setSettingsOpen(false);
    setRunExtras(null);
    engineRef.current?.finalizeVictoryAndReturnToLobby(
      activeCharacterRef.current.saveData
    );
  }, []);

  const effectiveHud = useMemo<HUDState>(() => {
    if (!hud.runReward || !runExtras) return hud;
    return {
      ...hud,
      runReward: {
        ...hud.runReward,
        ...runExtras,
      },
    };
  }, [hud, runExtras]);

  const isInRun =
    hud.status === 'PLAYING' ||
    hud.status === 'PAUSED' ||
    hud.status === 'LEVEL_UP' ||
    hud.status === 'VICTORY' ||
    hud.status === 'GAME_OVER';

  return (
    <main
      onContextMenu={(e) => e.preventDefault()}
      className="relative h-dvh w-screen overflow-hidden bg-[#070b10]"
    >
      {/* Isolated Canvas Container */}
      <div className="absolute inset-0">
        <canvas
          ref={canvasRef}
          className="pixelated block h-full w-full touch-none"
        />
      </div>

      {/* Title Screen */}
      {hud.status === 'TITLE' && (
        <TitleScreen
          muted={saveData.settings.muted}
          onStart={handleEnterLobby}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Sanctuary Lobby */}
      {hud.status === 'LOBBY' && (
        <LobbyScreen
          characterStore={characterStore}
          activeCharacter={activeCharacter}
          saveData={saveData}
          hud={hud}
          joystickSize={saveData.settings.joystickSize}
          joystickSensitivity={saveData.settings.joystickSensitivity}
          settingsOpen={settingsOpen}
          externalModalOpen={tutorialOpen || journeyModalOpen}
          activeNpcStation={activeNpcStation}
          onSetActiveNpcStation={setActiveNpcStation}
          onSelectCharacter={handleSelectCharacter}
          onCreateCharacter={handleCreateCharacter}
          onRenameCharacter={handleRenameCharacter}
          onDeleteCharacter={handleDeleteCharacter}
          onJoystickMove={handleJoystickMove}
          onLobbyMovementEnabledChange={handleLobbyMovementEnabledChange}
          onStartMinigame={handleStartMinigame}
          onExitMinigame={handleExitMinigame}
          onBuyMerchantBlessing={handleBuyMerchantBlessing}
          onBuyMerchantLore={handleBuyMerchantLore}
          onDiscoverSecretTerminal={handleDiscoverSecretTerminal}
          onEnterPortal={handleEnterPortal}
          onSelectRegion={handleSelectRegion}
          onSelectDifficulty={handleSelectDifficulty}
          onUnlockWeapon={handleUnlockWeapon}
          onUpgradeWeapon={handleUpgradeWeapon}
          onToggleEquipWeapon={handleToggleEquipWeapon}
          onUnlockEquipSlot={handleUnlockEquipSlot}
          onUpgradeStat={handleUpgradeStat}
          onUnlockPower={handleUnlockPower}
          onUpgradePowerBase={handleUpgradePowerBase}
          onOpenSettings={() => {
            soundEngine.unlock();
            soundEngine.playButton();
            setSettingsOpen(true);
          }}
          onOpenTutorial={() => {
            soundEngine.unlock();
            soundEngine.playButton();
            setTutorialOpen(true);
          }}
          onOpenJourneySummary={() => {
            soundEngine.unlock();
            soundEngine.playButton();
            setJourneyJustRewarded(false);
            setJourneyModalOpen(true);
          }}
        />
      )}

      {/* Lobby Settings Modal */}
      {settingsOpen && hud.status === 'LOBBY' && (
        <SettingsModal
          settings={saveData.settings}
          characterStore={characterStore}
          activeCharacterName={activeCharacter.name}
          onToggleMute={handleToggleMute}
          onToggleDamageNumbers={handleToggleDamageNumbers}
          onChangeMusicVolume={handleChangeMusicVolume}
          onChangeSfxVolume={handleChangeSfxVolume}
          onChangeJoystickSize={handleChangeJoystickSize}
          onChangeJoystickSensitivity={handleChangeJoystickSensitivity}
          onImportBackup={handleImportBackup}
          onOpenTutorial={() => setTutorialOpen(true)}
          onResetSave={handleResetSave}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Interactive Tutorial Modal */}
      {tutorialOpen && hud.status === 'LOBBY' && (
        <TutorialModal onComplete={handleCompleteTutorial} />
      )}

      {/* Journey 1.0 Completion Modal */}
      {journeyModalOpen && hud.status === 'LOBBY' && (
        <JourneyCompletionModal
          activeCharacter={activeCharacter}
          saveData={saveData}
          firstTimeRewarded={journeyJustRewarded}
          onClose={() => {
            setJourneyModalOpen(false);
            setJourneyJustRewarded(false);
          }}
        />
      )}

      {/* Active Gameplay HUD */}
      {isInRun && (
        <GameHUD
          hud={effectiveHud}
          joystickSize={saveData.settings.joystickSize}
          joystickSensitivity={saveData.settings.joystickSensitivity}
          onJoystickMove={handleJoystickMove}
          onTriggerFixedSkill={handleTriggerFixedSkill}
          onPause={handlePause}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Level Up 3-Choice Modal */}
      {hud.status === 'LEVEL_UP' && (
        <LevelUpModal
          level={hud.level}
          choices={hud.upgradeChoices}
          rerollsRemaining={hud.rerollsRemaining}
          onSelect={handleSelectUpgrade}
          onReroll={handleRerollUpgrades}
        />
      )}

      {/* Boss Victory Modal */}
      {hud.status === 'VICTORY' && hud.bossVictory && (
        <BossVictoryModal
          summary={hud.bossVictory}
          onContinueEndless={handleContinueAfterVictory}
          onProceedNextRegion={handleProceedToNextRegion}
          onReturnToLobby={handleReturnFromVictoryToLobby}
        />
      )}

      {/* Pause Modal */}
      {hud.status === 'PAUSED' && (
        <PauseModal
          muted={saveData.settings.muted}
          musicVolume={saveData.settings.musicVolume ?? 0.45}
          sfxVolume={saveData.settings.sfxVolume ?? 0.85}
          autoPaused={hud.autoPaused}
          endlessMode={hud.endlessMode}
          runLevel={hud.level}
          pendingFragments={hud.pendingExtractionRewards?.fragments ?? 0}
          pendingCharacterXp={hud.pendingExtractionRewards?.characterXp ?? 0}
          onResume={handleResume}
          onRestart={handleEnterPortal}
          onToggleMute={handleToggleMute}
          onChangeMusicVolume={handleChangeMusicVolume}
          onChangeSfxVolume={handleChangeSfxVolume}
          onReturnToLobby={handleExtractToLobby}
        />
      )}

      {/* Game Over / Endless Result Modal */}
      {hud.status === 'GAME_OVER' && (
        <GameOverModal
          hud={effectiveHud}
          onRestartExpedition={handleEnterPortal}
          onReturnToLobby={handleEnterLobby}
        />
      )}

      {/* Safe PWA Update Prompt & Offline Banner */}
      <PWAUpdateBanner isInCombat={hud.status === 'PLAYING'} />
    </main>
  );
}
