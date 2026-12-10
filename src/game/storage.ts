import { BOSS_CATALOG } from './bosses';
import { createDefaultCodexState } from './codex';
import {
  STARTER_UNLOCKED_POWERS,
  STARTER_UNLOCKED_WEAPONS,
} from './contentRegistry';
import {
  ALL_DIFFICULTY_IDS,
  DIFFICULTY_CATALOG,
  getUnlockedDifficultiesForBossCount,
} from './difficulty';
import {
  isSelectableElement,
  type SelectableElementId,
} from './elements';
import { evaluateEndlessRecords } from './endless';
import { ALL_PERMANENT_STAT_IDS, PERMANENT_STATS_CATALOG } from './metaUpgrades';
import { ALL_POWER_IDS } from './powers';
import type {
  BossId,
  BossProgressRecord,
  CharacterProfile,
  CharacterStore,
  DifficultyId,
  EndlessRunSummary,
  MatchHistoryEntry,
  MerchantBlessingId,
  PermanentStatId,
  RegionId,
  RunRewardSummary,
  SaveData,
  WeaponId,
} from './progressionTypes';
import { ALL_REGION_IDS, REGION_CATALOG } from './regions';
import type { PowerId } from './types';
import { ALL_WEAPON_IDS, WEAPON_CATALOG } from './weapons';

const STORAGE_KEY = 'limiar_roguelite_save_v1';
export const BACKUP_STORAGE_KEY = 'limiar_roguelite_save_backup_v1';
export const BACKUP_FORMAT_ID = 'limiar_save_backup_v1';
export const BACKUP_FORMAT_VERSION = 1;
export const CURRENT_SAVE_VERSION = 9;
export const CURRENT_STORE_VERSION = 10;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const REMOVED_CHALLENGES = new Set(['ch_relic_collector']);
const REMOVED_SECRETS = new Set(['secret_pacto_selado', 'secret_mestre_arsenal']);

export function getCharacterXpRequired(level: number): number {
  const lv = Math.max(1, Math.floor(level));
  return 100 + (lv - 1) * 65;
}

export function grantCharacterXp(
  profile: CharacterProfile,
  xpEarned: number
): CharacterProfile {
  const gained = Math.max(0, Math.floor(xpEarned));
  if (gained <= 0) return profile;

  let level = Math.max(1, Math.floor(profile.characterLevel));
  let xp = Math.max(0, Math.floor(profile.characterXp)) + gained;

  while (level < 99) {
    const req = getCharacterXpRequired(level);
    if (xp < req) break;
    xp -= req;
    level += 1;
  }

  return {
    ...profile,
    characterLevel: level,
    characterXp: xp,
  };
}

export function isCharacterEvolved(profile: CharacterProfile): boolean {
  const s = profile.saveData;
  return (
    profile.characterLevel > 1 ||
    profile.characterXp > 0 ||
    s.records.totalRuns > 0 ||
    s.defeatedBosses.length > 0 ||
    s.fragments !== 40 ||
    s.unlockedWeapons.length > STARTER_UNLOCKED_WEAPONS.length ||
    s.unlockedPowers.length > STARTER_UNLOCKED_POWERS.length
  );
}

export function sanitizeCharacterName(raw: unknown, fallback = 'Sentinela'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().replace(/\s+/g, ' ').slice(0, 24);
  return trimmed.length > 0 ? trimmed : fallback;
}

function generateCharacterId(): string {
  return `char_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function inferLegacyCharacterElement(saveData: SaveData): SelectableElementId {
  for (const wid of saveData.equippedWeapons) {
    const el = WEAPON_CATALOG[wid]?.element;
    if (isSelectableElement(el)) return el;
  }
  for (const wid of saveData.unlockedWeapons) {
    const el = WEAPON_CATALOG[wid]?.element;
    if (isSelectableElement(el)) return el;
  }
  return 'energia';
}

export function createNewCharacter(
  name: string,
  element: SelectableElementId,
  initialSave?: SaveData
): CharacterProfile {
  if (!isSelectableElement(element)) {
    throw new Error('Elemento inválido para criação de personagem. Medo não pode ser selecionado.');
  }
  return {
    id: generateCharacterId(),
    name: sanitizeCharacterName(name, 'Sentinela'),
    element,
    characterLevel: 1,
    characterXp: 0,
    createdAt: Date.now(),
    saveData: sanitizeSaveData(initialSave ?? createDefaultSaveData()),
  };
}

export function createDefaultSaveData(): SaveData {
  const weaponLevels = {} as Record<WeaponId, number>;
  for (const id of ALL_WEAPON_IDS) {
    weaponLevels[id] = 1;
  }

  const statUpgrades = {} as Record<PermanentStatId, number>;
  for (const id of ALL_PERMANENT_STAT_IDS) {
    statUpgrades[id] = 0;
  }

  const powerBaseLevels = {} as Record<PowerId, number>;
  for (const id of ALL_POWER_IDS) {
    powerBaseLevels[id] = 1;
  }

  return {
    version: CURRENT_SAVE_VERSION,
    fragments: 40,
    unlockedWeapons: [...STARTER_UNLOCKED_WEAPONS],
    weaponLevels,
    equippedWeapons: ['pulse_emitter'],
    maxEquipSlots: 2,
    statUpgrades,
    unlockedPowers: [...STARTER_UNLOCKED_POWERS],
    powerBaseLevels,
    bonusRerollsPerLevel: 0,
    selectedRegion: 'ruinas_esquecidas',
    unlockedRegions: ['ruinas_esquecidas'],
    defeatedBosses: [],
    completedChallenges: [],
    minigamesCleared: [],
    activeMerchantBlessing: null,
    codex: createDefaultCodexState(),
    selectedDifficulty: 'normal',
    unlockedDifficulties: ['normal'],
    bossProgress: {},
    records: {
      totalRuns: 0,
      bestTime: 0,
      bestKills: 0,
      totalKills: 0,
      totalFragmentsEarned: 0,
      totalDamageDealt: 0,
      bestDamage: 0,
      runHistory: [],
      endlessBestTime: 0,
      endlessBestBosses: 0,
      endlessBestKills: 0,
      endlessTotalRuns: 0,
    },
    settings: {
      muted: false,
      musicVolume: 0.45,
      sfxVolume: 0.85,
      showDamageNumbers: true,
      joystickSize: 'normal',
      joystickSensitivity: 1,
    },
    tutorialCompleted: false,
    journeyCompleted: false,
    journeyCompletedAt: null,
  };
}

export function sanitizeSaveData(raw: unknown): SaveData {
  const def = createDefaultSaveData();
  if (!raw || typeof raw !== 'object') return def;

  const obj = raw as Record<string, unknown>;

  if (typeof obj.fragments === 'number' && Number.isFinite(obj.fragments) && obj.fragments >= 0) {
    def.fragments = Math.floor(obj.fragments);
  }

  if (typeof obj.maxEquipSlots === 'number' && Number.isFinite(obj.maxEquipSlots)) {
    def.maxEquipSlots = Math.max(2, Math.min(4, Math.floor(obj.maxEquipSlots)));
  }

  if (Array.isArray(obj.unlockedWeapons)) {
    const valid = obj.unlockedWeapons.filter(
      (id): id is WeaponId => typeof id === 'string' && id in WEAPON_CATALOG
    );
    for (const starter of STARTER_UNLOCKED_WEAPONS) {
      if (!valid.includes(starter)) valid.push(starter);
    }
    def.unlockedWeapons = Array.from(new Set(valid));
  }

  if (obj.weaponLevels && typeof obj.weaponLevels === 'object') {
    const levelsObj = obj.weaponLevels as Record<string, unknown>;
    for (const id of ALL_WEAPON_IDS) {
      const val = levelsObj[id];
      if (typeof val === 'number' && Number.isFinite(val)) {
        def.weaponLevels[id] = Math.max(1, Math.min(WEAPON_CATALOG[id].maxLevel, Math.floor(val)));
      }
    }
  }

  if (Array.isArray(obj.equippedWeapons)) {
    const validEquipped = obj.equippedWeapons.filter(
      (id): id is WeaponId =>
        typeof id === 'string' &&
        id in WEAPON_CATALOG &&
        def.unlockedWeapons.includes(id as WeaponId)
    );
    const deduped = Array.from(new Set(validEquipped)).slice(0, def.maxEquipSlots);
    if (deduped.length > 0) {
      def.equippedWeapons = deduped;
    }
  }

  if (obj.statUpgrades && typeof obj.statUpgrades === 'object') {
    const statsObj = obj.statUpgrades as Record<string, unknown>;
    for (const id of ALL_PERMANENT_STAT_IDS) {
      const val = statsObj[id];
      if (typeof val === 'number' && Number.isFinite(val)) {
        def.statUpgrades[id] = Math.max(
          0,
          Math.min(PERMANENT_STATS_CATALOG[id].maxLevel, Math.floor(val))
        );
      }
    }
  }

  if (Array.isArray(obj.unlockedPowers)) {
    const validPowers = obj.unlockedPowers.filter(
      (id): id is PowerId =>
        typeof id === 'string' && ALL_POWER_IDS.includes(id as PowerId)
    );
    for (const starter of STARTER_UNLOCKED_POWERS) {
      if (!validPowers.includes(starter)) validPowers.push(starter);
    }
    def.unlockedPowers = Array.from(new Set(validPowers));
  }

  if (obj.powerBaseLevels && typeof obj.powerBaseLevels === 'object') {
    const pObj = obj.powerBaseLevels as Record<string, unknown>;
    for (const id of ALL_POWER_IDS) {
      const val = pObj[id];
      if (typeof val === 'number' && Number.isFinite(val)) {
        def.powerBaseLevels[id] = Math.max(1, Math.min(3, Math.floor(val)));
      }
    }
  }

  if (
    typeof obj.bonusRerollsPerLevel === 'number' &&
    Number.isFinite(obj.bonusRerollsPerLevel)
  ) {
    def.bonusRerollsPerLevel = Math.max(0, Math.min(3, Math.floor(obj.bonusRerollsPerLevel)));
  }

  if (Array.isArray(obj.unlockedRegions)) {
    const validRegions = obj.unlockedRegions.filter(
      (id): id is RegionId =>
        typeof id === 'string' && ALL_REGION_IDS.includes(id as RegionId)
    );
    if (!validRegions.includes('ruinas_esquecidas')) {
      validRegions.unshift('ruinas_esquecidas');
    }
    def.unlockedRegions = Array.from(new Set(validRegions));
  }

  if (Array.isArray(obj.defeatedBosses)) {
    const validBosses = obj.defeatedBosses.filter(
      (id): id is BossId => typeof id === 'string' && id in BOSS_CATALOG
    );
    def.defeatedBosses = Array.from(new Set(validBosses));
    for (const regionId of ALL_REGION_IDS) {
      const rDef = REGION_CATALOG[regionId];
      if (def.defeatedBosses.includes(rDef.bossId) && rDef.nextRegionId) {
        if (!def.unlockedRegions.includes(rDef.nextRegionId)) {
          def.unlockedRegions.push(rDef.nextRegionId);
        }
      }
    }
  }

  if (
    typeof obj.selectedRegion === 'string' &&
    ALL_REGION_IDS.includes(obj.selectedRegion as RegionId) &&
    def.unlockedRegions.includes(obj.selectedRegion as RegionId)
  ) {
    def.selectedRegion = obj.selectedRegion as RegionId;
  }

  if (Array.isArray(obj.completedChallenges)) {
    def.completedChallenges = Array.from(
      new Set(
        obj.completedChallenges.filter(
          (c): c is string => typeof c === 'string' && !REMOVED_CHALLENGES.has(c)
        )
      )
    );
  }

  if (Array.isArray(obj.minigamesCleared)) {
    def.minigamesCleared = Array.from(
      new Set(obj.minigamesCleared.filter((m): m is string => typeof m === 'string'))
    );
  }

  if (
    obj.activeMerchantBlessing === 'xp_surge' ||
    obj.activeMerchantBlessing === 'extra_reroll' ||
    obj.activeMerchantBlessing === 'iron_ward'
  ) {
    def.activeMerchantBlessing = obj.activeMerchantBlessing as MerchantBlessingId;
  }

  if (obj.codex && typeof obj.codex === 'object') {
    const cx = obj.codex as Record<string, unknown>;
    const cleanEnemies = Array.isArray(cx.discoveredEnemies)
      ? cx.discoveredEnemies.filter(
          (e): e is SaveData['codex']['discoveredEnemies'][number] => typeof e === 'string'
        )
      : def.codex.discoveredEnemies;
    const cleanBosses = Array.isArray(cx.discoveredBosses)
      ? cx.discoveredBosses.filter((b): b is BossId => typeof b === 'string' && b in BOSS_CATALOG)
      : [];
    const cleanSecrets = Array.isArray(cx.discoveredSecrets)
      ? cx.discoveredSecrets.filter(
          (s): s is string => typeof s === 'string' && !REMOVED_SECRETS.has(s)
        )
      : [];
    const cleanLore = Array.isArray(cx.discoveredLore)
      ? cx.discoveredLore.filter((l): l is string => typeof l === 'string')
      : [];
    const elitesDefeated =
      typeof cx.elitesDefeated === 'number' && Number.isFinite(cx.elitesDefeated) && cx.elitesDefeated >= 0
        ? Math.floor(cx.elitesDefeated)
        : 0;
    const cleanKills: SaveData['codex']['enemyKills'] = {};
    if (cx.enemyKills && typeof cx.enemyKills === 'object') {
      for (const [k, v] of Object.entries(cx.enemyKills as Record<string, unknown>)) {
        if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
          cleanKills[k as keyof typeof cleanKills] = Math.floor(v);
        }
      }
    }
    const cleanUsedWeapons = Array.isArray(cx.usedWeapons)
      ? Array.from(
          new Set(
            cx.usedWeapons.filter(
              (w): w is WeaponId => typeof w === 'string' && w in WEAPON_CATALOG
            )
          )
        )
      : [];
    const cleanUsedPowers = Array.isArray(cx.usedPowers)
      ? Array.from(
          new Set(
            cx.usedPowers.filter(
              (p): p is PowerId => typeof p === 'string' && ALL_POWER_IDS.includes(p as PowerId)
            )
          )
        )
      : [];
    def.codex = {
      discoveredEnemies: Array.from(new Set(['crawler', 'stalker', ...cleanEnemies])),
      discoveredBosses: Array.from(new Set(cleanBosses)),
      discoveredSecrets: Array.from(new Set(cleanSecrets)),
      discoveredLore: Array.from(new Set(['lore_limiar_origem', ...cleanLore])),
      usedWeapons: cleanUsedWeapons,
      usedPowers: cleanUsedPowers,
      elitesDefeated,
      enemyKills: cleanKills,
    };
  }

  // v4+ Boss & Difficulty Sanitization (safe migration from v1/v2/v3/v4 saves)
  const autoUnlockedDiffs = getUnlockedDifficultiesForBossCount(def.defeatedBosses.length);
  if (Array.isArray(obj.unlockedDifficulties)) {
    const validDiffs = obj.unlockedDifficulties.filter(
      (d): d is DifficultyId =>
        typeof d === 'string' && ALL_DIFFICULTY_IDS.includes(d as DifficultyId)
    );
    def.unlockedDifficulties = Array.from(new Set([...autoUnlockedDiffs, ...validDiffs]));
  } else {
    def.unlockedDifficulties = autoUnlockedDiffs;
  }

  if (
    typeof obj.selectedDifficulty === 'string' &&
    ALL_DIFFICULTY_IDS.includes(obj.selectedDifficulty as DifficultyId) &&
    def.unlockedDifficulties.includes(obj.selectedDifficulty as DifficultyId)
  ) {
    def.selectedDifficulty = obj.selectedDifficulty as DifficultyId;
  }

  if (obj.bossProgress && typeof obj.bossProgress === 'object') {
    const bpObj = obj.bossProgress as Record<string, unknown>;
    const cleanProgress: Partial<Record<BossId, BossProgressRecord>> = {};
    for (const bid of Object.keys(BOSS_CATALOG) as BossId[]) {
      const entry = bpObj[bid];
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      cleanProgress[bid] = {
        encounters:
          typeof e.encounters === 'number' && Number.isFinite(e.encounters)
            ? Math.max(0, Math.floor(e.encounters))
            : 0,
        defeats:
          typeof e.defeats === 'number' && Number.isFinite(e.defeats)
            ? Math.max(0, Math.floor(e.defeats))
            : 0,
        highestPhaseReached:
          e.highestPhaseReached === 3
            ? 3
            : e.highestPhaseReached === 2
              ? 2
              : 1,
        bestKillTime:
          typeof e.bestKillTime === 'number' && Number.isFinite(e.bestKillTime)
            ? Math.max(0, e.bestKillTime)
            : null,
        minHitsTaken:
          typeof e.minHitsTaken === 'number' && Number.isFinite(e.minHitsTaken)
            ? Math.max(0, Math.floor(e.minHitsTaken))
            : null,
        highestDifficultyCleared:
          typeof e.highestDifficultyCleared === 'string' &&
          ALL_DIFFICULTY_IDS.includes(e.highestDifficultyCleared as DifficultyId)
            ? (e.highestDifficultyCleared as DifficultyId)
            : null,
      };
    }
    def.bossProgress = cleanProgress;
  }

  if (obj.records && typeof obj.records === 'object') {
    const rec = obj.records as Record<string, unknown>;
    if (typeof rec.totalRuns === 'number' && Number.isFinite(rec.totalRuns)) {
      def.records.totalRuns = Math.max(0, Math.floor(rec.totalRuns));
    }
    if (typeof rec.bestTime === 'number' && Number.isFinite(rec.bestTime)) {
      def.records.bestTime = Math.max(0, rec.bestTime);
    }
    if (typeof rec.bestKills === 'number' && Number.isFinite(rec.bestKills)) {
      def.records.bestKills = Math.max(0, Math.floor(rec.bestKills));
    }
    if (typeof rec.totalKills === 'number' && Number.isFinite(rec.totalKills)) {
      def.records.totalKills = Math.max(0, Math.floor(rec.totalKills));
    }
    if (
      typeof rec.totalFragmentsEarned === 'number' &&
      Number.isFinite(rec.totalFragmentsEarned)
    ) {
      def.records.totalFragmentsEarned = Math.max(0, Math.floor(rec.totalFragmentsEarned));
    }
    if (typeof rec.endlessBestTime === 'number' && Number.isFinite(rec.endlessBestTime)) {
      def.records.endlessBestTime = Math.max(0, rec.endlessBestTime);
    }
    if (typeof rec.endlessBestBosses === 'number' && Number.isFinite(rec.endlessBestBosses)) {
      def.records.endlessBestBosses = Math.max(0, Math.floor(rec.endlessBestBosses));
    }
    if (typeof rec.endlessBestKills === 'number' && Number.isFinite(rec.endlessBestKills)) {
      def.records.endlessBestKills = Math.max(0, Math.floor(rec.endlessBestKills));
    }
    if (typeof rec.endlessTotalRuns === 'number' && Number.isFinite(rec.endlessTotalRuns)) {
      def.records.endlessTotalRuns = Math.max(0, Math.floor(rec.endlessTotalRuns));
    }
    if (
      typeof rec.endlessBestRegion === 'string' &&
      ALL_REGION_IDS.includes(rec.endlessBestRegion as RegionId)
    ) {
      def.records.endlessBestRegion = rec.endlessBestRegion as RegionId;
    }
    if (
      typeof rec.totalDamageDealt === 'number' &&
      Number.isFinite(rec.totalDamageDealt)
    ) {
      def.records.totalDamageDealt = Math.max(0, Math.floor(rec.totalDamageDealt));
    }
    if (typeof rec.bestDamage === 'number' && Number.isFinite(rec.bestDamage)) {
      def.records.bestDamage = Math.max(0, Math.floor(rec.bestDamage));
    }
    if (Array.isArray(rec.runHistory)) {
      const cleanHistory: MatchHistoryEntry[] = [];
      for (const item of rec.runHistory.slice(0, 25)) {
        if (!item || typeof item !== 'object') continue;
        const h = item as Record<string, unknown>;
        const regionId =
          typeof h.regionId === 'string' && ALL_REGION_IDS.includes(h.regionId as RegionId)
            ? (h.regionId as RegionId)
            : 'ruinas_esquecidas';
        const difficultyId =
          typeof h.difficultyId === 'string' &&
          ALL_DIFFICULTY_IDS.includes(h.difficultyId as DifficultyId)
            ? (h.difficultyId as DifficultyId)
            : 'normal';
        const outcome: MatchHistoryEntry['outcome'] =
          h.outcome === 'victory' || h.outcome === 'endless' || h.outcome === 'extracted'
            ? h.outcome
            : 'defeat';
        cleanHistory.push({
          id:
            typeof h.id === 'string' && h.id.trim().length > 0
              ? h.id
              : `run_${cleanHistory.length}`,
          timestamp:
            typeof h.timestamp === 'number' && Number.isFinite(h.timestamp)
              ? Math.floor(h.timestamp)
              : Date.now(),
          regionId,
          difficultyId,
          elapsedTime:
            typeof h.elapsedTime === 'number' && Number.isFinite(h.elapsedTime)
              ? Math.max(0, h.elapsedTime)
              : 0,
          levelReached:
            typeof h.levelReached === 'number' && Number.isFinite(h.levelReached)
              ? Math.max(1, Math.floor(h.levelReached))
              : 1,
          kills:
            typeof h.kills === 'number' && Number.isFinite(h.kills)
              ? Math.max(0, Math.floor(h.kills))
              : 0,
          bossesDefeated:
            typeof h.bossesDefeated === 'number' && Number.isFinite(h.bossesDefeated)
              ? Math.max(0, Math.floor(h.bossesDefeated))
              : 0,
          elitesDefeated:
            typeof h.elitesDefeated === 'number' && Number.isFinite(h.elitesDefeated)
              ? Math.max(0, Math.floor(h.elitesDefeated))
              : 0,
          totalDamageDealt:
            typeof h.totalDamageDealt === 'number' && Number.isFinite(h.totalDamageDealt)
              ? Math.max(0, Math.floor(h.totalDamageDealt))
              : 0,
          damageTaken:
            typeof h.damageTaken === 'number' && Number.isFinite(h.damageTaken)
              ? Math.max(0, Math.floor(h.damageTaken))
              : 0,
          topWeaponId:
            typeof h.topWeaponId === 'string' && h.topWeaponId in WEAPON_CATALOG
              ? (h.topWeaponId as WeaponId)
              : null,
          topWeaponName: typeof h.topWeaponName === 'string' ? h.topWeaponName : null,
          topWeaponDamage:
            typeof h.topWeaponDamage === 'number' && Number.isFinite(h.topWeaponDamage)
              ? Math.max(0, Math.floor(h.topWeaponDamage))
              : 0,
          topPowerId:
            typeof h.topPowerId === 'string' && ALL_POWER_IDS.includes(h.topPowerId as PowerId)
              ? (h.topPowerId as PowerId)
              : null,
          topPowerName: typeof h.topPowerName === 'string' ? h.topPowerName : null,
          topPowerDamage:
            typeof h.topPowerDamage === 'number' && Number.isFinite(h.topPowerDamage)
              ? Math.max(0, Math.floor(h.topPowerDamage))
              : 0,
          fragmentsEarned:
            typeof h.fragmentsEarned === 'number' && Number.isFinite(h.fragmentsEarned)
              ? Math.max(0, Math.floor(h.fragmentsEarned))
              : 0,
          outcome,
          endlessMode: Boolean(h.endlessMode),
          endlessStageReached:
            typeof h.endlessStageReached === 'number' && Number.isFinite(h.endlessStageReached)
              ? Math.max(1, Math.floor(h.endlessStageReached))
              : undefined,
        });
      }
      def.records.runHistory = cleanHistory;
    }
  }

  if (obj.settings && typeof obj.settings === 'object') {
    const st = obj.settings as Record<string, unknown>;
    if (typeof st.muted === 'boolean') def.settings.muted = st.muted;
    if (typeof st.musicVolume === 'number' && Number.isFinite(st.musicVolume)) {
      def.settings.musicVolume = Math.max(0, Math.min(1, st.musicVolume));
    }
    if (typeof st.sfxVolume === 'number' && Number.isFinite(st.sfxVolume)) {
      def.settings.sfxVolume = Math.max(0, Math.min(1, st.sfxVolume));
    }
    if (typeof st.showDamageNumbers === 'boolean') {
      def.settings.showDamageNumbers = st.showDamageNumbers;
    }
    if (
      st.joystickSize === 'compact' ||
      st.joystickSize === 'normal' ||
      st.joystickSize === 'large'
    ) {
      def.settings.joystickSize = st.joystickSize;
    }
    if (
      typeof st.joystickSensitivity === 'number' &&
      Number.isFinite(st.joystickSensitivity)
    ) {
      def.settings.joystickSensitivity = Math.max(
        0.75,
        Math.min(1.4, Number(st.joystickSensitivity.toFixed(2)))
      );
    }
  }

  // Existing players with real progress never get forced into the first-time tutorial
  const hasLegacyProgress =
    def.records.totalRuns > 0 ||
    def.defeatedBosses.length > 0 ||
    def.unlockedWeapons.length > STARTER_UNLOCKED_WEAPONS.length ||
    def.unlockedPowers.length > STARTER_UNLOCKED_POWERS.length ||
    def.fragments !== 40 ||
    def.unlockedRegions.length > 1 ||
    def.completedChallenges.length > 0;
  if (typeof obj.tutorialCompleted === 'boolean') {
    def.tutorialCompleted = obj.tutorialCompleted || hasLegacyProgress;
  } else {
    def.tutorialCompleted = hasLegacyProgress;
  }

  if (typeof obj.journeyCompleted === 'boolean') {
    def.journeyCompleted = obj.journeyCompleted;
  }
  if (typeof obj.journeyCompletedAt === 'number' && Number.isFinite(obj.journeyCompletedAt)) {
    def.journeyCompletedAt = Math.floor(obj.journeyCompletedAt);
  }

  def.version = CURRENT_SAVE_VERSION;
  return def;
}

export function appendMatchHistory(
  prevHistory: MatchHistoryEntry[] | undefined,
  entry: MatchHistoryEntry
): MatchHistoryEntry[] {
  return [entry, ...(prevHistory ?? [])].slice(0, 25);
}

export function createDefaultCharacterStore(): CharacterStore {
  const starter: CharacterProfile = {
    id: 'char_starter_1',
    name: 'Sentinela Inicial',
    element: 'energia',
    characterLevel: 1,
    characterXp: 0,
    createdAt: Date.now(),
    saveData: createDefaultSaveData(),
  };
  return {
    storeVersion: CURRENT_STORE_VERSION,
    activeCharacterId: starter.id,
    characters: [starter],
  };
}

export function sanitizeCharacterStore(raw: unknown): CharacterStore {
  if (!raw || typeof raw !== 'object') {
    return createDefaultCharacterStore();
  }

  const obj = raw as Record<string, unknown>;

  // Multi-character store (v10+)
  if (Array.isArray(obj.characters)) {
    const seenIds = new Set<string>();
    const cleanChars: CharacterProfile[] = [];

    for (const item of obj.characters) {
      if (!item || typeof item !== 'object') continue;
      try {
        const entry = item as Record<string, unknown>;
        const saveData = sanitizeSaveData(entry.saveData);
        let id =
          typeof entry.id === 'string' && entry.id.trim().length > 0
            ? entry.id.trim()
            : generateCharacterId();
        while (seenIds.has(id)) {
          id = generateCharacterId();
        }
        seenIds.add(id);

        const element = isSelectableElement(entry.element)
          ? entry.element
          : inferLegacyCharacterElement(saveData);
        const characterLevel =
          typeof entry.characterLevel === 'number' && Number.isFinite(entry.characterLevel)
            ? Math.max(1, Math.min(99, Math.floor(entry.characterLevel)))
            : 1;
        const characterXp =
          typeof entry.characterXp === 'number' && Number.isFinite(entry.characterXp)
            ? Math.max(0, Math.floor(entry.characterXp))
            : 0;
        const createdAt =
          typeof entry.createdAt === 'number' && Number.isFinite(entry.createdAt)
            ? Math.floor(entry.createdAt)
            : Date.now();

        if (characterLevel > 1 || characterXp > 0) {
          saveData.tutorialCompleted = true;
        }

        cleanChars.push({
          id,
          name: sanitizeCharacterName(entry.name, `Sentinela ${cleanChars.length + 1}`),
          element,
          characterLevel,
          characterXp,
          createdAt,
          saveData,
        });
      } catch {
        // Isolate corrupted character entry so remaining valid characters are never lost
      }
    }

    if (cleanChars.length === 0) {
      return createDefaultCharacterStore();
    }

    const activeId =
      typeof obj.activeCharacterId === 'string' &&
      cleanChars.some((c) => c.id === obj.activeCharacterId)
        ? obj.activeCharacterId
        : cleanChars[0].id;

    return {
      storeVersion: CURRENT_STORE_VERSION,
      activeCharacterId: activeId,
      characters: cleanChars,
    };
  }

  // Legacy single-character save (v1..v9) -> preserve 100% of data in slot 0
  const legacySave = sanitizeSaveData(obj);
  const inferredElement = inferLegacyCharacterElement(legacySave);
  const legacyLevel = Math.max(
    1,
    Math.min(
      30,
      1 +
        Math.floor(legacySave.records.totalRuns / 2) +
        legacySave.defeatedBosses.length
    )
  );
  if (legacyLevel > 1) {
    legacySave.tutorialCompleted = true;
  }
  const migratedChar: CharacterProfile = {
    id: 'char_migrated_1',
    name: 'Sentinela Primordial',
    element: inferredElement,
    characterLevel: legacyLevel,
    characterXp: 0,
    createdAt: Date.now(),
    saveData: legacySave,
  };

  return {
    storeVersion: CURRENT_STORE_VERSION,
    activeCharacterId: migratedChar.id,
    characters: [migratedChar],
  };
}

export function getActiveCharacter(store: CharacterStore): CharacterProfile {
  return (
    store.characters.find((c) => c.id === store.activeCharacterId) ?? store.characters[0]
  );
}

export function addCharacterToStore(
  store: CharacterStore,
  name: string,
  element: SelectableElementId
): { store: CharacterStore; created: CharacterProfile } {
  const activeChar = getActiveCharacter(store);
  const freshSave = createDefaultSaveData();
  if (activeChar) {
    freshSave.settings = { ...activeChar.saveData.settings };
    if (activeChar.saveData.tutorialCompleted) {
      freshSave.tutorialCompleted = true;
    }
  }
  const created = createNewCharacter(name, element, freshSave);
  return {
    created,
    store: {
      ...store,
      storeVersion: CURRENT_STORE_VERSION,
      activeCharacterId: created.id,
      characters: [...store.characters, created],
    },
  };
}

export function switchCharacterInStore(
  store: CharacterStore,
  characterId: string
): CharacterStore {
  if (!store.characters.some((c) => c.id === characterId)) return store;
  return {
    ...store,
    storeVersion: CURRENT_STORE_VERSION,
    activeCharacterId: characterId,
  };
}

export function updateCharacterInStore(
  store: CharacterStore,
  characterId: string,
  updater: (char: CharacterProfile) => CharacterProfile
): CharacterStore {
  return {
    ...store,
    storeVersion: CURRENT_STORE_VERSION,
    characters: store.characters.map((c) => (c.id === characterId ? updater(c) : c)),
  };
}

export function deleteCharacterFromStore(
  store: CharacterStore,
  characterId: string
): CharacterStore {
  if (store.characters.length <= 1) return store;
  const remaining = store.characters.filter((c) => c.id !== characterId);
  if (remaining.length === store.characters.length) return store;
  const nextActiveId =
    store.activeCharacterId === characterId ? remaining[0].id : store.activeCharacterId;
  return {
    ...store,
    storeVersion: CURRENT_STORE_VERSION,
    activeCharacterId: nextActiveId,
    characters: remaining,
  };
}

export function resetCharacterInStore(
  store: CharacterStore,
  characterId: string
): CharacterStore {
  return updateCharacterInStore(store, characterId, (char) => {
    const freshSave = createDefaultSaveData();
    freshSave.settings = { ...char.saveData.settings };
    freshSave.tutorialCompleted = char.saveData.tutorialCompleted;
    return {
      ...char,
      characterLevel: 1,
      characterXp: 0,
      saveData: freshSave,
    };
  });
}

export function renameCharacterInStore(
  store: CharacterStore,
  characterId: string,
  newName: string
): { ok: true; store: CharacterStore } | { ok: false; error: string } {
  const cleaned =
    typeof newName === 'string'
      ? newName.trim().replace(/\s+/g, ' ').slice(0, 24)
      : '';
  if (cleaned.length < 2) {
    return { ok: false, error: 'Informe um nome com pelo menos 2 caracteres.' };
  }
  if (!store.characters.some((c) => c.id === characterId)) {
    return { ok: false, error: 'Personagem não encontrado.' };
  }
  return {
    ok: true,
    store: updateCharacterInStore(store, characterId, (char) => ({
      ...char,
      name: cleaned,
    })),
  };
}

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

function tryParseStoreCandidate(raw: string | null): CharacterStore | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.characters)) {
      const sanitized = sanitizeCharacterStore(parsed);
      const hasValidRaw = obj.characters.some(
        (c) => Boolean(c) && typeof c === 'object'
      );
      if (!hasValidRaw || sanitized.characters.length === 0) {
        return null;
      }
      return sanitized;
    }
    // Legacy v1..v9 single-character save check
    const looksLegacy =
      typeof obj.fragments === 'number' ||
      Array.isArray(obj.unlockedWeapons) ||
      typeof obj.version === 'number';
    if (!looksLegacy) return null;
    return sanitizeCharacterStore(parsed);
  } catch {
    return null;
  }
}

export function loadCharacterStore(storage?: StorageLike): CharacterStore {
  const target = resolveStorage(storage);
  if (!target) {
    return createDefaultCharacterStore();
  }

  try {
    const primaryRaw = target.getItem(STORAGE_KEY);
    if (primaryRaw) {
      const primaryStore = tryParseStoreCandidate(primaryRaw);
      if (primaryStore) {
        persistCharacterStore(primaryStore, target);
        return primaryStore;
      }
    }

    // Attempt recovery from rolling local backup if primary save is missing or corrupted
    const backupRaw = target.getItem(BACKUP_STORAGE_KEY);
    if (backupRaw) {
      const recovered = tryParseStoreCandidate(backupRaw);
      if (recovered) {
        try {
          target.setItem(STORAGE_KEY, JSON.stringify(recovered));
        } catch {
          // Ignore quota error during recovery write
        }
        return recovered;
      }
    }

    const fresh = createDefaultCharacterStore();
    persistCharacterStore(fresh, target);
    return fresh;
  } catch {
    return createDefaultCharacterStore();
  }
}

export function persistCharacterStore(store: CharacterStore, storage?: StorageLike): void {
  const target = resolveStorage(storage);
  if (!target) return;
  if (!store || !Array.isArray(store.characters) || store.characters.length === 0) {
    return;
  }

  try {
    const serialized = JSON.stringify(store);
    const prevRaw = target.getItem(STORAGE_KEY);
    const prevValid = tryParseStoreCandidate(prevRaw);
    if (prevRaw && prevValid) {
      target.setItem(BACKUP_STORAGE_KEY, prevRaw);
    } else if (!target.getItem(BACKUP_STORAGE_KEY)) {
      target.setItem(BACKUP_STORAGE_KEY, serialized);
    }
    target.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota errors gracefully without wiping existing data
  }
}

export interface SaveBackupPayload {
  app: 'LIMIAR';
  format: typeof BACKUP_FORMAT_ID;
  backupVersion: number;
  storeVersion: number;
  exportedAt: string;
  characterCount: number;
  store: CharacterStore;
}

export interface BackupValidationSummary {
  backupVersion: number;
  exportedAt: string | null;
  characterCount: number;
  activeCharacterName: string;
  totalFragments: number;
  totalRuns: number;
}

export type BackupParseResult =
  | { ok: true; store: CharacterStore; summary: BackupValidationSummary }
  | { ok: false; error: string };

export function exportCharacterStoreBackup(store: CharacterStore): string {
  const cleanStore = sanitizeCharacterStore(store);
  const payload: SaveBackupPayload = {
    app: 'LIMIAR',
    format: BACKUP_FORMAT_ID,
    backupVersion: BACKUP_FORMAT_VERSION,
    storeVersion: CURRENT_STORE_VERSION,
    exportedAt: new Date().toISOString(),
    characterCount: cleanStore.characters.length,
    store: cleanStore,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseAndValidateBackupFile(rawText: string): BackupParseResult {
  if (typeof rawText !== 'string' || rawText.trim().length === 0) {
    return { ok: false, error: 'O arquivo selecionado está vazio.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'Arquivo inválido: não foi possível ler a estrutura JSON do backup.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'Arquivo incompatível: estrutura principal de backup ausente.',
    };
  }

  const root = parsed as Record<string, unknown>;
  if (root.app !== 'LIMIAR' || root.format !== BACKUP_FORMAT_ID) {
    return {
      ok: false,
      error: 'Este arquivo não corresponde a um backup válido do LIMIAR.',
    };
  }

  if (
    typeof root.backupVersion !== 'number' ||
    !Number.isFinite(root.backupVersion) ||
    root.backupVersion < 1 ||
    root.backupVersion > BACKUP_FORMAT_VERSION
  ) {
    return {
      ok: false,
      error: 'Versão de backup incompatível com esta versão do aplicativo.',
    };
  }

  if (!root.store || typeof root.store !== 'object' || Array.isArray(root.store)) {
    return {
      ok: false,
      error: 'Backup incompleto: bloco de personagens ausente.',
    };
  }

  const rawStore = root.store as Record<string, unknown>;
  if (!Array.isArray(rawStore.characters) || rawStore.characters.length === 0) {
    return {
      ok: false,
      error: 'Backup incompleto: nenhum personagem salvo encontrado no arquivo.',
    };
  }

  for (const ch of rawStore.characters) {
    if (!ch || typeof ch !== 'object' || Array.isArray(ch)) {
      return {
        ok: false,
        error: 'Backup corrompido: registro de personagem inválido.',
      };
    }
    const chObj = ch as Record<string, unknown>;
    if (
      typeof chObj.id !== 'string' ||
      chObj.id.trim().length === 0 ||
      typeof chObj.name !== 'string' ||
      chObj.name.trim().length === 0 ||
      !chObj.saveData ||
      typeof chObj.saveData !== 'object' ||
      Array.isArray(chObj.saveData)
    ) {
      return {
        ok: false,
        error:
          'Backup incompleto ou corrompido: dados obrigatórios de personagem estão ausentes.',
      };
    }
  }

  const cleanStore = sanitizeCharacterStore(rawStore);
  if (cleanStore.characters.length !== rawStore.characters.length) {
    return {
      ok: false,
      error:
        'Backup corrompido: parte dos personagens não pôde ser validada com segurança.',
    };
  }

  const activeChar = getActiveCharacter(cleanStore);
  const totalFragments = cleanStore.characters.reduce(
    (sum, c) => sum + c.saveData.fragments,
    0
  );
  const totalRuns = cleanStore.characters.reduce(
    (sum, c) => sum + c.saveData.records.totalRuns,
    0
  );

  return {
    ok: true,
    store: cleanStore,
    summary: {
      backupVersion: root.backupVersion,
      exportedAt: typeof root.exportedAt === 'string' ? root.exportedAt : null,
      characterCount: cleanStore.characters.length,
      activeCharacterName: activeChar.name,
      totalFragments,
      totalRuns,
    },
  };
}

export function applyImportedCharacterStore(
  importedStore: CharacterStore,
  storage?: StorageLike
): { ok: true; store: CharacterStore } | { ok: false; error: string } {
  const target = resolveStorage(storage);
  const cleanStore = sanitizeCharacterStore(importedStore);
  if (cleanStore.characters.length === 0) {
    return {
      ok: false,
      error: 'Importação cancelada: nenhum personagem válido encontrado.',
    };
  }

  if (!target) {
    return { ok: true, store: cleanStore };
  }

  const previousPrimary = target.getItem(STORAGE_KEY);
  const previousBackup = target.getItem(BACKUP_STORAGE_KEY);

  try {
    const serialized = JSON.stringify(cleanStore);
    if (previousPrimary && tryParseStoreCandidate(previousPrimary)) {
      target.setItem(BACKUP_STORAGE_KEY, previousPrimary);
    }
    target.setItem(STORAGE_KEY, serialized);

    const verify = tryParseStoreCandidate(target.getItem(STORAGE_KEY));
    if (!verify || verify.characters.length !== cleanStore.characters.length) {
      throw new Error('Verification mismatch after import');
    }

    return { ok: true, store: verify };
  } catch {
    try {
      if (previousPrimary !== null) {
        target.setItem(STORAGE_KEY, previousPrimary);
      }
      if (previousBackup !== null) {
        target.setItem(BACKUP_STORAGE_KEY, previousBackup);
      }
    } catch {
      // Ignore secondary rollback errors
    }
    return {
      ok: false,
      error:
        'Não foi possível concluir a importação com segurança. O progresso anterior foi preservado.',
    };
  }
}

export function loadSaveData(): SaveData {
  return getActiveCharacter(loadCharacterStore()).saveData;
}

export function persistSaveData(data: SaveData): void {
  const current = loadCharacterStore();
  const next = updateCharacterInStore(current, current.activeCharacterId, (char) => ({
    ...char,
    saveData: sanitizeSaveData(data),
  }));
  persistCharacterStore(next);
}

export interface EndlessRewardContext {
  endlessMode: boolean;
  endlessElapsedTime: number;
  endlessBossesDefeated: number;
  maxBossStreak: number;
  endlessStageReached: number;
  regionId: RegionId;
  regionName: string;
}

export function calculateRunRewards(
  elapsedTime: number,
  kills: number,
  level: number,
  totalXpCollected: number,
  prevRecords: SaveData['records'],
  regionMultiplier = 1,
  bossFragments = 0,
  bossDefeatedName?: string,
  unlockedRegionName?: string,
  difficultyId: DifficultyId = 'normal',
  bossPhaseFragments = 0,
  bossPhaseCountCleared = 0,
  endlessContext?: EndlessRewardContext
): RunRewardSummary {
  const difficultyMult = DIFFICULTY_CATALOG[difficultyId]?.rewardMult ?? 1;
  const totalEnvMult = regionMultiplier * difficultyMult;

  const timeFragments = Math.floor(elapsedTime * 0.55 * totalEnvMult);
  const killFragments = Math.floor(kills * 0.45 * totalEnvMult);
  const xpFragments = Math.max(
    0,
    Math.floor(((level - 1) * 4 + Math.floor(totalXpCollected * 0.1)) * totalEnvMult)
  );
  let totalFragments =
    timeFragments + killFragments + xpFragments + bossFragments + bossPhaseFragments;

  if (totalFragments === 0 && (kills > 0 || elapsedTime >= 5)) {
    totalFragments = 3;
  }

  let endlessSummary: EndlessRunSummary | undefined;
  if (endlessContext?.endlessMode) {
    const check = evaluateEndlessRecords(
      endlessContext.endlessElapsedTime,
      endlessContext.endlessBossesDefeated,
      kills,
      prevRecords
    );
    endlessSummary = {
      endlessElapsedTime: endlessContext.endlessElapsedTime,
      totalElapsedTime: elapsedTime,
      finalLevel: level,
      totalKills: kills,
      endlessBossesDefeated: endlessContext.endlessBossesDefeated,
      maxBossStreak: endlessContext.maxBossStreak,
      endlessStageReached: endlessContext.endlessStageReached,
      regionId: endlessContext.regionId,
      regionName: endlessContext.regionName,
      totalFragmentsEarned: totalFragments,
      isNewBestEndlessTime: check.isNewBestTime,
      isNewBestEndlessBosses: check.isNewBestBosses,
      isNewBestEndlessKills: check.isNewBestKills,
      personalBestTime: Math.max(prevRecords.endlessBestTime ?? 0, endlessContext.endlessElapsedTime),
      personalBestBosses: Math.max(
        prevRecords.endlessBestBosses ?? 0,
        endlessContext.endlessBossesDefeated
      ),
      personalBestKills: Math.max(prevRecords.endlessBestKills ?? 0, kills),
    };
  }

  return {
    timeFragments,
    killFragments,
    xpFragments,
    bossFragments,
    bossPhaseFragments,
    challengeFragments: 0,
    regionMultiplier,
    difficultyId,
    difficultyMult,
    bossPhaseCountCleared,
    totalFragments,
    isNewBestTime: elapsedTime > prevRecords.bestTime && elapsedTime >= 3,
    isNewBestKills: kills > prevRecords.bestKills && kills > 0,
    bossDefeatedName,
    unlockedRegionName,
    endlessSummary,
  };
}

export function calculateCharacterRunXp(params: {
  elapsedTime: number;
  kills: number;
  level: number;
  defeatedBossCount: number;
  elitesDefeated: number;
}): number {
  return Math.max(
    15,
    Math.floor(params.elapsedTime * 0.65) +
      Math.floor(params.kills * 0.25) +
      Math.max(0, params.level - 1) * 10 +
      params.defeatedBossCount * 90 +
      params.elitesDefeated * 18
  );
}
