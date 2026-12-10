import type { CircleTier, ElementId, SelectableElementId } from './elements';
import type { EnemyKind, PowerId } from './types';

export type RegionId =
  | 'ruinas_esquecidas'
  | 'floresta_corrompida'
  | 'complexo_abandonado'
  | 'terras_do_abismo'
  | 'terras_vulcanicas'
  | 'dimensao_fraturada';

export type BossId =
  | 'harbinger_abyss'
  | 'corrupted_matriarch'
  | 'omega_sentinel'
  | 'void_sovereign'
  | 'pyre_colossus'
  | 'rift_architect';

export type DifficultyId = 'normal' | 'hard' | 'nightmare' | 'abyss';

export type BossBehaviorArchetype = 'colossus' | 'artillery' | 'predator' | 'overlord';

export type BossAttackType =
  | 'projectile_barrage'
  | 'radial_explosion'
  | 'shockwave_ring'
  | 'aoe_zones'
  | 'charge_dash'
  | 'leap_slam'
  | 'melee_cleave'
  | 'summon_minions'
  | 'trap_field'
  | 'energy_beam'
  | 'sequence_combo'
  | 'homing_orbs'
  | 'arena_shift';

export type BossAttackEffect =
  | 'none'
  | 'slow'
  | 'bleed'
  | 'pull'
  | 'barrier';

export interface BossAttackDef {
  id: string;
  name: string;
  type: BossAttackType;
  phases: Array<1 | 2 | 3>;
  minRange: number;
  maxRange: number;
  areaRadius: number;
  damageMult: number;
  projectileCount?: number;
  projectileSpeed?: number;
  windupTime: number;
  executeTime: number;
  recoverTime: number;
  cooldown: number;
  visualColor: string;
  additionalEffect?: BossAttackEffect;
  comboFollowupId?: string;
}

export interface BossPhaseConfig {
  phase: 1 | 2 | 3;
  name: string;
  thresholdHpRatio: number; // 1.0, 0.70, 0.35
  speedMult: number;
  attackRateMult: number;
  damageMult: number;
  armorBonus: number;
  resistanceBonus: number;
  visualScale: number;
  auraColor: string;
  tintColor: string;
  preferredRange: number;
  onEnterHealRatio?: number;
  onEnterShieldRatio?: number;
  transitionBanner: string;
  arenaEvent?: BossArenaEventDef;
}

export interface BossArenaEventDef {
  id: string;
  name: string;
  description: string;
  kind: 'hazard_storm' | 'minion_surge' | 'barrier_overcharge' | 'dark_arena_shift';
  duration: number;
  accentColor: string;
}

export interface BossAudioProfile {
  spawnCueId: string;
  phase2CueId: string;
  phase3CueId: string;
  defeatCueId: string;
  themeMusicKey: string;
}

export interface BossRewardPoolEntry {
  id: string;
  kind: 'fragments' | 'weapon_unlock' | 'power_unlock' | 'reroll_bonus' | 'stat_point';
  label: string;
  weight: number;
  amount?: number;
  weaponId?: WeaponId;
  powerId?: PowerId;
  statId?: PermanentStatId;
}

export interface BossRewardTable {
  guaranteedFragments: number;
  firstDefeatWeaponUnlock?: WeaponId;
  firstDefeatPowerUnlock?: PowerId;
  randomRollCount: number;
  randomPool: BossRewardPoolEntry[];
}

export interface BossVictoryRewardItem {
  label: string;
  category: 'guaranteed' | 'rolled' | 'unlock';
  accentColor: string;
}

export interface BossVictorySummary {
  bossId: BossId;
  bossName: string;
  bossTitle: string;
  difficultyName: string;
  fightTime: number;
  hitsTaken: number;
  fragmentsGained: number;
  unlockedRegionId: RegionId | null;
  unlockedRegionName: string | null;
  newlyUnlockedWeapons: WeaponId[];
  newlyUnlockedPowers: PowerId[];
  rewards: BossVictoryRewardItem[];
  totalDamageDealt?: number;
  damageTaken?: number;
  topWeaponName?: string | null;
  topPowerName?: string | null;
}

export interface BossProgressRecord {
  encounters: number;
  defeats: number;
  highestPhaseReached: 1 | 2 | 3;
  bestKillTime: number | null;
  minHitsTaken: number | null;
  highestDifficultyCleared: DifficultyId | null;
}

export type WeaponId =
  | 'pulse_emitter'
  | 'void_scythe'
  | 'crimson_scatter'
  | 'arc_tesla'
  | 'abyssal_mortar'
  | 'orbital_glaives'
  | 'ricochet_chakram'
  | 'homing_lancet'
  | 'spectral_blade'
  | 'runic_revolver'
  | 'orbital_crystals'
  | 'auto_turret'
  | 'rupture_bow'
  | 'wandering_grimoire'
  | 'seismic_hammer'
  | 'katana'
  | 'motosserra'
  | 'marreta'
  | 'arco_composto'
  | 'besta'
  | 'revolver_tatico'
  | 'espingarda'
  | 'fuzil_precisao'
  | 'lanca_chamas'
  | 'bazuca';

export type WeaponAttackType =
  | 'projectile'
  | 'boomerang_cleave'
  | 'cone_burst'
  | 'chain_lightning'
  | 'explosive_mortar'
  | 'orbital'
  | 'ricochet'
  | 'homing'
  | 'spectral_slash'
  | 'turret'
  | 'pierce_arrow'
  | 'grimoire_homing'
  | 'seismic_slam'
  | 'katana_slash'
  | 'chainsaw_shred'
  | 'heavy_smash'
  | 'compound_arrow'
  | 'crossbow_bolt'
  | 'tactical_revolver'
  | 'shotgun_blast'
  | 'sniper_shot'
  | 'flamethrower'
  | 'rocket_launcher';

export type WeaponCategory =
  | 'Energia'
  | 'Corte'
  | 'Impacto'
  | 'Elemental'
  | 'Orbital'
  | 'Precisão'
  | 'Construto'
  | 'Arcano'
  | 'Arma de Fogo'
  | 'Pesado';

export type WeaponRangeClass = 'Curta' | 'Média' | 'Longa';

export type PermanentStatId =
  | 'max_hp'
  | 'global_damage'
  | 'move_speed'
  | 'armor'
  | 'regen'
  | 'crit_chance'
  | 'attack_speed'
  | 'xp_magnet';

// ============================================================================
// CODEX & CHALLENGES
// ============================================================================
export interface CodexSaveState {
  discoveredEnemies: EnemyKind[];
  discoveredBosses: BossId[];
  discoveredSecrets: string[];
  discoveredLore: string[];
  usedWeapons?: WeaponId[];
  usedPowers?: PowerId[];
  elitesDefeated: number;
  enemyKills: Partial<Record<EnemyKind, number>>;
}

export interface ChallengeDef {
  id: string;
  name: string;
  description: string;
  rewardFragments: number;
  secretHint?: string;
  isSecret?: boolean;
}

// ============================================================================
// WEAPONS, ASCENSIONS, SYNERGIES & PROGRESSION STRUCTURES
// ============================================================================
export interface WeaponDef {
  id: WeaponId;
  name: string;
  evolvedName: string;
  category: WeaponCategory;
  rangeClass: WeaponRangeClass;
  element: ElementId;
  circleTier: CircleTier;
  description: string;
  specialText: string;
  levelSteps: [string, string, string, string, string, string];
  attackType: WeaponAttackType;
  accentColor: string;
  unlockCost: number;
  maxLevel: number;
  upgradeBaseCost: number;
  upgradeCostMult: number;
  baseDamage: number;
  baseCooldown: number;
  baseRange: number;
  baseProjectiles: number;
  baseCritChance: number;
  basePierce: number;
  baseRicochet: number;
  baseHoming: number;
  appliesBleed?: boolean;
  appliesSlow?: boolean;
  appliesBurn?: boolean;
  appliesShock?: boolean;
  projectileSpeed: number;
}

export interface WeaponComputedStats {
  damage: number;
  cooldown: number;
  range: number;
  projectiles: number;
  critChance: number;
  pierce: number;
  ricochet: number;
  homing: number;
  aoeRadius: number;
  attackCount: number;
  isEvolved: boolean;
  circleTier: CircleTier;
}

export interface InRunWeaponState {
  id: WeaponId;
  level: number; // 1..6
  ascended: boolean;
  cooldownTimer: number;
}

export interface InRunWeaponModState {
  damageMult: number;
  speedMult: number;
  bonusProjectiles: number;
  rangeMult: number;
  bonusRicochet: number;
  enableHoming: boolean;
  enableBleed: boolean;
  enableSlow: boolean;
  activeSynergies: string[];
}

export interface AscensionCondition {
  minItemLevel: number; // always 6
  minPlayerLevel?: number;
  requiredPartnerPower?: PowerId;
  requiredPartnerWeapon?: WeaponId;
  requiredMinPassiveCount?: number;
}

export interface AscensionDef {
  id: string;
  targetType: 'weapon' | 'power';
  targetId: WeaponId | PowerId;
  ascendedName: string;
  title: string;
  description: string;
  transformationSummary: string;
  accentColor: string;
  condition: AscensionCondition;
  damageMult: number;
  cooldownMult: number;
  rangeMult: number;
  bonusCount: number;
  isImplementedTransform: boolean;
}

export interface SynergyDef {
  id: string;
  name: string;
  description: string;
  requiredWeapon?: WeaponId;
  requiredPower: PowerId;
  anyParanormalPower?: boolean;
  element?: ElementId;
  accentColor: string;
  bonusDamageMult: number;
  bonusSpeedMult: number;
  bonusProjectiles: number;
  bonusRicochet: number;
  appliesBleed?: boolean;
  appliesSlow?: boolean;
  enableHoming?: boolean;
  specialBehaviorText?: string;
}

export interface PermanentStatDef {
  id: PermanentStatId;
  name: string;
  description: string;
  unitLabel: string;
  perLevelBonus: number;
  maxLevel: number;
  baseCost: number;
  costMult: number;
  accentColor: string;
}

export interface MatchHistoryEntry {
  id: string;
  timestamp: number;
  regionId: RegionId;
  difficultyId: DifficultyId;
  elapsedTime: number;
  levelReached: number;
  kills: number;
  bossesDefeated: number;
  elitesDefeated: number;
  totalDamageDealt: number;
  damageTaken: number;
  topWeaponId: WeaponId | null;
  topWeaponName: string | null;
  topWeaponDamage: number;
  topPowerId: PowerId | null;
  topPowerName: string | null;
  topPowerDamage: number;
  fragmentsEarned: number;
  outcome: 'victory' | 'defeat' | 'endless' | 'extracted';
  endlessMode: boolean;
  endlessStageReached?: number;
}

export interface PlayerRecords {
  totalRuns: number;
  bestTime: number;
  bestKills: number;
  totalKills: number;
  totalFragmentsEarned: number;
  totalDamageDealt: number;
  bestDamage: number;
  runHistory: MatchHistoryEntry[];
  endlessBestTime: number;
  endlessBestBosses: number;
  endlessBestKills: number;
  endlessTotalRuns: number;
  endlessBestRegion?: RegionId;
}

export type JoystickSizeOption = 'compact' | 'normal' | 'large';

export interface GameSettings {
  muted: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  showDamageNumbers: boolean;
  joystickSize?: JoystickSizeOption;
  joystickSensitivity?: number; // 0.75..1.4
}

export type MerchantBlessingId = 'xp_surge' | 'extra_reroll' | 'iron_ward';

export interface SaveData {
  version: number;
  fragments: number;
  unlockedWeapons: WeaponId[];
  weaponLevels: Record<WeaponId, number>;
  equippedWeapons: WeaponId[];
  maxEquipSlots: number;
  statUpgrades: Record<PermanentStatId, number>;
  unlockedPowers: PowerId[];
  powerBaseLevels: Record<PowerId, number>;
  bonusRerollsPerLevel: number;
  selectedRegion: RegionId;
  unlockedRegions: RegionId[];
  defeatedBosses: BossId[];
  completedChallenges: string[];
  minigamesCleared: string[];
  activeMerchantBlessing: MerchantBlessingId | null;
  codex: CodexSaveState;
  selectedDifficulty: DifficultyId;
  unlockedDifficulties: DifficultyId[];
  bossProgress: Partial<Record<BossId, BossProgressRecord>>;
  records: PlayerRecords;
  settings: GameSettings;
  tutorialCompleted: boolean;
  journeyCompleted: boolean;
  journeyCompletedAt: number | null;
}

export interface CharacterProfile {
  id: string;
  name: string;
  element: SelectableElementId;
  characterLevel: number;
  characterXp: number;
  createdAt: number;
  saveData: SaveData;
}

export interface CharacterStore {
  storeVersion: number;
  activeCharacterId: string;
  characters: CharacterProfile[];
}

export interface EndlessRunSummary {
  endlessElapsedTime: number;
  totalElapsedTime: number;
  finalLevel: number;
  totalKills: number;
  endlessBossesDefeated: number;
  maxBossStreak: number;
  endlessStageReached: number;
  regionId: RegionId;
  regionName: string;
  totalFragmentsEarned: number;
  isNewBestEndlessTime: boolean;
  isNewBestEndlessBosses: boolean;
  isNewBestEndlessKills: boolean;
  personalBestTime: number;
  personalBestBosses: number;
  personalBestKills: number;
}

export interface RunRewardSummary {
  timeFragments: number;
  killFragments: number;
  xpFragments: number;
  bossFragments: number;
  bossPhaseFragments: number;
  challengeFragments: number;
  regionMultiplier: number;
  difficultyId: DifficultyId;
  difficultyMult: number;
  bossPhaseCountCleared: number;
  totalFragments: number;
  isNewBestTime: boolean;
  isNewBestKills: boolean;
  bossDefeatedName?: string;
  unlockedRegionName?: string;
  newlyUnlockedNames?: string[];
  endlessSummary?: EndlessRunSummary;
}

export interface MapDef {
  id: RegionId;
  name: string;
  description: string;
  worldSize: number;
  unlocked: boolean;
}
