import type { CircleTier, ElementId, SelectableElementId } from './elements';
import type { FixedSkillId } from './elementalSkills';
import type {
  BossId,
  BossVictorySummary,
  DifficultyId,
  RegionId,
  RunRewardSummary,
  WeaponId,
} from './progressionTypes';

export interface DamageSourceInfo {
  kind: 'weapon' | 'power' | 'skill' | 'other';
  id?: string;
}

export type GameStatus =
  | 'TITLE'
  | 'LOBBY'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_UP'
  | 'VICTORY'
  | 'GAME_OVER';

export type EnemyKind =
  | 'crawler'
  | 'drone'
  | 'automaton'
  | 'abyssal'
  | 'stalker'
  | 'spitter'
  | 'brute'
  | 'leaper'
  | 'wraith'
  | 'summoner'
  | 'parasite'
  | 'bomber'
  | 'hunter'
  | 'devourer'
  | 'protector'
  | 'escriba_dourado'
  | 'centelha_caotica'
  | 'espectro_cinzento'
  | 'fera_sanguinaria'
  | 'arauto_do_medo';

export type EliteModifierId =
  | 'regenerating'
  | 'shielded'
  | 'explosive'
  | 'swift'
  | 'summoner';

export type PowerId =
  | 'shadow_blade'
  | 'blood_explosion'
  | 'dark_chains'
  | 'abyss_spikes'
  | 'soul_swarm'
  | 'death_aura'
  | 'life_drain'
  | 'phantom_step'
  | 'ruin_mark'
  | 'gravity_field'
  | 'dimensional_rift'
  | 'temporal_echo'
  | 'proliferation'
  | 'abyssal_reflection'
  | 'overload'
  | 'vital_rupture'
  | 'echo_swarm'
  | 'time_dilation'
  | 'spectral_passage'
  | 'amaldicoar_arma'
  | 'tecer_ilusao'
  | 'coincidencia_forcada'
  | 'eletrocussao'
  | 'desacelerar_impacto'
  | 'cicatrizacao'
  | 'armadura_de_sangue'
  | 'purgatorio'
  | 'cineraria';

export type PowerCategory =
  | 'Ofensivo'
  | 'Defensivo'
  | 'Controle'
  | 'Mobilidade'
  | 'Suporte'
  | 'Invocação'
  | 'Passivo'
  | 'Temporal'
  | 'Dimensional'
  | 'Ritual'
  | 'Paranormal';

export type PassiveUpgradeId =
  | 'p_damage'
  | 'p_attack_speed'
  | 'p_move_speed'
  | 'p_max_hp'
  | 'p_regen'
  | 'p_crit_chance'
  | 'p_crit_damage'
  | 'p_magnet'
  | 'p_cooldown'
  | 'p_duration'
  | 'p_armor';

export type BaseUpgradeId = PassiveUpgradeId;

export type WeaponModUpgradeId =
  | 'wmod:damage'
  | 'wmod:speed'
  | 'wmod:count'
  | 'wmod:range'
  | 'wmod:ricochet'
  | 'wmod:homing'
  | 'wmod:bleed'
  | 'wmod:slow';

export type PowerUpgradeVariant =
  | 'unlock'
  | 'damage'
  | 'count'
  | 'range'
  | 'cooldown'
  | 'duration'
  | 'special';

export type UpgradeId =
  | BaseUpgradeId
  | WeaponModUpgradeId
  | `weapon_acquire:${WeaponId}`
  | `weapon_level:${WeaponId}`
  | `weapon_ascend:${WeaponId}`
  | `power_level:${PowerId}`
  | `power_ascend:${PowerId}`
  | `synergy:${string}`
  | `${PowerId}:${PowerUpgradeVariant}`;

export interface UpgradeOption {
  id: UpgradeId;
  title: string;
  description: string;
  effectText?: string;
  category:
    | 'Arma'
    | 'Evolução de Arma'
    | 'Poder'
    | 'Ascensão Suprema'
    | 'Sinergia'
    | 'Passiva'
    | 'Habilidade';
  maxLevel: number;
  currentLevel: number;
  nextLevel?: number;
  isAscension?: boolean;
  accentColor: string;
  element?: ElementId;
  circleTier?: CircleTier;
  nextCircleTier?: CircleTier;
  isMaxEvolution?: boolean;
  weaponId?: WeaponId;
  powerId?: PowerId;
  powerCategory?: PowerCategory;
  synergyId?: string;
  hasAffinity?: boolean;
  affinityText?: string;
}

export interface PowerInstanceState {
  id: PowerId;
  level: number; // 1..6
  circleTier?: CircleTier;
  ascended: boolean;
  cooldownTimer: number;
  maxCooldown: number;
  damage: number;
  range: number;
  count: number;
  duration: number;
  specialTier: number;
  activationCount?: number;
  progressiveDamageBonus?: number;
}

export interface FixedSkillRuntimeState {
  id: FixedSkillId;
  name: string;
  shortName: string;
  element: SelectableElementId;
  accentColor: string;
  usesLeft: number;
  maxUses: number;
  activeTimer: number;
  maxDuration: number;
  cooldownTimer: number;
  maxCooldown: number;
}

export interface FixedSkillHUDState extends FixedSkillRuntimeState {
  ready: boolean;
  unlimitedUses?: boolean;
}

export interface PlayerState {
  characterName: string;
  characterLevel: number;
  element: SelectableElementId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  facing: 1 | -1;
  walkTimer: number;
  walkFrame: number;
  invulnTimer: number;
  hitFlashTimer: number;
  phantomDashTimer: number;
  // Base auto-weapon fallback stats
  fireCooldown: number;
  fireInterval: number;
  damage: number;
  projectileCount: number;
  projectileSpeed: number;
  pierce: number;
  attackRange: number;
  // Permanent + In-run passive modifiers
  armor: number;
  regen: number;
  critChance: number;
  critDamage: number;
  globalDamageMult: number;
  attackSpeedMult: number;
  cooldownReduction: number; // 0..0.45
  effectDurationMult: number; // 1.0+
  equippedWeapons: WeaponId[];
  // Progression
  level: number;
  xp: number;
  totalXpCollected: number;
  xpToNext: number;
  magnetRadius: number;
  // Legacy / primary active skill summary synced with fixedSkills[0]
  skillName: string;
  skillColor: string;
  skillCooldown: number;
  skillMaxCooldown: number;
  skillRadius: number;
  skillDamage: number;
  // Two Fixed Elemental Powers per run
  fixedSkills: [FixedSkillRuntimeState, FixedSkillRuntimeState];
  bloodLinkTimer: number;
  bloodLinkEnemyId: number | null;
  bloodLinkIsBoss: boolean;
  bloodClawTimer: number;
  bloodClawTickTimer: number;
  decayFogTimer: number;
  decayFogTickTimer: number;
  mortalSpeedTimer: number;
  ecoDolorTimer: number;
  cursedBlessingTimer: number;
  cursedBlessingTickTimer: number;
  // Orbiting tech blades / crystals
  orbitCount: number;
  orbitAngle: number;
  orbitDamage: number;
  // Paranormal active buffs (Cicatrização, Armadura de Sangue, Amaldiçoar Arma, Coincidência Forçada, Cinerária)
  shield: number;
  maxShield: number;
  shieldTimer: number;
  thornsDamage: number;
  damageReduction: number;
  tempRegenTimer: number;
  tempRegenRate: number;
  dodgeChance: number;
  curseWeaponTimer: number;
  curseWeaponBonus: number;
  cinerariaTimer: number;
  cinerariaAmp: number;
  coincidenceTimer: number;
  // Visual target indicator
  targetId: number | null;
}

export type EnemyAIState = 'chase' | 'windup' | 'leaping' | 'recover' | 'fusing';

export interface Enemy {
  id: number;
  kind: EnemyKind;
  element: ElementId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  xpValue: number;
  facing: 1 | -1;
  animTimer: number;
  hitFlash: number;
  knockbackX: number;
  knockbackY: number;
  orbitHitCooldown: number;
  // Supernatural & Paranormal status effects (8 combat effects)
  rootedTimer: number;
  slowTimer: number;
  bleedTimer: number;
  bleedTickTimer: number;
  bleedDamage: number;
  burnTimer: number;
  burnTickTimer: number;
  burnDamage: number;
  shockTimer: number;
  shockTickTimer: number;
  shockDamage: number;
  vulnerableTimer: number;
  confusedTimer: number;
  markedTimer: number;
  vitalRuptureTimer: number;
  vitalRuptureStoredDmg: number;
  vitalRuptureThreshold: number;
  vitalRuptureDetonateDmg: number;
  // Specialized enemy behavior state
  aiState: EnemyAIState;
  aiTimer: number;
  actionCooldown: number;
  leapDirX: number;
  leapDirY: number;
  phaseOffset: number;
  scale: number;
  devourCount: number;
  fuseTimer: number;
  latchTimer: number;
  flankSign: 1 | -1;
  isSummoned?: boolean;
  isElite?: boolean;
  eliteModifiers?: EliteModifierId[];
  eliteShield?: number;
  maxEliteShield?: number;
  protectedTimer?: number;
  isRareEventTarget?: boolean;
  isMinigameDummy?: boolean;
  mindControlledTimer?: number;
  mindControlAttackCooldown?: number;
  weakenedTimer?: number;
  bleedSource?: DamageSourceInfo;
  burnSource?: DamageSourceInfo;
  shockSource?: DamageSourceInfo;
}

export type BossAIState = 'positioning' | 'windup' | 'executing' | 'recovering';

export interface BossRuntimeState {
  id: BossId;
  name: string;
  title: string;
  category: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  scale: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  speed: number;
  damage: number;
  armor: number;
  resistance: number;
  phase: 1 | 2 | 3;
  phaseName: string;
  clearedPhases: number[];
  phaseInvulnTimer: number;
  facing: 1 | -1;
  animTimer: number;
  hitFlash: number;
  aiState: BossAIState;
  aiStateTimer: number;
  attackTimer: number;
  currentAttackId: string | null;
  lastAttackId: string | null;
  attackCooldowns: Record<string, number>;
  comboQueue: string[];
  windupDuration: number;
  windupX: number;
  windupY: number;
  windupAngle: number;
  patternIndex: number;
  enraged: boolean;
  accentColor: string;
  auraColor: string;
  rootedTimer: number;
  slowTimer: number;
  bleedTimer: number;
  bleedTickTimer: number;
  bleedDamage: number;
  burnTimer: number;
  burnTickTimer: number;
  burnDamage: number;
  shockTimer: number;
  shockTickTimer: number;
  shockDamage: number;
  confusedTimer: number;
  markedTimer: number;
  vitalRuptureTimer: number;
  vitalRuptureStoredDmg: number;
  vitalRuptureThreshold: number;
  vitalRuptureDetonateDmg: number;
  orbitHitCooldown: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  leapStartX: number;
  leapStartY: number;
  leapTargetX: number;
  leapTargetY: number;
  leapDuration: number;
  leapElapsed: number;
  isLeaping: boolean;
  arenaEventTimer: number;
  activeArenaEventName: string | null;
  activeArenaEventColor: string | null;
  arenaShiftTimer: number;
  fightTime: number;
  hitsTakenDuringFight: number;
  burstWindowDmg: number;
  burstWindowTimer: number;
  vulnerableTimer: number;
  endlessCycle?: number;
  bleedSource?: DamageSourceInfo;
  burnSource?: DamageSourceInfo;
  shockSource?: DamageSourceInfo;
}

export interface BossTelegraph {
  active: boolean;
  shape: 'circle' | 'line' | 'cone' | 'ring';
  x: number;
  y: number;
  angle: number;
  radius: number;
  length: number;
  width: number;
  coneArc: number;
  life: number;
  maxLife: number;
  color: string;
  label?: string;
}

export interface BossBeamEffect {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
  damage: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  color: string;
  element?: ElementId;
}

export interface Projectile {
  active: boolean;
  kind:
    | 'bolt'
    | 'shadow_blade'
    | 'void_scythe'
    | 'crimson_shard'
    | 'mortar_orb'
    | 'ricochet_disk'
    | 'homing_dart'
    | 'runic_bullet'
    | 'crystal_shard'
    | 'turret_shot'
    | 'turret_shell'
    | 'rupture_arrow'
    | 'grimoire_page'
    | 'reflected_orb'
    | 'katana_wave'
    | 'compound_arrow'
    | 'crossbow_bolt'
    | 'tactical_bullet'
    | 'shotgun_pellet'
    | 'sniper_round'
    | 'flame_jet'
    | 'bazooka_rocket'
    | 'luck_bolt';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  radius: number;
  damage: number;
  element?: ElementId;
  pierceLeft: number;
  ricochetLeft: number;
  homingStrength: number;
  boomerangReturn: boolean;
  age: number;
  life: number;
  applySlow: boolean;
  applyBleed: boolean;
  applyBurn?: boolean;
  applyShock?: boolean;
  applyVulnerable?: boolean;
  applyConfused?: boolean;
  isCrit: boolean;
  knockbackForce: number;
  explosionRadius: number;
  trailColor: string;
  hitIds: Set<number>;
  spawnRiftOnHit?: boolean;
  chainElectroOnHit?: boolean;
  splitDestinyOnHit?: boolean;
  source?: DamageSourceInfo;
}

export interface EnemyProjectile {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  color: string;
  homingStrength?: number;
  speed?: number;
  applySlow?: boolean;
  element?: ElementId;
}

export interface HomingSoul {
  active: boolean;
  kind: 'soul' | 'echo';
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  speed: number;
  life: number;
  pierceLeft: number;
  color: string;
  element?: ElementId;
  hitIds: Set<number>;
  source?: DamageSourceInfo;
}

export interface GroundHazard {
  active: boolean;
  kind:
    | 'abyss_spikes'
    | 'gravity_field'
    | 'dimensional_rift'
    | 'time_dilation'
    | 'spectral_trail'
    | 'boss_aoe'
    | 'boss_trap'
    | 'volcanic_vent'
    | 'cursed_zone'
    | 'purgatorio_zone'
    | 'cineraria_mist'
    | 'flame_pool'
    | 'entropy_field';
  x: number;
  y: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  tickInterval: number;
  applySlow: boolean;
  pullStrength: number;
  color?: string;
  angle?: number;
  ascended?: boolean;
  collapseDamage?: number;
  element?: ElementId;
  applyBurn?: boolean;
  applyVulnerable?: boolean;
  source?: DamageSourceInfo;
}

export interface PlayerIllusion {
  active: boolean;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
  explosionDamage: number;
  pulseTimer: number;
  ascended: boolean;
  color: string;
}

export interface FloatingSwordEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  attackCooldown: number;
  slashTimer: number;
  slashAngle: number;
  color: string;
}

export interface TurretEntity {
  active: boolean;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  fireTimer: number;
  shellTimer: number;
  angle: number;
  damage: number;
  range: number;
  burstCount: number;
  ascended: boolean;
  lightningSynergy: boolean;
  color: string;
}

export interface TentacleStrike {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface SlashArcVisual {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  radius: number;
  arcSpan: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface AttackEchoRecord {
  kind: 'weapon' | 'power';
  weaponId?: WeaponId;
  powerId?: PowerId;
  angle: number;
  damage: number;
  range: number;
}

export interface ChainVisual {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface XpGem {
  active: boolean;
  x: number;
  y: number;
  value: number;
  tier: 1 | 2 | 3;
  magnetized: boolean;
  bobPhase: number;
}

export interface HealthDrop {
  active: boolean;
  x: number;
  y: number;
  heal: number;
  bobPhase: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface Shockwave {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export type WorldObstacleKind =
  | 'obelisk'
  | 'pillar'
  | 'conduit'
  | 'broken_column'
  | 'ancient_statue'
  | 'broken_wall'
  | 'twisted_tree'
  | 'exposed_roots'
  | 'lab_console'
  | 'heavy_machine'
  | 'abyss_cluster'
  | 'warped_monolith';

export type WorldPropKind =
  | 'moss'
  | 'fern'
  | 'flower'
  | 'crystal'
  | 'carved_inscription'
  | 'toxic_mushroom'
  | 'supernatural_flora'
  | 'corruption_patch'
  | 'floor_cables'
  | 'abandoned_gear'
  | 'dimensional_rift_prop'
  | 'shadow_pool';

export interface WorldObstacle {
  id: number;
  kind: WorldObstacleKind;
  x: number;
  y: number;
  radius: number;
  drawWidth: number;
  drawHeight: number;
  pulseOffset: number;
}

export interface WorldProp {
  kind: WorldPropKind;
  x: number;
  y: number;
  variant: number;
}

export interface ActiveWeaponSummary {
  id: WeaponId;
  name: string;
  level: number;
  ascended: boolean;
  color: string;
  element?: ElementId;
  circleTier?: CircleTier;
}

export interface ActivePowerSummary {
  id: PowerId;
  name: string;
  level: number;
  ascended: boolean;
  color: string;
  element?: ElementId;
  circleTier?: CircleTier;
}

export interface BossHUDInfo {
  id: BossId;
  name: string;
  title: string;
  category: string;
  element: ElementId;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  phase: 1 | 2 | 3;
  phaseName: string;
  accentColor: string;
  auraColor: string;
  activeAttackName: string | null;
  activeEventName: string | null;
  difficultyName: string;
  isVulnerable?: boolean;
  endlessCycle?: number;
}

export interface BossIntroHUDInfo {
  name: string;
  title: string;
  category: string;
  accentColor: string;
  cycleLabel?: string;
}

export interface EndlessHUDInfo {
  elapsedTime: number;
  stage: number;
  stageTitle: string;
  bossesDefeated: number;
  maxBossStreak: number;
  nextBossInSeconds: number;
  bossApproachingSoon: boolean;
}

export interface WorldEventHUDInfo {
  id: string;
  name: string;
  objectiveText: string;
  timeRemaining: number;
  maxTime: number;
  accentColor: string;
}

export interface MinigameHUDInfo {
  id: string;
  name: string;
  objectiveText: string;
  timeRemaining: number;
  score: number;
  targetScore: number;
  finished: boolean;
  won: boolean;
  rewardFragments: number;
}

export interface LobbyStationPrompt {
  id: string;
  title: string;
  subtitle: string;
  actionLabel: string;
  accentColor: string;
}

export interface RunEndStats {
  elapsedTime: number;
  kills: number;
  level: number;
  totalXpCollected: number;
  minHpReachedRatio: number;
  encounteredEnemies: EnemyKind[];
  enemyKillsByKind: Partial<Record<EnemyKind, number>>;
  encounteredBosses: BossId[];
  usedWeapons: WeaponId[];
  usedPowers: PowerId[];
  difficultyUsed: DifficultyId;
  bossPhasesCleared: number;
  bossKillTime: number | null;
  bossHitsTaken: number | null;
  defeatedBossIdsInRun: BossId[];
  elitesDefeatedInRun: number;
  eventsCompletedInRun: number;
  totalDamageDealt: number;
  damageTaken: number;
  damageByWeapon: Partial<Record<WeaponId, number>>;
  damageByPower: Partial<Record<PowerId, number>>;
  damageBySkill: Partial<Record<string, number>>;
  topWeaponId: WeaponId | null;
  topWeaponName: string | null;
  topWeaponDamage: number;
  topPowerId: PowerId | null;
  topPowerName: string | null;
  topPowerDamage: number;
  endlessMode?: boolean;
  endlessElapsedTime?: number;
  endlessBossesDefeated?: number;
  endlessMaxBossStreak?: number;
  endlessStageReached?: number;
  regionId?: RegionId;
  extractedEarly?: boolean;
}

export interface HUDState {
  status: GameStatus;
  characterId: string;
  characterName: string;
  characterLevel: number;
  characterXp: number;
  characterXpNext: number;
  playerElement: SelectableElementId;
  regionId: RegionId;
  regionName: string;
  difficultyName: string;
  endlessMode: boolean;
  endless: EndlessHUDInfo | null;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  tempRegenActive: boolean;
  curseActive: boolean;
  cinerariaActive: boolean;
  coincidenceActive: boolean;
  level: number;
  xp: number;
  xpToNext: number;
  elapsedTime: number;
  kills: number;
  totalDamageDealt: number;
  damageTaken: number;
  topWeaponId: WeaponId | null;
  topWeaponName: string | null;
  topWeaponDamage: number;
  topPowerId: PowerId | null;
  topPowerName: string | null;
  topPowerDamage: number;
  skillName: string;
  skillColor: string;
  skillCooldown: number;
  skillMaxCooldown: number;
  skillReady: boolean;
  fixedSkills: FixedSkillHUDState[];
  upgradeChoices: UpgradeOption[];
  rerollsRemaining: number;
  appliedUpgrades: Partial<Record<string, number>>;
  activeWeapons: ActiveWeaponSummary[];
  activePowers: ActivePowerSummary[];
  activeSynergies: string[];
  boss: BossHUDInfo | null;
  bossIntro: BossIntroHUDInfo | null;
  bossVictory: BossVictorySummary | null;
  worldEvent: WorldEventHUDInfo | null;
  minigame: MinigameHUDInfo | null;
  nearLobbyStation: LobbyStationPrompt | null;
  arenaEventBanner: string | null;
  bannerText: string | null;
  bannerOpacity: number;
  arenaEventBannerOpacity: number;
  bossIntroOpacity: number;
  worldEventOpacity: number;
  runReward: RunRewardSummary | null;
  pendingExtractionRewards?: { fragments: number; characterXp: number } | null;
  autoPaused?: boolean;
  muted: boolean;
}
