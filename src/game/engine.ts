import { getAscensionForPower, getAscensionForWeapon } from './ascensions';
import { soundEngine } from './audio';
import {
  computeBossDamageTaken,
  computeBossScaledStats,
  pickNextBossAttack,
} from './bossCombat';
import { BOSS_CATALOG, getBossElement, rollBossDefeatRewards } from './bosses';
import { STARTER_UNLOCKED_POWERS, STARTER_UNLOCKED_WEAPONS } from './contentRegistry';
import { DIFFICULTY_CATALOG } from './difficulty';
import { ENEMY_CATALOG, pickWeightedEnemy, rollEliteModifiers } from './enemies';
import {
  ELEMENT_CATALOG,
  computeElementalMultiplier,
  computePowerAffinityBonus,
  computeWeaponAffinityBonus,
  getPowerCircleAtLevel,
  type ElementId,
  type SelectableElementId,
} from './elements';
import {
  ELEMENTAL_SKILL_CATALOG,
  createInitialFixedSkillsForElement,
} from './elementalSkills';
import {
  ENDLESS_BOSS_INTERVAL_SECONDS,
  ENDLESS_BOSS_WARNING_SECONDS,
  computeEndlessBossFragmentReward,
  computeEndlessScaling,
  getEndlessCycleRoman,
  pickEndlessEnemyKind,
  pickNextEndlessBoss,
} from './endless';
import { WORLD_EVENT_CATALOG, pickRandomWorldEvent, type WorldEventKind } from './events';
import {
  LOBBY_STATIONS,
  SANCTUARY_BOUNDS,
  findNearestLobbyStation,
  type LobbyStationId,
} from './lobbyWorld';
import { getLoreForRegion } from './lore';
import { computePlayerMetaStats } from './metaUpgrades';
import { getMinigameDef, type MinigameId } from './minigames';
import { musicEngine } from './music';
import { POWER_CATALOG, computeProgressiveMedoBonus } from './powers';
import type {
  BossArenaEventDef,
  BossAttackDef,
  BossId,
  BossVictorySummary,
  CharacterProfile,
  DifficultyId,
  InRunWeaponModState,
  InRunWeaponState,
  PermanentStatId,
  RegionId,
  RunRewardSummary,
  SaveData,
  WeaponId,
} from './progressionTypes';
import { REGION_CATALOG } from './regions';
import { getSpriteAtlas, type SpriteAtlas } from './sprites';
import {
  calculateCharacterRunXp,
  calculateRunRewards,
  createDefaultSaveData,
  getCharacterXpRequired,
} from './storage';
import { createDefaultWeaponModState } from './synergies';
import type {
  ActivePowerSummary,
  ActiveWeaponSummary,
  AttackEchoRecord,
  BossBeamEffect,
  BossIntroHUDInfo,
  BossRuntimeState,
  BossTelegraph,
  ChainVisual,
  DamageSourceInfo,
  EliteModifierId,
  Enemy,
  EnemyKind,
  EnemyProjectile,
  FloatingSwordEntity,
  FloatingText,
  GameStatus,
  GroundHazard,
  HUDState,
  HealthDrop,
  HomingSoul,
  LobbyStationPrompt,
  MinigameHUDInfo,
  Particle,
  PlayerIllusion,
  PlayerState,
  PowerId,
  PowerInstanceState,
  Projectile,
  RunEndStats,
  Shockwave,
  SlashArcVisual,
  TentacleStrike,
  TurretEntity,
  UpgradeId,
  UpgradeOption,
  WorldEventHUDInfo,
  XpGem,
} from './types';
import {
  MAX_ITEM_EVOLUTION_LEVEL,
  type UpgradeDraftContext,
  applyInRunUpgrade,
  recalculateActivePowerStats,
  rollUpgradeChoices,
} from './upgrades';
import { WEAPON_CATALOG, computeInRunWeaponStats } from './weapons';
import {
  WORLD_MARGIN,
  WORLD_SIZE,
  createArenaWorld,
  renderArenaGround,
  type ArenaWorld,
} from './world';

interface PendingSeismicWave {
  delay: number;
  x: number;
  y: number;
  radius: number;
  damage: number;
  applySlow: boolean;
  isCrit: boolean;
  color: string;
  element?: ElementId;
  source?: DamageSourceInfo;
}

interface ActiveWorldEventRuntime {
  kind: WorldEventKind;
  name: string;
  objectiveText: string;
  timeRemaining: number;
  maxTime: number;
  accentColor: string;
  tickTimer: number;
  targetEnemyId?: number;
  chestX?: number;
  chestY?: number;
  chestHp?: number;
  chestMaxHp?: number;
  zoneX?: number;
  zoneY?: number;
  zoneRadius?: number;
}

interface ActiveMinigameRuntime {
  id: MinigameId;
  name: string;
  objectiveText: string;
  timeRemaining: number;
  duration: number;
  score: number;
  targetScore: number;
  finished: boolean;
  won: boolean;
  rewardFragments: number;
  finishHoldTimer: number;
  spawnTimer: number;
  orbX: number;
  orbY: number;
  pulseTimer: number;
}

const MAX_PROJECTILES = 220;
const MAX_ENEMY_PROJECTILES = 110;
const MAX_SOULS = 48;
const MAX_HAZARDS = 40;
const MAX_GEMS = 260;
const MAX_PARTICLES = 360;
const MAX_FLOATING_TEXT = 95;

export class SurvivorEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private atlas: SpriteAtlas;
  private world: ArenaWorld;
  private activeRegionId: RegionId = 'ruinas_esquecidas';

  private status: GameStatus = 'TITLE';
  private autoPausedByBackground = false;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private worldTime = 0;
  private kills = 0;

  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;

  private camX = 0;
  private camY = 0;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private hitstopTimer = 0;

  private player: PlayerState;
  private enemies: Enemy[] = [];
  private nextEnemyId = 1;
  private activeBoss: BossRuntimeState | null = null;
  private bossSpawnedThisRun = false;
  private bossBonusFragments = 0;
  private bossPhaseFragmentsEarned = 0;
  private bossPhasesClearedCount = 0;
  private bossKillTimeInRun: number | null = null;
  private bossHitsTakenInRun: number | null = null;
  private defeatedBossIdsInRun: BossId[] = [];
  private bossDefeatedName: string | undefined;
  private unlockedRegionName: string | undefined;
  private activeDifficultyId: DifficultyId = 'normal';

  private projectiles: Projectile[] = [];
  private enemyProjectiles: EnemyProjectile[] = [];
  private homingSouls: HomingSoul[] = [];
  private groundHazards: GroundHazard[] = [];
  private bossTelegraphs: BossTelegraph[] = [];
  private bossBeams: BossBeamEffect[] = [];
  private chainVisuals: ChainVisual[] = [];

  private floatingSwords: FloatingSwordEntity[] = [];
  private nextSwordId = 1;
  private turrets: TurretEntity[] = [];
  private tentacleStrikes: TentacleStrike[] = [];
  private slashArcVisuals: SlashArcVisual[] = [];
  private pendingSeismicWaves: PendingSeismicWave[] = [];
  private recentAttackEchoes: AttackEchoRecord[] = [];
  private reflectionBarrierTimer = 0;
  private reflectionBarrierRadius = 72;
  private reflectionPulseCooldown = 0;
  private reflectionEchoBurst = false;
  private crystalShardTimer = 0;
  private grimoireOrbitAngle = 0;
  private dashingSpectralTrailTimer = 0;
  private illusions: PlayerIllusion[] = [];
  private chainsawSoundTimer = 0;
  private flameSoundTimer = 0;
  private crystalOrbitalHitCooldowns = new Map<number, number>();
  private bossCrystalHitCooldown = 0;
  private bossDefeatSeq: {
    timer: number;
    sparkTimer: number;
    bossId: BossId;
    killTime: number;
    hitsTaken: number;
    x: number;
    y: number;
  } | null = null;
  private endlessMode = false;
  private endlessElapsedTime = 0;
  private endlessStage = 1;
  private endlessBossSpawnTimer = ENDLESS_BOSS_INTERVAL_SECONDS;
  private endlessBossWarningShown = false;
  private endlessBossesDefeated = 0;
  private endlessBossStreak = 0;
  private endlessMaxBossStreak = 0;
  private endlessLastBossId: BossId | null = null;
  private bossIntro: BossIntroHUDInfo | null = null;
  private bossIntroTimer = 0;
  private bossIntroMaxTimer = 2.8;
  private bossRewardsGranted = new Set<BossId>();
  private runRewardsCommitted = false;
  private extractedEarlyInRun = false;

  private gems: XpGem[] = [];
  private healthDrops: HealthDrop[] = [];
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private floatingTexts: FloatingText[] = [];

  private spawnTimer = 0;
  private upgradeChoices: UpgradeOption[] = [];
  private rerollsRemaining = 1;
  private previousRollIds: UpgradeId[] = [];
  private appliedUpgrades: Partial<Record<string, number>> = {};
  private activePowers: Partial<Record<PowerId, PowerInstanceState>> = {};
  private equippedWeaponInstances: InRunWeaponState[] = [];
  private weaponMods: InRunWeaponModState = createDefaultWeaponModState();
  private orbitalWeaponAngle = 0;
  private orbitalWeaponHitCooldowns = new Map<number, number>();
  private bossOrbitalWeaponHitCooldown = 0;

  // Run telemetry for Codex & Unlocks
  private encounteredEnemies = new Set<EnemyKind>();
  private enemyKillsByKind: Partial<Record<EnemyKind, number>> = {};
  private encounteredBosses = new Set<BossId>();
  private usedWeapons = new Set<WeaponId>();
  private usedPowers = new Set<PowerId>();
  private minHpReachedRatio = 1;
  private elitesDefeatedInRun = 0;
  private eventsCompletedInRun = 0;
  private totalDamageDealtInRun = 0;
  private damageTakenInRun = 0;
  private damageByWeapon: Partial<Record<WeaponId, number>> = {};
  private damageByPower: Partial<Record<PowerId, number>> = {};
  private damageBySkill: Partial<Record<string, number>> = {};
  private runXpMultiplier = 1;
  private runBonusRerolls = 0;

  // World Events, Region Environment, Playable Lobby & Minigames
  private nextWorldEventTimer = 38;
  private lastWorldEventKind: WorldEventKind | null = null;
  private activeWorldEvent: ActiveWorldEventRuntime | null = null;
  private regionHazardTimer = 5.5;
  private regionWarpTimer = 6.5;

  private lobbyMovementEnabled = true;
  private nearLobbyStation: LobbyStationPrompt | null = null;
  private activeMinigame: ActiveMinigameRuntime | null = null;

  private bannerText: string | null = null;
  private bannerTimer = 0;
  private bannerMaxTimer = 3.2;
  private arenaEventBanner: string | null = null;
  private arenaEventBannerTimer = 0;
  private arenaEventBannerMaxTimer = 3.8;

  private activeCharacterId = 'char_starter_1';
  private activeCharacterName = 'Sentinela Inicial';
  private activeCharacterElement: SelectableElementId = 'energia';
  private activeCharacterLevel = 1;
  private activeCharacterXp = 0;
  private activeSaveData: SaveData = createDefaultSaveData();
  private lastRunReward: RunRewardSummary | null = null;
  private bossVictorySummary: BossVictorySummary | null = null;
  private onRunEnd?: (reward: RunRewardSummary, stats: RunEndStats) => void;
  private onBossEncountered?: (bossId: BossId) => void;
  private onBossPhaseCleared?: (
    bossId: BossId,
    phase: 1 | 2 | 3,
    rewardFragments: number,
    difficultyId: DifficultyId
  ) => void;
  private onBossDefeated?: (payload: {
    bossId: BossId;
    regionId: RegionId;
    nextRegionId: RegionId | null;
    defeatBonusFragments: number;
    difficultyId: DifficultyId;
    killTime: number;
    hitsTaken: number;
    newlyUnlockedWeapons: WeaponId[];
    newlyUnlockedPowers: PowerId[];
    bonusRerollsGained: number;
    statUpgradesGained: Partial<Record<PermanentStatId, number>>;
  }) => void;
  private onLobbyStationInteract?: (stationId: LobbyStationId) => void;
  private onMinigameComplete?: (id: MinigameId, won: boolean, rewardFragments: number) => void;
  private onWorldEventCompleted?: (fragments: number, loreId?: string) => void;
  private onLoreDiscovered?: (loreId: string) => void;
  private onEliteDefeated?: (bonusFragments: number) => void;
  private onConsumeMerchantBlessing?: () => void;

  // Input state
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;

  // HUD sync callback
  private onHudUpdate: (hud: HUDState) => void;
  private hudSyncTimer = 0;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (hud: HUDState) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Could not initialize 2D context');
    this.ctx = ctx;
    this.onHudUpdate = onHudUpdate;

    this.atlas = getSpriteAtlas();
    this.world = createArenaWorld(this.activeRegionId);

    // Pre-allocate object pools
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      this.projectiles.push({
        active: false,
        kind: 'bolt',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        angle: 0,
        spin: 0,
        radius: 5,
        damage: 10,
        pierceLeft: 0,
        ricochetLeft: 0,
        homingStrength: 0,
        boomerangReturn: false,
        age: 0,
        life: 0,
        applySlow: false,
        applyBleed: false,
        applyBurn: false,
        applyShock: false,
        applyVulnerable: false,
        applyConfused: false,
        isCrit: false,
        knockbackForce: 125,
        explosionRadius: 0,
        trailColor: '#38bdf8',
        hitIds: new Set(),
        spawnRiftOnHit: false,
        chainElectroOnHit: false,
        splitDestinyOnHit: false,
      });
    }
    for (let i = 0; i < MAX_ENEMY_PROJECTILES; i++) {
      this.enemyProjectiles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 6,
        damage: 10,
        life: 0,
        color: '#84cc16',
      });
    }
    for (let i = 0; i < MAX_SOULS; i++) {
      this.homingSouls.push({
        active: false,
        kind: 'soul',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        damage: 18,
        speed: 250,
        life: 0,
        pierceLeft: 0,
        color: '#22d3ee',
        hitIds: new Set(),
      });
    }
    for (let i = 0; i < MAX_HAZARDS; i++) {
      this.groundHazards.push({
        active: false,
        kind: 'abyss_spikes',
        x: 0,
        y: 0,
        radius: 34,
        damage: 14,
        life: 0,
        maxLife: 3.2,
        tickTimer: 0,
        tickInterval: 0.55,
        applySlow: false,
        pullStrength: 0,
        applyBurn: false,
        applyVulnerable: false,
      });
    }
    for (let i = 0; i < MAX_GEMS; i++) {
      this.gems.push({
        active: false,
        x: 0,
        y: 0,
        value: 1,
        tier: 1,
        magnetized: false,
        bobPhase: 0,
      });
    }
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        color: '#38bdf8',
        life: 0,
        maxLife: 0.4,
        gravity: 0,
      });
    }
    for (let i = 0; i < MAX_FLOATING_TEXT; i++) {
      this.floatingTexts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -30,
        text: '',
        color: '#ffffff',
        life: 0,
        maxLife: 0.6,
        scale: 1,
      });
    }
    for (let i = 0; i < 16; i++) {
      this.bossTelegraphs.push({
        active: false,
        shape: 'circle',
        x: 0,
        y: 0,
        angle: 0,
        radius: 40,
        length: 0,
        width: 24,
        coneArc: 1,
        life: 0,
        maxLife: 0.7,
        color: '#f43f5e',
      });
    }
    for (let i = 0; i < 6; i++) {
      this.bossBeams.push({
        active: false,
        x: 0,
        y: 0,
        angle: 0,
        length: 440,
        width: 30,
        damage: 24,
        life: 0,
        maxLife: 0.9,
        tickTimer: 0,
        color: '#f43f5e',
      });
    }

    this.player = this.createInitialPlayer();
    this.centerCameraImmediate();
    this.resize();
    this.bindWindowEvents();
    this.emitHud();
  }

  private createInitialPlayer(saveData?: SaveData): PlayerState {
    const sd = saveData ?? this.activeSaveData;
    const meta = computePlayerMetaStats(sd.statUpgrades);
    const fixedSkills = createInitialFixedSkillsForElement(this.activeCharacterElement);

    const equippedWeapons: WeaponId[] =
      sd.equippedWeapons.length > 0 ? [...sd.equippedWeapons] : ['pulse_emitter'];

    return {
      characterName: this.activeCharacterName,
      characterLevel: this.activeCharacterLevel,
      element: this.activeCharacterElement,
      x: WORLD_SIZE / 2,
      y: WORLD_SIZE / 2,
      vx: 0,
      vy: 0,
      radius: 13,
      hp: meta.maxHp,
      maxHp: meta.maxHp,
      speed: meta.moveSpeed,
      facing: 1,
      walkTimer: 0,
      walkFrame: 0,
      invulnTimer: 0,
      hitFlashTimer: 0,
      phantomDashTimer: 0,
      fireCooldown: 0.25,
      fireInterval: 0.56,
      damage: 18,
      projectileCount: 0,
      projectileSpeed: 470,
      pierce: 0,
      attackRange: 430,
      armor: meta.armor,
      regen: meta.regen,
      critChance: meta.critChance,
      critDamage: meta.critDamage,
      globalDamageMult: meta.globalDamageMult,
      attackSpeedMult: meta.attackSpeedMult,
      cooldownReduction: 0,
      effectDurationMult: 1,
      equippedWeapons,
      level: 1,
      xp: 0,
      totalXpCollected: 0,
      xpToNext: 10,
      magnetRadius: meta.magnetRadius,
      skillName: fixedSkills[0].name,
      skillColor: fixedSkills[0].accentColor,
      skillCooldown: 0,
      skillMaxCooldown: fixedSkills[0].maxCooldown,
      skillRadius: 140,
      skillDamage: Math.round(38 * meta.globalDamageMult),
      fixedSkills,
      bloodLinkTimer: 0,
      bloodLinkEnemyId: null,
      bloodLinkIsBoss: false,
      bloodClawTimer: 0,
      bloodClawTickTimer: 0,
      decayFogTimer: 0,
      decayFogTickTimer: 0,
      mortalSpeedTimer: 0,
      ecoDolorTimer: 0,
      cursedBlessingTimer: 0,
      cursedBlessingTickTimer: 0,
      orbitCount: 0,
      orbitAngle: 0,
      orbitDamage: Math.round(16 * meta.globalDamageMult),
      shield: 0,
      maxShield: 0,
      shieldTimer: 0,
      thornsDamage: 0,
      damageReduction: 0,
      tempRegenTimer: 0,
      tempRegenRate: 0,
      dodgeChance: 0,
      curseWeaponTimer: 0,
      curseWeaponBonus: 0,
      cinerariaTimer: 0,
      cinerariaAmp: 0,
      coincidenceTimer: 0,
      targetId: null,
    };
  }

  private centerCameraImmediate() {
    this.camX = this.player.x - this.viewW / 2;
    this.camY = this.player.y - this.viewH / 2;
  }

  public resize() {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect?.width ?? window.innerWidth));
    const h = Math.max(200, Math.floor(rect?.height ?? window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.viewW = w;
    this.viewH = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      this.keys.add(code);
    }

    if (code === 'KeyQ' || code === 'Space' || code === 'KeyE') {
      if (this.status === 'PLAYING') {
        e.preventDefault();
        this.triggerFixedSkill(code === 'KeyE' ? 1 : 0);
      } else if (
        (code === 'Space' || code === 'KeyE') &&
        this.status === 'LOBBY' &&
        !this.activeMinigame &&
        this.lobbyMovementEnabled
      ) {
        if (this.nearLobbyStation) {
          e.preventDefault();
          this.interactLobbyStation();
        }
      } else if (this.status === 'TITLE' && code === 'Space') {
        e.preventDefault();
        this.enterLobby(this.activeSaveData);
      }
    }

    if (code === 'ShiftLeft' || code === 'ShiftRight') {
      if (this.status === 'PLAYING' && this.activePowers.phantom_step) {
        const ps = this.activePowers.phantom_step;
        if (ps.cooldownTimer <= 0.15) {
          if (this.castPhantomStep(ps)) {
            this.onPowerActivated(ps);
            ps.cooldownTimer =
              ps.maxCooldown * Math.max(0.45, 1 - this.player.cooldownReduction);
          }
        }
      }
    }

    if (code === 'Enter' && this.status === 'TITLE') {
      e.preventDefault();
      this.enterLobby(this.activeSaveData);
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.status === 'PLAYING') {
        this.pauseGame();
      } else if (this.status === 'PAUSED') {
        this.resumeGame();
      }
    }

    if (this.status === 'LEVEL_UP') {
      if (code === 'Digit1' && this.upgradeChoices[0]) {
        this.selectUpgrade(this.upgradeChoices[0].id);
      } else if (code === 'Digit2' && this.upgradeChoices[1]) {
        this.selectUpgrade(this.upgradeChoices[1].id);
      } else if (code === 'Digit3' && this.upgradeChoices[2]) {
        this.selectUpgrade(this.upgradeChoices[2].id);
      } else if (code === 'KeyR') {
        e.preventDefault();
        this.rerollUpgrades();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleBlur = () => {
    this.pauseForBackground();
  };

  private handlePageHide = () => {
    this.pauseForBackground();
  };

  private handleVisibilityChange = () => {
    if (typeof document === 'undefined') return;
    if (document.visibilityState === 'hidden') {
      this.pauseForBackground();
    } else if (document.visibilityState === 'visible') {
      this.handleForegroundReturn();
    }
  };

  private handleFocus = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    this.handleForegroundReturn();
  };

  private pauseForBackground() {
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.player.vx = 0;
    this.player.vy = 0;

    soundEngine.suspendForBackground();
    musicEngine.suspendForBackground();

    if (this.status === 'PLAYING') {
      this.autoPausedByBackground = true;
      this.status = 'PAUSED';
      this.emitHud();
    }
  }

  private handleForegroundReturn() {
    this.lastTimestamp = performance.now();
    // Never auto-resume a paused combat match! The player must confirm manually.
    if (this.status === 'PAUSED') {
      return;
    }
    soundEngine.resumeFromBackground(true);
    musicEngine.resumeFromBackground(true);
  }

  private resizeTimerId: number | null = null;

  private handleResize = () => {
    this.resize();
  };

  private handleOrientationChange = () => {
    this.resize();
    if (this.resizeTimerId !== null) {
      window.clearTimeout(this.resizeTimerId);
    }
    this.resizeTimerId = window.setTimeout(() => {
      this.resizeTimerId = null;
      this.resize();
    }, 150);
  };

  private bindWindowEvents() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('focus', this.handleFocus);
    window.addEventListener('pagehide', this.handlePageHide);
    window.addEventListener('pageshow', this.handleFocus);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleOrientationChange);
    window.visualViewport?.addEventListener('resize', this.handleResize);
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeTimerId !== null) {
      window.clearTimeout(this.resizeTimerId);
      this.resizeTimerId = null;
    }
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('focus', this.handleFocus);
    window.removeEventListener('pagehide', this.handlePageHide);
    window.removeEventListener('pageshow', this.handleFocus);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleOrientationChange);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
  }

  public startLoop() {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public setOnRunEnd(cb: (reward: RunRewardSummary, stats: RunEndStats) => void) {
    this.onRunEnd = cb;
  }

  public setOnBossEncountered(cb: (bossId: BossId) => void) {
    this.onBossEncountered = cb;
  }

  public setOnBossPhaseCleared(
    cb: (
      bossId: BossId,
      phase: 1 | 2 | 3,
      rewardFragments: number,
      difficultyId: DifficultyId
    ) => void
  ) {
    this.onBossPhaseCleared = cb;
  }

  public setOnBossDefeated(
    cb: (payload: {
      bossId: BossId;
      regionId: RegionId;
      nextRegionId: RegionId | null;
      defeatBonusFragments: number;
      difficultyId: DifficultyId;
      killTime: number;
      hitsTaken: number;
      newlyUnlockedWeapons: WeaponId[];
      newlyUnlockedPowers: PowerId[];
      bonusRerollsGained: number;
      statUpgradesGained: Partial<Record<PermanentStatId, number>>;
    }) => void
  ) {
    this.onBossDefeated = cb;
  }

  public setOnLobbyStationInteract(cb: (stationId: LobbyStationId) => void) {
    this.onLobbyStationInteract = cb;
  }

  public setOnMinigameComplete(
    cb: (id: MinigameId, won: boolean, rewardFragments: number) => void
  ) {
    this.onMinigameComplete = cb;
  }

  public setOnWorldEventCompleted(cb: (fragments: number, loreId?: string) => void) {
    this.onWorldEventCompleted = cb;
  }

  public setOnLoreDiscovered(cb: (loreId: string) => void) {
    this.onLoreDiscovered = cb;
  }

  public setOnEliteDefeated(cb: (bonusFragments: number) => void) {
    this.onEliteDefeated = cb;
  }

  public setOnConsumeMerchantBlessing(cb: () => void) {
    this.onConsumeMerchantBlessing = cb;
  }

  public setLobbyMovementEnabled(enabled: boolean) {
    this.lobbyMovementEnabled = enabled;
    if (!enabled) {
      this.keys.clear();
      this.joyX = 0;
      this.joyY = 0;
    }
  }

  public interactLobbyStation() {
    if (this.status !== 'LOBBY' || this.activeMinigame || !this.nearLobbyStation) return;
    soundEngine.unlock();
    soundEngine.playInteract();
    this.onLobbyStationInteract?.(this.nearLobbyStation.id as LobbyStationId);
  }

  public setMusicVolume(volume: number) {
    musicEngine.setVolume(volume);
  }

  public setSfxVolume(volume: number) {
    soundEngine.setSfxVolume(volume);
  }

  public syncCharacterProfile(profile: CharacterProfile) {
    this.activeCharacterId = profile.id;
    this.activeCharacterName = profile.name;
    this.activeCharacterElement = profile.element;
    this.activeCharacterLevel = profile.characterLevel;
    this.activeCharacterXp = profile.characterXp;
    this.syncSaveData(profile.saveData, profile);
  }

  public syncSaveData(saveData: SaveData, profile?: CharacterProfile) {
    if (profile) {
      this.activeCharacterId = profile.id;
      this.activeCharacterName = profile.name;
      this.activeCharacterElement = profile.element;
      this.activeCharacterLevel = profile.characterLevel;
      this.activeCharacterXp = profile.characterXp;
    }
    this.activeSaveData = saveData;
    this.activeDifficultyId = saveData.selectedDifficulty ?? 'normal';
    soundEngine.setMuted(saveData.settings.muted);
    soundEngine.setSfxVolume(saveData.settings.sfxVolume ?? 0.85);
    musicEngine.setMuted(saveData.settings.muted);
    musicEngine.setVolume(saveData.settings.musicVolume ?? 0.45);

    if (
      (this.status === 'LOBBY' || this.status === 'TITLE') &&
      saveData.selectedRegion !== this.activeRegionId
    ) {
      this.activeRegionId = saveData.selectedRegion;
      this.world = createArenaWorld(this.activeRegionId);
    }
    if (this.status === 'LOBBY' && !this.activeMinigame) {
      const prevX = this.player.x;
      const prevY = this.player.y;
      const prevFacing = this.player.facing;
      this.player = this.createInitialPlayer(saveData);
      this.player.x = prevX;
      this.player.y = prevY;
      this.player.facing = prevFacing;
    }
    this.emitHud();
  }

  public enterLobby(saveData?: SaveData, profile?: CharacterProfile) {
    if (profile) {
      this.activeCharacterId = profile.id;
      this.activeCharacterName = profile.name;
      this.activeCharacterElement = profile.element;
      this.activeCharacterLevel = profile.characterLevel;
      this.activeCharacterXp = profile.characterXp;
      this.activeSaveData = profile.saveData;
    }
    if (saveData) {
      this.activeSaveData = saveData;
    }
    this.activeRegionId = this.activeSaveData.selectedRegion;
    this.activeDifficultyId = this.activeSaveData.selectedDifficulty ?? 'normal';
    this.world = createArenaWorld(this.activeRegionId);
    soundEngine.unlock();
    soundEngine.playButton();
    musicEngine.unlockAndStart();
    musicEngine.setTheme('lobby', 1);

    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.enemies = [];
    this.activeBoss = null;
    this.bossDefeatSeq = null;
    this.bossVictorySummary = null;
    this.extractedEarlyInRun = false;
    this.endlessMode = false;
    this.endlessElapsedTime = 0;
    this.endlessStage = 1;
    this.endlessBossSpawnTimer = ENDLESS_BOSS_INTERVAL_SECONDS;
    this.endlessBossWarningShown = false;
    this.endlessBossesDefeated = 0;
    this.endlessBossStreak = 0;
    this.endlessMaxBossStreak = 0;
    this.endlessLastBossId = null;
    this.bossIntro = null;
    this.bossIntroTimer = 0;
    this.activeWorldEvent = null;
    this.activeMinigame = null;
    this.lobbyMovementEnabled = true;
    this.floatingSwords = [];
    this.turrets = [];
    this.tentacleStrikes = [];
    this.slashArcVisuals = [];
    this.pendingSeismicWaves = [];
    this.recentAttackEchoes = [];
    this.reflectionBarrierTimer = 0;
    this.dashingSpectralTrailTimer = 0;
    this.illusions = [];
    this.chainsawSoundTimer = 0;
    this.flameSoundTimer = 0;
    this.healthDrops = [];
    this.shockwaves = [];
    this.chainVisuals = [];
    this.resetDamageTracking();
    this.bannerText = null;
    this.bannerTimer = 0;
    this.arenaEventBanner = null;
    this.arenaEventBannerTimer = 0;
    for (const p of this.projectiles) p.active = false;
    for (const ep of this.enemyProjectiles) ep.active = false;
    for (const s of this.homingSouls) s.active = false;
    for (const h of this.groundHazards) h.active = false;
    for (const bt of this.bossTelegraphs) bt.active = false;
    for (const bb of this.bossBeams) bb.active = false;
    for (const g of this.gems) g.active = false;
    for (const pt of this.particles) pt.active = false;
    for (const ft of this.floatingTexts) ft.active = false;

    this.player = this.createInitialPlayer(this.activeSaveData);
    this.player.x = WORLD_SIZE / 2;
    this.player.y = WORLD_SIZE / 2 + 24;
    this.player.facing = 1;
    const near = findNearestLobbyStation(this.player.x, this.player.y);
    this.nearLobbyStation = near
      ? {
          id: near.id,
          title: near.title,
          subtitle: near.subtitle,
          actionLabel: near.actionLabel,
          accentColor: near.accentColor,
        }
      : null;
    this.centerCameraImmediate();
    this.status = 'LOBBY';
    this.emitHud();
  }

  public startMinigame(id: MinigameId) {
    if (this.status !== 'LOBBY') return;
    const def = getMinigameDef(id);
    soundEngine.unlock();
    soundEngine.playButton();
    musicEngine.unlockAndStart();
    musicEngine.setTheme(this.activeRegionId, 1);

    this.lobbyMovementEnabled = true;
    this.nearLobbyStation = null;
    this.enemies = [];
    this.floatingSwords = [];
    this.turrets = [];
    this.illusions = [];
    this.healthDrops = [];
    this.shockwaves = [];
    this.chainVisuals = [];
    this.resetDamageTracking();
    for (const p of this.projectiles) p.active = false;
    for (const ep of this.enemyProjectiles) ep.active = false;
    for (const h of this.groundHazards) h.active = false;
    for (const g of this.gems) g.active = false;

    this.player = this.createInitialPlayer(this.activeSaveData);
    this.player.x = WORLD_SIZE / 2;
    this.player.y = WORLD_SIZE / 2;
    this.equippedWeaponInstances = this.player.equippedWeapons.map((wid, idx) => ({
      id: wid,
      level: 2,
      ascended: false,
      cooldownTimer: 0.15 + idx * 0.1,
    }));
    this.weaponMods = createDefaultWeaponModState();

    const firstOrbAngle = Math.random() * Math.PI * 2;
    this.activeMinigame = {
      id,
      name: def.name,
      objectiveText: def.objectiveLabel,
      timeRemaining: def.duration,
      duration: def.duration,
      score: 0,
      targetScore: def.targetScore,
      finished: false,
      won: false,
      rewardFragments: 0,
      finishHoldTimer: 0,
      spawnTimer: 0.35,
      orbX: WORLD_SIZE / 2 + Math.cos(firstOrbAngle) * 180,
      orbY: WORLD_SIZE / 2 + Math.sin(firstOrbAngle) * 140,
      pulseTimer: 2.0,
    };

    if (id === 'training_dummies') {
      for (let i = 0; i < 4; i++) {
        this.spawnMinigameDummy(i);
      }
    }

    this.showBanner(`TREINO: ${def.name}`, 2.4);
    this.emitHud();
  }

  public exitMinigame() {
    if (this.status !== 'LOBBY' || !this.activeMinigame) return;
    this.activeMinigame = null;
    this.enterLobby(this.activeSaveData);
  }

  public startNewGame(saveData?: SaveData, profile?: CharacterProfile) {
    if (profile) {
      this.activeCharacterId = profile.id;
      this.activeCharacterName = profile.name;
      this.activeCharacterElement = profile.element;
      this.activeCharacterLevel = profile.characterLevel;
      this.activeCharacterXp = profile.characterXp;
      this.activeSaveData = profile.saveData;
    }
    if (saveData) {
      this.activeSaveData = saveData;
    }
    this.activeRegionId = this.activeSaveData.selectedRegion;
    this.activeDifficultyId = this.activeSaveData.selectedDifficulty ?? 'normal';
    this.world = createArenaWorld(this.activeRegionId);
    soundEngine.unlock();
    soundEngine.playButton();
    musicEngine.unlockAndStart();
    musicEngine.setTheme(this.activeRegionId, 1);

    this.activeMinigame = null;
    this.nearLobbyStation = null;
    this.player = this.createInitialPlayer(this.activeSaveData);

    // Apply single-run Merchant blessing if sealed in Sanctuary
    this.runXpMultiplier = 1;
    this.runBonusRerolls = 0;
    const blessing = this.activeSaveData.activeMerchantBlessing;
    if (blessing) {
      if (blessing === 'xp_surge') {
        this.runXpMultiplier = 1.3;
      } else if (blessing === 'extra_reroll') {
        this.runBonusRerolls = 2;
      } else if (blessing === 'iron_ward') {
        this.player.maxHp += 30;
        this.player.hp += 30;
        this.player.armor += 4;
      }
      this.onConsumeMerchantBlessing?.();
    }

    this.onLoreDiscovered?.(getLoreForRegion(this.activeRegionId));

    // In-run evolution ALWAYS starts at 1/6; permanent Lobby Arsenal level acts as mastery bonus!
    this.equippedWeaponInstances = this.player.equippedWeapons.map((id, idx) => ({
      id,
      level: 1,
      ascended: false,
      cooldownTimer: 0.18 + idx * 0.12,
    }));
    this.weaponMods = createDefaultWeaponModState();
    this.orbitalWeaponHitCooldowns.clear();
    this.bossOrbitalWeaponHitCooldown = 0;
    this.crystalOrbitalHitCooldowns.clear();
    this.bossCrystalHitCooldown = 0;

    this.encounteredEnemies.clear();
    this.enemyKillsByKind = {};
    this.encounteredBosses.clear();
    this.usedWeapons = new Set(this.player.equippedWeapons);
    this.usedPowers.clear();
    this.minHpReachedRatio = 1;
    this.elitesDefeatedInRun = 0;
    this.eventsCompletedInRun = 0;
    this.resetDamageTracking();

    this.nextWorldEventTimer = 38;
    this.lastWorldEventKind = null;
    this.activeWorldEvent = null;
    this.regionHazardTimer = 5.5;
    this.regionWarpTimer = 6.5;

    this.enemies = [];
    this.activeBoss = null;
    this.bossDefeatSeq = null;
    this.bossVictorySummary = null;
    this.endlessMode = false;
    this.endlessElapsedTime = 0;
    this.endlessStage = 1;
    this.endlessBossSpawnTimer = ENDLESS_BOSS_INTERVAL_SECONDS;
    this.endlessBossWarningShown = false;
    this.endlessBossesDefeated = 0;
    this.endlessBossStreak = 0;
    this.endlessMaxBossStreak = 0;
    this.endlessLastBossId = null;
    this.bossIntro = null;
    this.bossIntroTimer = 0;
    this.bossRewardsGranted.clear();
    this.runRewardsCommitted = false;
    this.extractedEarlyInRun = false;
    this.bossSpawnedThisRun = false;
    this.bossBonusFragments = 0;
    this.bossPhaseFragmentsEarned = 0;
    this.bossPhasesClearedCount = 0;
    this.bossKillTimeInRun = null;
    this.bossHitsTakenInRun = null;
    this.defeatedBossIdsInRun = [];
    this.bossDefeatedName = undefined;
    this.unlockedRegionName = undefined;
    this.arenaEventBanner = null;
    this.arenaEventBannerTimer = 0;

    this.floatingSwords = [];
    this.nextSwordId = 1;
    this.turrets = [];
    this.tentacleStrikes = [];
    this.slashArcVisuals = [];
    this.pendingSeismicWaves = [];
    this.recentAttackEchoes = [];
    this.reflectionBarrierTimer = 0;
    this.reflectionPulseCooldown = 0;
    this.crystalShardTimer = 0;
    this.grimoireOrbitAngle = 0;
    this.dashingSpectralTrailTimer = 0;
    this.illusions = [];
    this.chainsawSoundTimer = 0;
    this.flameSoundTimer = 0;

    this.healthDrops = [];
    this.shockwaves = [];
    this.chainVisuals = [];
    this.appliedUpgrades = {};
    this.activePowers = {};
    this.upgradeChoices = [];
    this.previousRollIds = [];
    this.rerollsRemaining = 1 + (this.activeSaveData.bonusRerollsPerLevel ?? 0) + this.runBonusRerolls;
    this.lastRunReward = null;
    this.elapsedTime = 0;
    this.kills = 0;
    this.spawnTimer = 0.4;
    this.shakeTime = 0;
    this.hitstopTimer = 0;

    for (const p of this.projectiles) p.active = false;
    for (const ep of this.enemyProjectiles) ep.active = false;
    for (const s of this.homingSouls) s.active = false;
    for (const h of this.groundHazards) h.active = false;
    for (const bt of this.bossTelegraphs) bt.active = false;
    for (const bb of this.bossBeams) bb.active = false;
    for (const g of this.gems) g.active = false;
    for (const pt of this.particles) pt.active = false;
    for (const ft of this.floatingTexts) ft.active = false;

    this.centerCameraImmediate();
    this.autoPausedByBackground = false;
    this.status = 'PLAYING';
    const diffName = DIFFICULTY_CATALOG[this.activeDifficultyId].name;
    this.showBanner(`${REGION_CATALOG[this.activeRegionId].name} · ${diffName}`, 2.8);

    for (let i = 0; i < 4; i++) {
      this.spawnEnemyAtAngle(
        (i / 4) * Math.PI * 2 + 0.4,
        i % 2 === 0 ? 'crawler' : 'stalker'
      );
    }

    this.emitHud();
  }

  public pauseGame() {
    if (this.status !== 'PLAYING') return;
    this.autoPausedByBackground = false;
    soundEngine.playButton();
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.status = 'PAUSED';
    this.emitHud();
  }

  public resumeGame() {
    if (this.status !== 'PAUSED') return;
    this.autoPausedByBackground = false;
    this.lastTimestamp = performance.now();
    soundEngine.resumeFromBackground(true);
    soundEngine.unlock();
    soundEngine.playButton();
    musicEngine.resumeFromBackground(true);
    musicEngine.unlockAndStart();
    this.status = 'PLAYING';
    this.emitHud();
  }

  public returnToTitle() {
    this.autoPausedByBackground = false;
    soundEngine.playButton();
    musicEngine.setTheme('title', 1);
    this.activeMinigame = null;
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.status = 'TITLE';
    this.emitHud();
  }

  public toggleMute(): boolean {
    const next = !soundEngine.isMuted();
    soundEngine.setMuted(next);
    musicEngine.setMuted(next);
    if (!next) {
      soundEngine.unlock();
      if (this.status !== 'PAUSED') {
        musicEngine.unlockAndStart();
      }
      soundEngine.playButton();
    }
    this.emitHud();
    return next;
  }

  public setJoystickVector(nx: number, ny: number) {
    const mag = Math.hypot(nx, ny);
    if (mag > 1) {
      this.joyX = nx / mag;
      this.joyY = ny / mag;
    } else {
      this.joyX = nx;
      this.joyY = ny;
    }
  }

  public triggerSkill() {
    this.triggerFixedSkill(0);
  }

  private attachBloodLinkTarget() {
    const p = this.player;
    let bestId: number | null = null;
    let bestD2 = 360 * 360;
    for (const e of this.enemies) {
      if (e.hp <= 0 || (e.mindControlledTimer ?? 0) > 0 || e.isMinigameDummy) continue;
      const d2 = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestId = e.id;
      }
    }
    if (this.activeBoss) {
      const b = this.activeBoss;
      const d2 = (b.x - p.x) ** 2 + (b.y - p.y) ** 2;
      if (d2 <= (360 + b.radius) ** 2 && (bestId === null || d2 < bestD2)) {
        p.bloodLinkIsBoss = true;
        p.bloodLinkEnemyId = null;
        return;
      }
    }
    p.bloodLinkIsBoss = false;
    p.bloodLinkEnemyId = bestId;
  }

  private findSafeTeleportDestination(dirX: number, dirY: number, maxDist: number): { x: number; y: number } {
    const p = this.player;
    const minB = WORLD_MARGIN + p.radius;
    const maxB = WORLD_SIZE - WORLD_MARGIN - p.radius;
    const steps = 18;
    let safeX = p.x;
    let safeY = p.y;
    for (let s = 1; s <= steps; s++) {
      const dist = (s / steps) * maxDist;
      const tx = Math.max(minB, Math.min(maxB, p.x + dirX * dist));
      const ty = Math.max(minB, Math.min(maxB, p.y + dirY * dist));
      let blocked = false;
      for (const obs of this.world.obstacles) {
        const minD = obs.radius + p.radius + 4;
        if ((tx - obs.x) ** 2 + (ty - obs.y) ** 2 < minD * minD) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        safeX = tx;
        safeY = ty;
      }
    }
    return { x: safeX, y: safeY };
  }

  public triggerFixedSkill(slot: 0 | 1) {
    if (this.status !== 'PLAYING') return;
    const p = this.player;
    const skill = p.fixedSkills[slot];
    if (!skill || (!this.endlessMode && skill.usesLeft <= 0) || skill.cooldownTimer > 0) return;

    const def = ELEMENTAL_SKILL_CATALOG[skill.id];
    soundEngine.unlock();
    if (!this.endlessMode) {
      skill.usesLeft = Math.max(0, skill.usesLeft - 1);
    }
    skill.activeTimer = skill.maxDuration;
    skill.cooldownTimer = skill.maxCooldown;

    p.skillName = p.fixedSkills[0].name;
    p.skillColor = p.fixedSkills[0].accentColor;
    p.skillCooldown = p.fixedSkills[0].cooldownTimer;
    p.skillMaxCooldown = p.fixedSkills[0].maxCooldown;

    this.hitstopTimer = 0.03;
    this.addShake(0.18, 4.5);

    switch (skill.id) {
      case 'vinculo_sangue': {
        p.bloodLinkTimer = skill.maxDuration;
        p.bloodLinkEnemyId = null;
        p.bloodLinkIsBoss = false;
        this.attachBloodLinkTarget();
        this.shockwaves.push({
          active: true,
          x: p.x,
          y: p.y,
          radius: 14,
          maxRadius: 150,
          life: 0.34,
          maxLife: 0.34,
          color: '#ef4444',
        });
        for (let i = 0; i < 18; i++) {
          const ang = (i / 18) * Math.PI * 2;
          const spd = 100 + Math.random() * 110;
          this.spawnParticle(
            p.x,
            p.y,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            def.palette[i % def.palette.length],
            0.35,
            3.8
          );
        }
        this.spawnFloatingText(p.x, p.y - 28, 'Vínculo de Sangue!', '#ef4444');
        soundEngine.playCurseInfuse();
        break;
      }
      case 'garra_sangue': {
        p.bloodClawTimer = skill.maxDuration;
        p.bloodClawTickTimer = 0.01;
        this.spawnFloatingText(p.x, p.y - 28, 'Garra de Sangue!', '#dc2626');
        soundEngine.playBloodBurst();
        break;
      }
      case 'decadencia': {
        p.decayFogTimer = skill.maxDuration;
        p.decayFogTickTimer = 0.02;
        this.shockwaves.push({
          active: true,
          x: p.x,
          y: p.y,
          radius: 18,
          maxRadius: 220,
          life: 0.42,
          maxLife: 0.42,
          color: '#64748b',
        });
        for (let i = 0; i < 24; i++) {
          const ang = (i / 24) * Math.PI * 2;
          const spd = 120 + Math.random() * 160;
          this.spawnParticle(
            p.x,
            p.y,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            def.palette[i % def.palette.length],
            0.46,
            4.5
          );
        }
        this.spawnFloatingText(p.x, p.y - 28, 'Névoa de Decadência!', '#94a3b8');
        soundEngine.playDarkCast();
        break;
      }
      case 'velocidade_mortal': {
        p.mortalSpeedTimer = skill.maxDuration;
        this.shockwaves.push({
          active: true,
          x: p.x,
          y: p.y,
          radius: 14,
          maxRadius: 120,
          life: 0.3,
          maxLife: 0.3,
          color: '#94a3b8',
        });
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2;
          const spd = 110 + Math.random() * 130;
          this.spawnParticle(
            p.x,
            p.y,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            def.palette[i % def.palette.length],
            0.3,
            3.5
          );
        }
        this.spawnFloatingText(p.x, p.y - 28, 'Velocidade Mortal · 2x!', '#94a3b8');
        soundEngine.playDash();
        break;
      }
      case 'teleporte_sombras': {
        let dirX = this.joyX;
        let dirY = this.joyY;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dirX -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dirX += 1;
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dirY -= 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dirY += 1;
        const mag = Math.hypot(dirX, dirY);
        if (mag > 0.08) {
          dirX /= mag;
          dirY /= mag;
        } else {
          dirX = p.facing;
          dirY = 0;
        }

        const originX = p.x;
        const originY = p.y;
        const dest = this.findSafeTeleportDestination(dirX, dirY, 210);
        const glyphs = ['Σ', 'Ω', 'Δ', 'Φ', 'Ψ'];

        this.shockwaves.push({
          active: true,
          x: originX,
          y: originY,
          radius: 10,
          maxRadius: 56,
          life: 0.34,
          maxLife: 0.34,
          color: '#fde047',
        });
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          this.spawnParticle(originX, originY, Math.cos(ang) * 95, Math.sin(ang) * 95, '#fbbf24', 0.32, 3.2);
        }
        this.spawnFloatingText(originX, originY - 14, glyphs[Math.floor(Math.random() * glyphs.length)], '#fde047');

        p.x = dest.x;
        p.y = dest.y;
        p.invulnTimer = Math.max(p.invulnTimer, 0.45);
        p.phantomDashTimer = Math.max(p.phantomDashTimer, 0.35);

        this.shockwaves.push({
          active: true,
          x: p.x,
          y: p.y,
          radius: 12,
          maxRadius: 72,
          life: 0.36,
          maxLife: 0.36,
          color: '#fbbf24',
        });
        for (let i = 0; i < 14; i++) {
          const ang = (i / 14) * Math.PI * 2;
          this.spawnParticle(p.x, p.y, Math.cos(ang) * 120, Math.sin(ang) * 120, '#fef08a', 0.34, 3.5);
        }
        this.spawnFloatingText(p.x, p.y - 24, glyphs[Math.floor(Math.random() * glyphs.length)], '#fef08a');
        soundEngine.playDash();
        break;
      }
      case 'controle_mental': {
        const pulseRadius = 260;
        this.shockwaves.push({
          active: true,
          x: p.x,
          y: p.y,
          radius: 16,
          maxRadius: pulseRadius,
          life: 0.4,
          maxLife: 0.4,
          color: '#facc15',
        });
        for (let i = 0; i < 24; i++) {
          const ang = (i / 24) * Math.PI * 2;
          const spd = 120 + Math.random() * 140;
          this.spawnParticle(
            p.x,
            p.y,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            def.palette[i % def.palette.length],
            0.38,
            3.6
          );
        }
        let converted = 0;
        for (const e of this.enemies) {
          if (e.hp <= 0 || e.isMinigameDummy || e.isRareEventTarget) continue;
          if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= (pulseRadius + e.radius) ** 2) {
            e.mindControlledTimer = skill.maxDuration;
            e.mindControlAttackCooldown = 0.2;
            converted += 1;
            this.spawnHitSparks(e.x, e.y, '#fde047', 7);
          }
        }
        if (
          this.activeBoss &&
          (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <=
            (pulseRadius + this.activeBoss.radius) ** 2
        ) {
          this.spawnFloatingText(
            this.activeBoss.x,
            this.activeBoss.y - this.activeBoss.radius - 16,
            'Chefe Imune!',
            '#fde047'
          );
        }
        this.spawnFloatingText(
          p.x,
          p.y - 28,
          converted > 0 ? `Controle Mental (${converted})!` : 'Pulso Ocultista!',
          '#facc15'
        );
        soundEngine.playDarkCast();
        break;
      }
      case 'eco_dolor': {
        p.ecoDolorTimer = skill.maxDuration;
        this.shockwaves.push({
          active: true,
          x: p.x,
          y: p.y,
          radius: 14,
          maxRadius: 140,
          life: 0.34,
          maxLife: 0.34,
          color: '#ec4899',
        });
        this.shockwaves.push({
          active: true,
          x: p.x,
          y: p.y,
          radius: 22,
          maxRadius: 175,
          life: 0.38,
          maxLife: 0.38,
          color: '#22d3ee',
        });
        for (let i = 0; i < 26; i++) {
          const ang = (i / 26) * Math.PI * 2;
          const spd = 120 + Math.random() * 150;
          this.spawnParticle(
            p.x,
            p.y,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            def.palette[i % def.palette.length],
            0.38,
            4
          );
        }
        this.spawnFloatingText(p.x, p.y - 28, 'Eco Dolor · 4x Dano!', '#ec4899');
        soundEngine.playCurseInfuse();
        break;
      }
      case 'bencao_maldita': {
        p.cursedBlessingTimer = skill.maxDuration;
        p.cursedBlessingTickTimer = 0.02;
        this.shockwaves.push({
          active: true,
          x: p.x,
          y: p.y,
          radius: 14,
          maxRadius: 165,
          life: 0.36,
          maxLife: 0.36,
          color: '#22d3ee',
        });
        this.spawnFloatingText(p.x, p.y - 28, 'Benção Maldita!', '#22d3ee');
        soundEngine.playElectroShock();
        break;
      }
    }

    this.emitHud();
  }

  private buildUpgradeDraftContext(previousOptionIds?: UpgradeId[]): UpgradeDraftContext {
    return {
      playerLevel: this.player.level,
      playerElement: this.player.element,
      appliedPassives: this.appliedUpgrades,
      inRunWeapons: this.equippedWeaponInstances,
      unlockedWeapons:
        this.activeSaveData.unlockedWeapons.length > 0
          ? this.activeSaveData.unlockedWeapons
          : STARTER_UNLOCKED_WEAPONS,
      activePowers: this.activePowers,
      unlockedPowers:
        this.activeSaveData.unlockedPowers.length > 0
          ? this.activeSaveData.unlockedPowers
          : STARTER_UNLOCKED_POWERS,
      activeSynergies: this.weaponMods.activeSynergies,
      previousOptionIds,
    };
  }

  public rerollUpgrades() {
    if (this.status !== 'LEVEL_UP' || this.rerollsRemaining <= 0) return;
    soundEngine.unlock();
    soundEngine.playReroll();
    this.rerollsRemaining -= 1;
    const prevIds = this.upgradeChoices.map((c) => c.id);
    this.previousRollIds = prevIds;
    this.upgradeChoices = rollUpgradeChoices(this.buildUpgradeDraftContext(prevIds), 3);
    this.emitHud();
  }

  public selectUpgrade(id: UpgradeId) {
    if (this.status !== 'LEVEL_UP') return;
    soundEngine.playButton();
    const res = applyInRunUpgrade(
      id,
      this.player,
      this.appliedUpgrades,
      this.equippedWeaponInstances,
      this.activePowers,
      this.activeSaveData.powerBaseLevels,
      this.weaponMods
    );
    if (res.acquiredWeapon) {
      this.usedWeapons.add(res.acquiredWeapon);
    }
    if (res.acquiredPower) {
      this.usedPowers.add(res.acquiredPower);
    } else if (id.startsWith('power_level:') || id.startsWith('power_ascend:')) {
      const pid = id.split(':')[1] as PowerId;
      this.usedPowers.add(pid);
    } else if (id.includes(':')) {
      const prefix = id.split(':')[0];
      if (prefix in POWER_CATALOG) {
        this.usedPowers.add(prefix as PowerId);
      }
    }

    if (res.ascendedTitle) {
      soundEngine.playAscension();
      soundEngine.playImportantUnlock();
      this.addShake(0.28, 6);
      this.showBanner(`ASCENSÃO SUPREMA: ${res.ascendedTitle}!`, 3.6);
      this.shockwaves.push({
        active: true,
        x: this.player.x,
        y: this.player.y,
        radius: 14,
        maxRadius: 170,
        life: 0.42,
        maxLife: 0.42,
        color: '#fbbf24',
      });
    }

    this.upgradeChoices = [];
    this.previousRollIds = [];

    // Handle queued XP if multiple levels were earned at once
    if (this.player.xp >= this.player.xpToNext) {
      this.openNextLevelUp();
      return;
    }

    this.status = 'PLAYING';
    this.emitHud();
  }

  public continueAfterVictory() {
    if (this.status !== 'VICTORY') return;
    soundEngine.unlock();
    soundEngine.playButton();
    // Preserve current map, character, weapons, powers, evolutions, and stats;
    // clear active enemy projectiles/telegraphs and grant a fair recovery pulse.
    for (const ep of this.enemyProjectiles) ep.active = false;
    for (const bt of this.bossTelegraphs) bt.active = false;
    for (const bb of this.bossBeams) bb.active = false;
    if (this.player.hp > 0 && this.player.hp < this.player.maxHp) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.round(this.player.maxHp * 0.25));
    }

    this.endlessMode = true;
    for (const sk of this.player.fixedSkills) {
      sk.usesLeft = sk.maxUses;
    }
    this.endlessElapsedTime = 0;
    this.endlessStage = 1;
    this.endlessBossSpawnTimer = ENDLESS_BOSS_INTERVAL_SECONDS;
    this.endlessBossWarningShown = false;
    this.endlessBossesDefeated = 0;
    this.endlessBossStreak = 0;
    this.endlessMaxBossStreak = 0;
    this.endlessLastBossId = REGION_CATALOG[this.activeRegionId].bossId;
    this.bossVictorySummary = null;
    this.bossIntro = null;
    this.bossIntroTimer = 0;
    this.status = 'PLAYING';
    musicEngine.setTheme(this.activeRegionId, 1);
    this.showBanner('Modo Infinito Ativado · Poderes Fixos Ilimitados', 3.8);
    this.emitHud();
  }

  public finalizeVictoryAndReturnToLobby(nextSaveData?: SaveData) {
    if (nextSaveData) {
      this.activeSaveData = nextSaveData;
    }
    this.commitRunRewardsIfNeeded();
    this.enterLobby(this.activeSaveData);
  }

  private hasExtractableRunProgress(): boolean {
    return (
      this.endlessMode ||
      this.elapsedTime >= 3 ||
      this.kills > 0 ||
      this.player.level > 1 ||
      this.totalDamageDealtInRun > 0 ||
      this.defeatedBossIdsInRun.length > 0
    );
  }

  public getPendingExtractionRewards(): { fragments: number; characterXp: number } {
    if (!this.hasExtractableRunProgress() || this.runRewardsCommitted) {
      return { fragments: 0, characterXp: 0 };
    }
    const region = REGION_CATALOG[this.activeRegionId];
    const reward = calculateRunRewards(
      this.elapsedTime,
      this.kills,
      this.player.level,
      this.player.totalXpCollected,
      this.activeSaveData.records,
      region.fragmentMultiplier,
      this.bossBonusFragments,
      this.bossDefeatedName,
      this.unlockedRegionName,
      this.activeDifficultyId,
      this.bossPhaseFragmentsEarned,
      this.bossPhasesClearedCount
    );
    const pendingFragments = Math.max(
      0,
      reward.totalFragments - reward.bossFragments - reward.bossPhaseFragments
    );
    const characterXp = calculateCharacterRunXp({
      elapsedTime: this.elapsedTime,
      kills: this.kills,
      level: this.player.level,
      defeatedBossCount: this.defeatedBossIdsInRun.length,
      elitesDefeated: this.elitesDefeatedInRun,
    });
    return {
      fragments: pendingFragments,
      characterXp,
    };
  }

  public finalizeRunAndReturnToLobby() {
    if (this.hasExtractableRunProgress() && !this.runRewardsCommitted) {
      this.extractedEarlyInRun = true;
      const preview = this.getPendingExtractionRewards();
      this.commitRunRewardsIfNeeded();
      this.enterLobby(this.activeSaveData);
      this.showBanner(
        preview.fragments > 0
          ? `Retorno ao Santuário · +${preview.fragments} Fragmentos e +${preview.characterXp} XP salvos!`
          : `Retorno ao Santuário · +${preview.characterXp} XP salvos!`,
        4.0
      );
      this.emitHud();
      return;
    }

    this.enterLobby(this.activeSaveData);
  }

  public proceedToNextRegion(nextRegionId: RegionId, nextSaveData?: SaveData) {
    if (nextSaveData) {
      this.activeSaveData = nextSaveData;
    }
    this.commitRunRewardsIfNeeded();
    const updated: SaveData = {
      ...this.activeSaveData,
      selectedRegion: nextRegionId,
    };
    this.startNewGame(updated);
  }

  private commitRunRewardsIfNeeded(): RunRewardSummary {
    const p = this.player;
    const region = REGION_CATALOG[this.activeRegionId];
    const reward = calculateRunRewards(
      this.elapsedTime,
      this.kills,
      p.level,
      p.totalXpCollected,
      this.activeSaveData.records,
      region.fragmentMultiplier,
      this.bossBonusFragments,
      this.bossDefeatedName,
      this.unlockedRegionName,
      this.activeDifficultyId,
      this.bossPhaseFragmentsEarned,
      this.bossPhasesClearedCount,
      this.endlessMode
        ? {
            endlessMode: true,
            endlessElapsedTime: this.endlessElapsedTime,
            endlessBossesDefeated: this.endlessBossesDefeated,
            maxBossStreak: this.endlessMaxBossStreak,
            endlessStageReached: this.endlessStage,
            regionId: region.id,
            regionName: region.name,
          }
        : undefined
    );
    const dmgSummary = this.getDamageHighlights();
    this.lastRunReward = reward;
    if (!this.runRewardsCommitted) {
      this.runRewardsCommitted = true;
      this.onRunEnd?.(reward, {
        elapsedTime: this.elapsedTime,
        kills: this.kills,
        level: p.level,
        totalXpCollected: p.totalXpCollected,
        minHpReachedRatio: this.minHpReachedRatio,
        encounteredEnemies: Array.from(this.encounteredEnemies),
        enemyKillsByKind: { ...this.enemyKillsByKind },
        encounteredBosses: Array.from(this.encounteredBosses),
        usedWeapons: Array.from(this.usedWeapons),
        usedPowers: Array.from(this.usedPowers),
        difficultyUsed: this.activeDifficultyId,
        bossPhasesCleared: this.bossPhasesClearedCount,
        bossKillTime: this.bossKillTimeInRun,
        bossHitsTaken: this.bossHitsTakenInRun,
        defeatedBossIdsInRun: [...this.defeatedBossIdsInRun],
        elitesDefeatedInRun: this.elitesDefeatedInRun,
        eventsCompletedInRun: this.eventsCompletedInRun,
        endlessMode: this.endlessMode,
        endlessElapsedTime: this.endlessElapsedTime,
        endlessBossesDefeated: this.endlessBossesDefeated,
        endlessMaxBossStreak: this.endlessMaxBossStreak,
        endlessStageReached: this.endlessStage,
        regionId: region.id,
        totalDamageDealt: dmgSummary.totalDamageDealt,
        damageTaken: dmgSummary.damageTaken,
        damageByWeapon: dmgSummary.damageByWeapon,
        damageByPower: dmgSummary.damageByPower,
        damageBySkill: dmgSummary.damageBySkill,
        topWeaponId: dmgSummary.topWeaponId,
        topWeaponName: dmgSummary.topWeaponName,
        topWeaponDamage: dmgSummary.topWeaponDamage,
        topPowerId: dmgSummary.topPowerId,
        topPowerName: dmgSummary.topPowerName,
        topPowerDamage: dmgSummary.topPowerDamage,
        extractedEarly: this.extractedEarlyInRun,
      });
    }
    return reward;
  }

  private resetDamageTracking() {
    this.totalDamageDealtInRun = 0;
    this.damageTakenInRun = 0;
    this.damageByWeapon = {};
    this.damageByPower = {};
    this.damageBySkill = {};
  }

  private recordDamageDealt(source: DamageSourceInfo | undefined, amount: number) {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const rounded = Math.round(amount);
    if (rounded <= 0) return;
    this.totalDamageDealtInRun += rounded;
    if (!source?.id) return;
    if (source.kind === 'weapon') {
      const wid = source.id as WeaponId;
      this.damageByWeapon[wid] = (this.damageByWeapon[wid] ?? 0) + rounded;
    } else if (source.kind === 'power') {
      const pid = source.id as PowerId;
      this.damageByPower[pid] = (this.damageByPower[pid] ?? 0) + rounded;
    } else if (source.kind === 'skill') {
      this.damageBySkill[source.id] = (this.damageBySkill[source.id] ?? 0) + rounded;
    }
  }

  private getDamageHighlights() {
    let topWeaponId: WeaponId | null = null;
    let topWeaponDamage = 0;
    for (const [wid, dmg] of Object.entries(this.damageByWeapon) as Array<[WeaponId, number | undefined]>) {
      const val = Math.round(dmg ?? 0);
      if (val > topWeaponDamage) {
        topWeaponDamage = val;
        topWeaponId = wid;
      }
    }

    let topPowerId: PowerId | null = null;
    let topPowerDamage = 0;
    for (const [pid, dmg] of Object.entries(this.damageByPower) as Array<[PowerId, number | undefined]>) {
      const val = Math.round(dmg ?? 0);
      if (val > topPowerDamage) {
        topPowerDamage = val;
        topPowerId = pid;
      }
    }

    return {
      totalDamageDealt: Math.round(this.totalDamageDealtInRun),
      damageTaken: Math.round(this.damageTakenInRun),
      damageByWeapon: { ...this.damageByWeapon },
      damageByPower: { ...this.damageByPower },
      damageBySkill: { ...this.damageBySkill },
      topWeaponId,
      topWeaponName: topWeaponId ? WEAPON_CATALOG[topWeaponId]?.name ?? null : null,
      topWeaponDamage,
      topPowerId,
      topPowerName: topPowerId ? POWER_CATALOG[topPowerId]?.name ?? null : null,
      topPowerDamage,
    };
  }

  private computeFadeOpacity(timer: number, maxTimer: number): number {
    if (timer <= 0 || maxTimer <= 0) return 0;
    const elapsed = maxTimer - timer;
    const fadeIn = Math.min(1, elapsed / 0.25);
    const fadeOutWindow = Math.min(1.1, maxTimer * 0.4);
    const fadeOut = Math.min(1, timer / Math.max(0.05, fadeOutWindow));
    return Number(Math.max(0, Math.min(1, Math.min(fadeIn, fadeOut))).toFixed(3));
  }

  private showBanner(text: string, duration = 3.2) {
    this.bannerText = text;
    this.bannerTimer = duration;
    this.bannerMaxTimer = Math.max(0.5, duration);
  }

  private getActiveWeaponSummaries(): ActiveWeaponSummary[] {
    return this.equippedWeaponInstances.map((w) => {
      const def = WEAPON_CATALOG[w.id];
      const asc = w.ascended ? getAscensionForWeapon(w.id) : undefined;
      return {
        id: w.id,
        name: asc ? asc.ascendedName : w.level >= 5 ? def.evolvedName : def.name,
        level: w.level,
        ascended: w.ascended,
        color: asc ? asc.accentColor : def.accentColor,
        element: def.element,
        circleTier: getPowerCircleAtLevel(w.level, w.ascended),
      };
    });
  }

  private getActivePowerSummaries(): ActivePowerSummary[] {
    const list: ActivePowerSummary[] = [];
    for (const key of Object.keys(this.activePowers) as PowerId[]) {
      const inst = this.activePowers[key];
      if (!inst) continue;
      const asc = inst.ascended ? getAscensionForPower(inst.id) : undefined;
      const pDef = POWER_CATALOG[inst.id];
      list.push({
        id: inst.id,
        name: asc ? asc.ascendedName : pDef.name,
        level: inst.level,
        ascended: inst.ascended,
        color: asc ? asc.accentColor : pDef.accentColor,
        element: pDef.element,
        circleTier: inst.circleTier ?? getPowerCircleAtLevel(inst.level, inst.ascended),
      });
    }
    return list;
  }

  private emitHud() {
    const b = this.activeBoss;
    const diffDef = DIFFICULTY_CATALOG[this.activeDifficultyId];
    const currentAttackDef =
      b && b.currentAttackId
        ? BOSS_CATALOG[b.id].attacks.find((a) => a.id === b.currentAttackId) ?? null
        : null;

    const endlessScaling = this.endlessMode
      ? computeEndlessScaling(this.endlessElapsedTime, this.endlessBossesDefeated)
      : null;

    this.onHudUpdate({
      status: this.status,
      characterId: this.activeCharacterId,
      characterName: this.activeCharacterName,
      characterLevel: this.activeCharacterLevel,
      characterXp: this.activeCharacterXp,
      characterXpNext: getCharacterXpRequired(this.activeCharacterLevel),
      playerElement: this.player.element,
      regionId: this.activeRegionId,
      regionName: REGION_CATALOG[this.activeRegionId].name,
      difficultyName: diffDef.name,
      endlessMode: this.endlessMode,
      endless:
        this.endlessMode && endlessScaling
          ? {
              elapsedTime: this.endlessElapsedTime,
              stage: this.endlessStage,
              stageTitle: endlessScaling.stageTitle,
              bossesDefeated: this.endlessBossesDefeated,
              maxBossStreak: this.endlessMaxBossStreak,
              nextBossInSeconds: Math.max(0, Math.ceil(this.endlessBossSpawnTimer)),
              bossApproachingSoon:
                !this.activeBoss &&
                this.endlessBossSpawnTimer <= ENDLESS_BOSS_WARNING_SECONDS &&
                this.endlessBossSpawnTimer > 0,
            }
          : null,
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      shield: Math.ceil(this.player.shield),
      maxShield: this.player.maxShield,
      tempRegenActive: this.player.tempRegenTimer > 0,
      curseActive: this.player.curseWeaponTimer > 0,
      cinerariaActive: this.player.cinerariaTimer > 0,
      coincidenceActive: this.player.coincidenceTimer > 0,
      level: this.player.level,
      xp: this.player.xp,
      xpToNext: this.player.xpToNext,
      elapsedTime: this.elapsedTime,
      kills: this.kills,
      skillName: this.player.fixedSkills[0].name,
      skillColor: this.player.fixedSkills[0].accentColor,
      skillCooldown: Math.max(0, this.player.fixedSkills[0].cooldownTimer),
      skillMaxCooldown: this.player.fixedSkills[0].maxCooldown,
      skillReady:
        (this.endlessMode || this.player.fixedSkills[0].usesLeft > 0) &&
        this.player.fixedSkills[0].cooldownTimer <= 0,
      fixedSkills: this.player.fixedSkills.map((sk) => ({
        ...sk,
        unlimitedUses: this.endlessMode,
        ready: (this.endlessMode || sk.usesLeft > 0) && sk.cooldownTimer <= 0,
      })),
      upgradeChoices: this.upgradeChoices,
      rerollsRemaining: this.rerollsRemaining,
      appliedUpgrades: { ...this.appliedUpgrades },
      activeWeapons: this.getActiveWeaponSummaries(),
      activePowers: this.getActivePowerSummaries(),
      activeSynergies: [...this.weaponMods.activeSynergies],
      boss: b
        ? {
            id: b.id,
            name: b.name,
            title: b.title,
            category: b.category,
            element: getBossElement(b.id),
            hp: Math.max(0, Math.ceil(b.hp)),
            maxHp: b.maxHp,
            shield: Math.max(0, Math.ceil(b.shield)),
            maxShield: b.maxShield,
            phase: b.phase,
            phaseName: b.phaseName,
            accentColor: b.accentColor,
            auraColor: b.auraColor,
            activeAttackName:
              b.aiState === 'windup' && currentAttackDef ? currentAttackDef.name : null,
            activeEventName: b.activeArenaEventName,
            difficultyName: diffDef.name,
            isVulnerable: b.vulnerableTimer > 0,
            endlessCycle: b.endlessCycle,
          }
        : null,
      bossIntro: this.bossIntroTimer > 0 ? this.bossIntro : null,
      bossVictory: this.bossVictorySummary,
      worldEvent: this.activeWorldEvent
        ? {
            id: this.activeWorldEvent.kind,
            name: this.activeWorldEvent.name,
            objectiveText: this.activeWorldEvent.objectiveText,
            timeRemaining: Math.max(0, this.activeWorldEvent.timeRemaining),
            maxTime: this.activeWorldEvent.maxTime,
            accentColor: this.activeWorldEvent.accentColor,
          }
        : null,
      minigame: this.activeMinigame
        ? {
            id: this.activeMinigame.id,
            name: this.activeMinigame.name,
            objectiveText: this.activeMinigame.objectiveText,
            timeRemaining: Math.max(0, this.activeMinigame.timeRemaining),
            score: this.activeMinigame.score,
            targetScore: this.activeMinigame.targetScore,
            finished: this.activeMinigame.finished,
            won: this.activeMinigame.won,
            rewardFragments: this.activeMinigame.rewardFragments,
          }
        : null,
      nearLobbyStation: this.status === 'LOBBY' && !this.activeMinigame ? this.nearLobbyStation : null,
      arenaEventBanner:
        this.arenaEventBannerTimer > 0 ? this.arenaEventBanner : null,
      bannerText: this.bannerTimer > 0 ? this.bannerText : null,
      bannerOpacity:
        this.bannerTimer > 0
          ? this.computeFadeOpacity(this.bannerTimer, this.bannerMaxTimer)
          : 0,
      arenaEventBannerOpacity:
        this.arenaEventBannerTimer > 0
          ? this.computeFadeOpacity(this.arenaEventBannerTimer, this.arenaEventBannerMaxTimer)
          : 0,
      bossIntroOpacity:
        this.bossIntroTimer > 0
          ? this.computeFadeOpacity(this.bossIntroTimer, this.bossIntroMaxTimer)
          : 0,
      worldEventOpacity: this.activeWorldEvent
        ? this.computeFadeOpacity(
            this.activeWorldEvent.timeRemaining,
            this.activeWorldEvent.maxTime
          )
        : 0,
      runReward: this.lastRunReward,
      pendingExtractionRewards:
        this.status === 'PAUSED' ? this.getPendingExtractionRewards() : null,
      autoPaused: this.status === 'PAUSED' && this.autoPausedByBackground,
      ...(() => {
        const dmg = this.getDamageHighlights();
        return {
          totalDamageDealt: dmg.totalDamageDealt,
          damageTaken: dmg.damageTaken,
          topWeaponId: dmg.topWeaponId,
          topWeaponName: dmg.topWeaponName,
          topWeaponDamage: dmg.topWeaponDamage,
          topPowerId: dmg.topPowerId,
          topPowerName: dmg.topPowerName,
          topPowerDamage: dmg.topPowerDamage,
        };
      })(),
      muted: soundEngine.isMuted(),
    });
  }

  // ============================================================================
  // UPDATE LOOP
  // ============================================================================
  private update(dt: number) {
    this.worldTime += dt;

    if (this.status === 'TITLE') {
      const targetCamX =
        WORLD_SIZE / 2 - this.viewW / 2 + Math.cos(this.worldTime * 0.16) * 260;
      const targetCamY =
        WORLD_SIZE / 2 - this.viewH / 2 + Math.sin(this.worldTime * 0.13) * 190;
      this.camX += (targetCamX - this.camX) * Math.min(1, dt * 3);
      this.camY += (targetCamY - this.camY) * Math.min(1, dt * 3);
      return;
    }

    if (this.status === 'LOBBY') {
      if (this.bannerTimer > 0) {
        this.bannerTimer = Math.max(0, this.bannerTimer - dt);
        if (this.bannerTimer === 0) this.bannerText = null;
      }
      if (this.activeMinigame) {
        this.updateLobbyMinigame(dt);
        return;
      }
      if (this.lobbyMovementEnabled) {
        this.updateLobbyFreeWalk(dt);
      } else {
        this.player.vx = 0;
        this.player.vy = 0;
        this.updateCamera(dt);
      }
      this.hudSyncTimer += dt;
      if (this.hudSyncTimer >= 0.08) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }
      return;
    }

    if (this.status !== 'PLAYING') {
      return;
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) this.bannerText = null;
    }
    if (this.arenaEventBannerTimer > 0) {
      this.arenaEventBannerTimer = Math.max(0, this.arenaEventBannerTimer - dt);
      if (this.arenaEventBannerTimer === 0) this.arenaEventBanner = null;
    }
    if (this.bossIntroTimer > 0) {
      this.bossIntroTimer = Math.max(0, this.bossIntroTimer - dt);
      if (this.bossIntroTimer === 0) this.bossIntro = null;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateCamera(dt);
      return;
    }

    this.elapsedTime += dt;
    if (this.endlessMode && !this.bossDefeatSeq) {
      this.endlessElapsedTime += dt;
      const endlessScaling = computeEndlessScaling(
        this.endlessElapsedTime,
        this.endlessBossesDefeated
      );
      if (endlessScaling.stage > this.endlessStage) {
        this.endlessStage = endlessScaling.stage;
        this.showBanner(
          `Modo Infinito · Estágio ${endlessScaling.stage}: ${endlessScaling.stageTitle}`,
          3.4
        );
        soundEngine.playWaveEscalation();
        if (endlessScaling.stage % 2 === 0 && this.enemies.length < endlessScaling.maxEnemies) {
          this.arenaEventBanner = 'Ameaça Especial: Elites & Guardiões em Avanço';
          this.arenaEventBannerTimer = 3.6;
          this.arenaEventBannerMaxTimer = 3.6;
          const ang = Math.random() * Math.PI * 2;
          const spawnR = Math.max(this.viewW, this.viewH) * 0.58 + 50;
          const kind: EnemyKind = endlessScaling.stage >= 4 ? 'protector' : 'automaton';
          this.spawnEnemyAtPos(
            this.player.x + Math.cos(ang) * spawnR,
            this.player.y + Math.sin(ang) * spawnR,
            kind,
            false,
            true
          );
        }
      }
    }

    // Handle active boss defeat burst sequence cleanly before opening Victory modal
    if (this.bossDefeatSeq) {
      this.bossDefeatSeq.timer -= dt;
      this.bossDefeatSeq.sparkTimer -= dt;
      if (this.bossDefeatSeq.sparkTimer <= 0) {
        this.bossDefeatSeq.sparkTimer = 0.14;
        const ang = Math.random() * Math.PI * 2;
        const r = 18 + Math.random() * 44;
        const sx = this.bossDefeatSeq.x + Math.cos(ang) * r;
        const sy = this.bossDefeatSeq.y + Math.sin(ang) * r;
        this.spawnHitSparks(sx, sy, '#fbbf24', 8);
        this.shockwaves.push({
          active: true,
          x: sx,
          y: sy,
          radius: 10,
          maxRadius: 90,
          life: 0.25,
          maxLife: 0.25,
          color: '#f8fafc',
        });
      }
      this.updateEffects(dt);
      this.updateCamera(dt);
      if (this.bossDefeatSeq.timer <= 0) {
        this.finalizeBossVictory();
      }
      return;
    }

    if (this.chainsawSoundTimer > 0) this.chainsawSoundTimer = Math.max(0, this.chainsawSoundTimer - dt);
    if (this.flameSoundTimer > 0) this.flameSoundTimer = Math.max(0, this.flameSoundTimer - dt);

    this.updatePlayer(dt);
    this.updateAutoWeapon(dt);
    this.updateFloatingSwords(dt);
    this.updateTurrets(dt);
    this.updatePendingSeismicWaves(dt);
    this.updateWeaponOrbitals(dt);
    this.updateOrbitBlades(dt);
    this.updatePowers(dt);
    this.updateIllusions(dt);
    this.updateReflectionBarrier(dt);
    this.updateProjectiles(dt);
    this.updateEnemyProjectiles(dt);
    this.updateHomingSouls(dt);
    this.updateGroundHazards(dt);
    this.updateBossTelegraphsAndBeams(dt);
    this.updateRegionEnvironment(dt);
    this.updateWorldEvents(dt);
    this.updateSpawner(dt);
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updatePickups(dt);
    this.updateEffects(dt);
    this.updateCamera(dt);

    if (this.player.maxHp > 0) {
      this.minHpReachedRatio = Math.min(
        this.minHpReachedRatio,
        this.player.hp / this.player.maxHp
      );
    }

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updateFixedSkills(dt: number) {
    const p = this.player;
    for (const sk of p.fixedSkills) {
      if (sk.activeTimer > 0) sk.activeTimer = Math.max(0, sk.activeTimer - dt);
      if (sk.cooldownTimer > 0) sk.cooldownTimer = Math.max(0, sk.cooldownTimer - dt);
    }
    p.skillName = p.fixedSkills[0].name;
    p.skillColor = p.fixedSkills[0].accentColor;
    p.skillCooldown = p.fixedSkills[0].cooldownTimer;
    p.skillMaxCooldown = p.fixedSkills[0].maxCooldown;

    if (p.bloodLinkTimer > 0) {
      p.bloodLinkTimer = Math.max(0, p.bloodLinkTimer - dt);
      let linkedValid = false;
      if (p.bloodLinkIsBoss && this.activeBoss) {
        linkedValid =
          (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <= 520 * 520;
      } else if (p.bloodLinkEnemyId !== null) {
        const linked = this.enemies.find(
          (e) => e.id === p.bloodLinkEnemyId && e.hp > 0 && (e.mindControlledTimer ?? 0) <= 0
        );
        linkedValid = Boolean(linked && (linked.x - p.x) ** 2 + (linked.y - p.y) ** 2 <= 520 * 520);
      }
      if (!linkedValid) {
        this.attachBloodLinkTarget();
      }
      if (p.bloodLinkTimer <= 0) {
        p.bloodLinkEnemyId = null;
        p.bloodLinkIsBoss = false;
      }
    }

    if (p.bloodClawTimer > 0) {
      p.bloodClawTimer = Math.max(0, p.bloodClawTimer - dt);
      p.bloodClawTickTimer -= dt;
      if (p.bloodClawTickTimer <= 0) {
        p.bloodClawTickTimer = 0.32;
        const clawRadius = 135;
        const clawDmg = Math.round((26 + p.level * 4) * p.globalDamageMult);
        const target = this.findClosestCombatTarget(clawRadius * 1.4);
        const baseAng = target
          ? Math.atan2(target.y - p.y, target.x - p.x)
          : p.facing === 1
            ? 0
            : Math.PI;
        const colors = ['#ef4444', '#dc2626', '#f43f5e'];
        for (let k = 0; k < 3; k++) {
          this.slashArcVisuals.push({
            active: true,
            x: p.x,
            y: p.y,
            angle: baseAng + (k - 1) * 0.42,
            radius: clawRadius,
            arcSpan: 1.3,
            life: 0.22,
            maxLife: 0.22,
            color: colors[k],
          });
        }
        for (let d = 0; d < 8; d++) {
          const ang = baseAng + (Math.random() - 0.5) * 1.6;
          const spd = 110 + Math.random() * 140;
          this.spawnParticle(
            p.x,
            p.y,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            colors[d % colors.length],
            0.28,
            3.5
          );
        }
        const r2 = clawRadius * clawRadius;
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          if ((e.mindControlledTimer ?? 0) > 0) continue;
          const dx = e.x - p.x;
          const dy = e.y - p.y;
          const d2 = dx * dx + dy * dy;
          if (d2 <= r2 + e.radius * e.radius) {
            e.bleedTimer = Math.max(e.bleedTimer, 3.0);
            e.bleedTickTimer = Math.min(e.bleedTickTimer || 0.55, 0.55);
            e.bleedDamage = Math.max(8, Math.round(clawDmg * 0.35));
            e.bleedSource = { kind: 'skill', id: 'garra_sangue' };
            const dist = Math.max(1, Math.sqrt(d2));
            this.damageEnemy(
              e,
              clawDmg,
              (dx / dist) * 130,
              (dy / dist) * 130,
              '#f43f5e',
              false,
              'sangue',
              { source: { kind: 'skill', id: 'garra_sangue' } }
            );
          }
        }
        if (
          this.activeBoss &&
          (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <=
            (clawRadius + this.activeBoss.radius) ** 2
        ) {
          this.activeBoss.bleedTimer = Math.max(this.activeBoss.bleedTimer, 2.8);
          this.activeBoss.bleedTickTimer = Math.min(this.activeBoss.bleedTickTimer || 0.6, 0.6);
          this.activeBoss.bleedDamage = Math.max(8, Math.round(clawDmg * 0.25));
          this.activeBoss.bleedSource = { kind: 'skill', id: 'garra_sangue' };
          this.damageBoss(clawDmg, '#f43f5e', false, 'sangue', {
            source: { kind: 'skill', id: 'garra_sangue' },
          });
        }
        soundEngine.playBloodBurst();
      }
    }

    if (p.decayFogTimer > 0) {
      p.decayFogTimer = Math.max(0, p.decayFogTimer - dt);
      p.decayFogTickTimer -= dt;
      if (Math.random() < 0.75) {
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.random() * Math.max(this.viewW, this.viewH) * 0.48;
        this.spawnParticle(
          p.x + Math.cos(ang) * rad,
          p.y + Math.sin(ang) * rad,
          (Math.random() - 0.5) * 28,
          -14 - Math.random() * 20,
          Math.random() < 0.5 ? '#334155' : '#64748b',
          0.55,
          5
        );
      }
      if (p.decayFogTickTimer <= 0) {
        p.decayFogTickTimer = 0.45;
        const fogRadius = Math.max(this.viewW, this.viewH) * 0.6;
        const fogR2 = fogRadius * fogRadius;
        const fogDmg = Math.round((14 + p.level * 2.5) * p.globalDamageMult);
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          if ((e.mindControlledTimer ?? 0) > 0) continue;
          if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= fogR2 + e.radius * e.radius) {
            e.slowTimer = Math.max(e.slowTimer, 1.2);
            e.weakenedTimer = Math.max(e.weakenedTimer ?? 0, 1.2);
            this.damageEnemy(e, fogDmg, 0, 0, '#94a3b8', false, 'morte', {
              skipEchoAmp: true,
              source: { kind: 'skill', id: 'decadencia' },
            });
          }
        }
        if (
          this.activeBoss &&
          (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <=
            (fogRadius + this.activeBoss.radius) ** 2
        ) {
          this.activeBoss.slowTimer = Math.max(this.activeBoss.slowTimer, 0.9);
          this.damageBoss(fogDmg, '#94a3b8', false, 'morte', {
            skipEchoAmp: true,
            source: { kind: 'skill', id: 'decadencia' },
          });
        }
      }
    }

    if (p.mortalSpeedTimer > 0) {
      p.mortalSpeedTimer = Math.max(0, p.mortalSpeedTimer - dt);
      if (Math.hypot(p.vx, p.vy) > 30 && Math.random() < 0.75) {
        this.spawnParticle(
          p.x + (Math.random() - 0.5) * 10,
          p.y + (Math.random() - 0.5) * 10,
          -p.vx * 0.14,
          -p.vy * 0.14,
          Math.random() < 0.5 ? '#64748b' : '#334155',
          0.26,
          4.5
        );
      }
    }

    if (p.ecoDolorTimer > 0) {
      p.ecoDolorTimer = Math.max(0, p.ecoDolorTimer - dt);
      if (Math.random() < 0.65) {
        const pal = ELEMENTAL_SKILL_CATALOG.eco_dolor.palette;
        const ang = Math.random() * Math.PI * 2;
        this.spawnParticle(
          p.x + Math.cos(ang) * 16,
          p.y + Math.sin(ang) * 16,
          Math.cos(ang) * 40,
          Math.sin(ang) * 40,
          pal[Math.floor(Math.random() * pal.length)],
          0.24,
          3.4
        );
      }
    }

    if (p.cursedBlessingTimer > 0) {
      p.cursedBlessingTimer = Math.max(0, p.cursedBlessingTimer - dt);
      p.cursedBlessingTickTimer -= dt;
      if (p.cursedBlessingTickTimer <= 0) {
        p.cursedBlessingTickTimer = 0.28;
        const strikeRadius = 265;
        const r2 = strikeRadius * strikeRadius;
        const pal = ELEMENTAL_SKILL_CATALOG.bencao_maldita.palette;
        const boltDmg = Math.round((28 + p.level * 4) * p.globalDamageMult);
        const candidates = this.enemies
          .filter(
            (e) =>
              e.hp > 0 &&
              (e.mindControlledTimer ?? 0) <= 0 &&
              (e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= r2
          )
          .sort(
            (a, b) =>
              (a.x - p.x) ** 2 + (a.y - p.y) ** 2 - ((b.x - p.x) ** 2 + (b.y - p.y) ** 2)
          );
        const bossValid = Boolean(
          this.activeBoss &&
            (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <=
              (strikeRadius + this.activeBoss.radius) ** 2
        );

        let hitsDone = 0;
        for (let idx = 0; idx < candidates.length && hitsDone < 3; idx++) {
          const tgt = candidates[idx];
          const col = pal[(idx + Math.floor(this.worldTime * 10)) % pal.length];
          this.chainVisuals.push({
            x1: p.x + (Math.random() - 0.5) * 18,
            y1: p.y - 24,
            x2: tgt.x,
            y2: tgt.y,
            life: 0.22,
            maxLife: 0.22,
            color: col,
          });
          this.shockwaves.push({
            active: true,
            x: tgt.x,
            y: tgt.y,
            radius: 6,
            maxRadius: 34,
            life: 0.2,
            maxLife: 0.2,
            color: col,
          });
          tgt.shockTimer = Math.max(tgt.shockTimer, 2.2);
          tgt.shockTickTimer = Math.min(tgt.shockTickTimer || 0.55, 0.55);
          tgt.shockDamage = Math.max(6, Math.round(boltDmg * 0.24));
          tgt.shockSource = { kind: 'skill', id: 'bencao_maldita' };
          this.damageEnemy(tgt, boltDmg, 0, 0, col, false, 'energia', {
            source: { kind: 'skill', id: 'bencao_maldita' },
          });
          hitsDone += 1;
        }
        if (bossValid && this.activeBoss && hitsDone < 3) {
          const b = this.activeBoss;
          const col = pal[Math.floor(this.worldTime * 12) % pal.length];
          this.chainVisuals.push({
            x1: p.x,
            y1: p.y - 24,
            x2: b.x,
            y2: b.y,
            life: 0.22,
            maxLife: 0.22,
            color: col,
          });
          b.shockTimer = Math.max(b.shockTimer, 2.0);
          b.shockTickTimer = Math.min(b.shockTickTimer || 0.55, 0.55);
          b.shockDamage = Math.max(6, Math.round(boltDmg * 0.2));
          b.shockSource = { kind: 'skill', id: 'bencao_maldita' };
          this.damageBoss(boltDmg, col, false, 'energia', {
            source: { kind: 'skill', id: 'bencao_maldita' },
          });
          hitsDone += 1;
        }
        if (hitsDone > 0) {
          soundEngine.playElectroShock();
        }
      }
    }
  }

  private updatePlayer(dt: number) {
    const p = this.player;

    if (p.invulnTimer > 0) p.invulnTimer -= dt;
    if (p.hitFlashTimer > 0) p.hitFlashTimer -= dt;
    if (p.phantomDashTimer > 0) p.phantomDashTimer -= dt;
    this.updateFixedSkills(dt);

    // Passive HP regeneration from permanent upgrades
    if (p.regen > 0 && p.hp > 0 && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);
    }

    // Temporary Cicatrização regeneration
    if (p.tempRegenTimer > 0) {
      p.tempRegenTimer = Math.max(0, p.tempRegenTimer - dt);
      if (p.hp > 0 && p.hp < p.maxHp && p.tempRegenRate > 0) {
        p.hp = Math.min(p.maxHp, p.hp + p.tempRegenRate * dt);
      }
      if (p.tempRegenTimer <= 0) {
        p.tempRegenRate = 0;
      }
    }

    // Paranormal buffs decay & Armadura de Sangue expiry burst
    if (p.shieldTimer > 0) {
      p.shieldTimer = Math.max(0, p.shieldTimer - dt);
      if (p.shieldTimer <= 0) {
        const hadShield = p.shield > 0;
        p.shield = 0;
        p.damageReduction = 0;
        p.thornsDamage = 0;
        const ba = this.activePowers.armadura_de_sangue;
        if (hadShield && ba && (ba.level >= 4 || ba.ascended)) {
          this.triggerBloodArmorBurst(ba);
        }
      }
    }
    if (p.curseWeaponTimer > 0) {
      p.curseWeaponTimer = Math.max(0, p.curseWeaponTimer - dt);
      if (p.curseWeaponTimer <= 0) p.curseWeaponBonus = 0;
    }
    if (p.cinerariaTimer > 0) {
      p.cinerariaTimer = Math.max(0, p.cinerariaTimer - dt);
      if (p.cinerariaTimer <= 0) p.cinerariaAmp = 0;
    }
    if (p.coincidenceTimer > 0) {
      p.coincidenceTimer = Math.max(0, p.coincidenceTimer - dt);
      if (p.coincidenceTimer <= 0) p.dodgeChance = 0;
    }

    let moveX = this.joyX;
    let moveY = this.joyY;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveY += 1;

    const len = Math.hypot(moveX, moveY);
    if (len > 1) {
      moveX /= len;
      moveY /= len;
    } else if (len > 0.08 && len <= 1 && Math.hypot(this.joyX, this.joyY) === 0) {
      moveX /= len;
      moveY /= len;
    }

    if (Math.abs(moveX) > 0.05) {
      p.facing = moveX >= 0 ? 1 : -1;
    }

    const dashBoost = p.phantomDashTimer > 0 ? 2.15 : 1;
    const mortalMult = p.mortalSpeedTimer > 0 ? 2.0 : 1;
    p.vx = moveX * p.speed * dashBoost * mortalMult;
    p.vy = moveY * p.speed * dashBoost * mortalMult;

    if (p.phantomDashTimer > 0 && Math.random() < 0.7) {
      this.spawnParticle(p.x, p.y, 0, 0, p.skillColor, 0.25, 5);
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    for (const obs of this.world.obstacles) {
      const dx = p.x - obs.x;
      const dy = p.y - obs.y;
      const minDist = p.radius + obs.radius;
      const d2 = dx * dx + dy * dy;
      if (d2 < minDist * minDist && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        const push = minDist - d;
        p.x += (dx / d) * push;
        p.y += (dy / d) * push;
      }
    }

    const minBound = WORLD_MARGIN + p.radius;
    const maxBound = WORLD_SIZE - WORLD_MARGIN - p.radius;
    p.x = Math.max(minBound, Math.min(maxBound, p.x));
    p.y = Math.max(minBound, Math.min(maxBound, p.y));

    const speedMag = Math.hypot(p.vx, p.vy);

    this.grimoireOrbitAngle += dt * 2.4;

    const spPass = this.activePowers.spectral_passage;
    if (spPass && speedMag > 25) {
      this.dashingSpectralTrailTimer -= dt;
      if (this.dashingSpectralTrailTimer <= 0) {
        this.dashingSpectralTrailTimer = spPass.ascended ? 0.14 : 0.24;
        const slot = this.groundHazards.find((h) => !h.active);
        if (slot) {
          slot.active = true;
          slot.kind = 'spectral_trail';
          slot.x = p.x;
          slot.y = p.y + 8;
          slot.radius = spPass.ascended ? 36 : 26;
          slot.damage = Math.max(6, Math.round(spPass.damage * (spPass.ascended ? 0.6 : 0.42)));
          slot.life = 1.65 * p.effectDurationMult;
          slot.maxLife = slot.life;
          slot.tickTimer = 0.08;
          slot.tickInterval = 0.36;
          slot.applySlow = spPass.specialTier > 0 || spPass.ascended;
          slot.pullStrength = 0;
          slot.ascended = spPass.ascended;
          slot.color = spPass.ascended ? '#34d399' : '#2dd4bf';
          slot.source = { kind: 'power', id: 'spectral_passage' };
        }
      }
    }

    if (speedMag > 15) {
      p.walkTimer += dt * (speedMag / p.speed);
      if (p.walkTimer >= 0.16) {
        p.walkTimer = 0;
        p.walkFrame = p.walkFrame === 0 ? 1 : 0;
        this.spawnParticle(
          p.x + (Math.random() - 0.5) * 10,
          p.y + 12,
          (Math.random() - 0.5) * 18,
          -10 - Math.random() * 14,
          'rgba(148, 163, 184, 0.45)',
          0.25,
          3
        );
      }
    } else {
      p.walkTimer = 0;
    }
  }

  private findClosestCombatTarget(
    maxRange: number
  ): { x: number; y: number; enemy: Enemy | null; isBoss: boolean; id: number } | null {
    const p = this.player;
    let bestDistSq = maxRange * maxRange;
    let bestEnemy: Enemy | null = null;

    for (const e of this.enemies) {
      if ((e.mindControlledTimer ?? 0) > 0) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestEnemy = e;
      }
    }

    if (this.activeBoss) {
      const b = this.activeBoss;
      const d2 = (b.x - p.x) ** 2 + (b.y - p.y) ** 2;
      if (d2 < bestDistSq) {
        return { x: b.x, y: b.y, enemy: null, isBoss: true, id: -1 };
      }
    }

    if (bestEnemy) {
      return {
        x: bestEnemy.x,
        y: bestEnemy.y,
        enemy: bestEnemy,
        isBoss: false,
        id: bestEnemy.id,
      };
    }
    return null;
  }

  private findClosestEnemy(maxRange: number): Enemy | null {
    const p = this.player;
    let closest: Enemy | null = null;
    let closestDistSq = maxRange * maxRange;
    for (const e of this.enemies) {
      if ((e.mindControlledTimer ?? 0) > 0) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < closestDistSq) {
        closestDistSq = d2;
        closest = e;
      }
    }
    return closest;
  }

  private findHighestHpTarget(
    maxRange: number
  ): { x: number; y: number; enemy: Enemy | null; isBoss: boolean; id: number } | null {
    const p = this.player;
    const maxD2 = maxRange * maxRange;

    if (this.activeBoss) {
      const b = this.activeBoss;
      if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 <= (maxRange + b.radius) ** 2) {
        return { x: b.x, y: b.y, enemy: null, isBoss: true, id: -1 };
      }
    }

    let bestEnemy: Enemy | null = null;
    let bestScore = -1;
    for (const e of this.enemies) {
      if ((e.mindControlledTimer ?? 0) > 0) continue;
      const d2 = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
      if (d2 > maxD2) continue;
      const score = e.hp * (e.isElite ? 1.5 : 1);
      if (score > bestScore) {
        bestScore = score;
        bestEnemy = e;
      }
    }

    if (bestEnemy) {
      return {
        x: bestEnemy.x,
        y: bestEnemy.y,
        enemy: bestEnemy,
        isBoss: false,
        id: bestEnemy.id,
      };
    }
    return null;
  }

  private recordAttackEcho(
    kind: 'weapon' | 'power',
    angle: number,
    damage: number,
    range: number,
    weaponId?: WeaponId,
    powerId?: PowerId
  ) {
    this.recentAttackEchoes.push({
      kind,
      weaponId,
      powerId,
      angle,
      damage: Math.max(8, Math.round(damage)),
      range,
    });
    if (this.recentAttackEchoes.length > 6) {
      this.recentAttackEchoes.shift();
    }
  }

  private getTimeDilationBuffMult(): number {
    const p = this.player;
    for (const h of this.groundHazards) {
      if (!h.active || h.kind !== 'time_dilation') continue;
      if ((p.x - h.x) ** 2 + (p.y - h.y) ** 2 <= h.radius * h.radius) {
        return h.ascended ? 1.35 : 1.18;
      }
    }
    return 1;
  }

  private updateAutoWeapon(dt: number) {
    const p = this.player;
    const closestGlobal = this.findClosestCombatTarget(p.attackRange * this.weaponMods.rangeMult);
    p.targetId = closestGlobal && !closestGlobal.isBoss ? closestGlobal.id : null;

    const inRunDmgMult = p.damage / 18;
    const inRunRateMult = 0.56 / Math.max(0.14, p.fireInterval);

    const curseDmgMult = p.curseWeaponTimer > 0 ? 1 + p.curseWeaponBonus : 1;
    const cursePower = this.activePowers.amaldicoar_arma;
    const curseRateMult =
      p.curseWeaponTimer > 0 && cursePower && (cursePower.level >= 4 || cursePower.ascended)
        ? 1.12
        : 1;
    const mortalRateMult = p.mortalSpeedTimer > 0 ? 2.0 : 1;

    const totalDmgMult =
      p.globalDamageMult * inRunDmgMult * this.weaponMods.damageMult * curseDmgMult;
    const totalRateMult =
      p.attackSpeedMult *
      inRunRateMult *
      this.weaponMods.speedMult *
      this.getTimeDilationBuffMult() *
      curseRateMult *
      mortalRateMult;

    for (const weapon of this.equippedWeaponInstances) {
      const def = WEAPON_CATALOG[weapon.id];
      if (def.attackType === 'orbital' || def.attackType === 'spectral_slash') continue;

      weapon.cooldownTimer -= dt * totalRateMult;
      if (weapon.cooldownTimer > 0) continue;

      const permLv = this.activeSaveData.weaponLevels[weapon.id] ?? 1;
      const baseStats = computeInRunWeaponStats(weapon.id, weapon.level, permLv, weapon.ascended);
      const weaponAff = computeWeaponAffinityBonus(
        weapon.id,
        def.element,
        p.element,
        weapon.level,
        weapon.ascended
      );
      const stats = weaponAff.hasAffinity
        ? {
            ...baseStats,
            damage: Math.round(baseStats.damage * weaponAff.damageMult),
            cooldown: Math.max(0.12, Number((baseStats.cooldown * weaponAff.cooldownMult).toFixed(3))),
            range: Math.round(baseStats.range * weaponAff.rangeMult),
            critChance: Math.min(0.85, baseStats.critChance + weaponAff.critBonus),
          }
        : baseStats;
      const effectiveRange = stats.range * this.weaponMods.rangeMult;
      let target =
        def.attackType === 'sniper_shot'
          ? this.findHighestHpTarget(effectiveRange)
          : this.findClosestCombatTarget(effectiveRange);

      if (def.attackType === 'turret') {
        if (!target && this.enemies.length === 0 && !this.activeBoss) {
          weapon.cooldownTimer = 0.25;
          continue;
        }
        if (!target) {
          target = { x: p.x + p.facing * 90, y: p.y, enemy: null, isBoss: false, id: -2 };
        }
      } else if (!target) {
        weapon.cooldownTimer = 0.12;
        continue;
      }

      weapon.cooldownTimer = stats.cooldown;
      this.fireEquippedWeapon(weapon, stats, target, totalDmgMult);
    }
  }

  private fireEquippedWeapon(
    weapon: InRunWeaponState,
    stats: ReturnType<typeof computeInRunWeaponStats>,
    target: { x: number; y: number; enemy: Enemy | null; isBoss: boolean; id: number },
    totalDmgMult: number
  ) {
    const id = weapon.id;
    const p = this.player;
    const def = WEAPON_CATALOG[id];
    const mods = this.weaponMods;
    const baseAngle = Math.atan2(target.y - p.y, target.x - p.x);

    const coincPower = this.activePowers.coincidencia_forcada;
    const coincAff = coincPower
      ? computePowerAffinityBonus(
          'coincidencia_forcada',
          POWER_CATALOG.coincidencia_forcada.element,
          p.element,
          coincPower.level,
          coincPower.ascended
        )
      : null;
    const coincCritBonus =
      p.coincidenceTimer > 0
        ? 0.18 +
          Math.max(0, (coincPower?.level ?? 1) - 1) * 0.03 +
          (coincPower?.ascended ? 0.1 : 0) +
          (coincAff?.critBonus ?? 0)
        : 0;
    const coincCritSparks =
      p.coincidenceTimer > 0 && coincPower && (coincPower.level >= 5 || coincPower.ascended);

    const cursePower = this.activePowers.amaldicoar_arma;
    const curseConfused =
      p.curseWeaponTimer > 0 && Boolean(cursePower && (cursePower.level >= 3 || cursePower.ascended));
    const curseVulnerable =
      p.curseWeaponTimer > 0 && Boolean(cursePower && (cursePower.level >= 6 || cursePower.ascended));

    const rollHit = () => {
      const isCrit = Math.random() < p.critChance + stats.critChance + coincCritBonus;
      const dmg = Math.round(stats.damage * totalDmgMult * (isCrit ? p.critDamage : 1));
      const procBleed = Boolean(def.appliesBleed || mods.enableBleed);
      if (isCrit && coincCritSparks) {
        this.spawnProjectile(
          'luck_bolt',
          p.x,
          p.y - 4,
          baseAngle + (Math.random() - 0.5) * 0.9,
          490,
          Math.max(12, Math.round((coincPower?.damage ?? 22) * 0.85)),
          1,
          0.95,
          false,
          true,
          65,
          0,
          1,
          7.5,
          false,
          false,
          '#38bdf8',
          false,
          {
            element: 'energia',
            applyShock: true,
            source: { kind: 'power', id: 'coincidencia_forcada' },
          }
        );
      }
      return { dmg, isCrit, procBleed };
    };

    const applySlow = Boolean(def.appliesSlow || mods.enableSlow);
    const extraCount = p.projectileCount + mods.bonusProjectiles;
    const extraRicochet = mods.bonusRicochet;
    const homingStr = Math.max(stats.homing, mods.enableHoming ? 4.5 : 0);
    const elemOpts = {
      element: def.element,
      applyConfused: curseConfused,
      applyVulnerable: curseVulnerable,
      source: { kind: 'weapon' as const, id },
    };

    this.recordAttackEcho('weapon', baseAngle, stats.damage * totalDmgMult, stats.range, id);

    if (def.attackType === 'projectile') {
      const count = stats.projectiles + extraCount;
      const pierce = stats.pierce + p.pierce;
      const spreadStep = 0.16;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spreadStep;
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          'bolt',
          p.x,
          p.y - 4,
          baseAngle + offset,
          def.projectileSpeed,
          dmg,
          pierce,
          1.45 * mods.rangeMult,
          applySlow,
          isCrit,
          125,
          0,
          stats.ricochet + extraRicochet,
          homingStr,
          false,
          procBleed,
          def.accentColor,
          false,
          elemOpts
        );
      }
      soundEngine.playShoot();
    } else if (def.attackType === 'boomerang_cleave') {
      const count = weapon.ascended ? Math.max(4, stats.projectiles) : stats.projectiles + Math.floor(extraCount / 2);
      const pierce = stats.pierce + p.pierce + (weapon.ascended ? 8 : 0);
      const spreadStep = weapon.ascended ? (Math.PI * 2) / count : 0.28;
      for (let i = 0; i < count; i++) {
        const offset = weapon.ascended ? i * spreadStep : (i - (count - 1) / 2) * spreadStep;
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          'void_scythe',
          p.x,
          p.y - 2,
          baseAngle + offset,
          def.projectileSpeed * (weapon.ascended ? 1.15 : 1),
          dmg,
          pierce,
          1.6 * mods.rangeMult,
          applySlow,
          isCrit,
          145,
          0,
          0,
          0,
          weapon.level >= 3 || weapon.ascended,
          procBleed,
          def.accentColor,
          false,
          elemOpts
        );
      }
      soundEngine.playDarkCast();
    } else if (def.attackType === 'cone_burst') {
      const count = stats.projectiles + extraCount;
      const pierce = stats.pierce + p.pierce;
      const spreadStep = 0.13;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spreadStep;
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          'crimson_shard',
          p.x,
          p.y - 3,
          baseAngle + offset,
          def.projectileSpeed,
          dmg,
          pierce,
          0.62 * mods.rangeMult,
          applySlow,
          isCrit,
          225,
          0,
          extraRicochet,
          0,
          false,
          procBleed,
          def.accentColor,
          false,
          elemOpts
        );
      }
      soundEngine.playShoot();
    } else if (def.attackType === 'chain_lightning') {
      const maxJumps = stats.projectiles + extraCount;
      const hitEnemyIds = new Set<number>();
      let hitBoss = false;
      let prevX = p.x;
      let prevY = p.y - 4;
      let curX = target.x;
      let curY = target.y;
      let curEnemy = target.enemy;
      let curIsBoss = target.isBoss;

      for (let jump = 0; jump < maxJumps; jump++) {
        const { dmg, isCrit, procBleed } = rollHit();
        this.chainVisuals.push({
          x1: prevX,
          y1: prevY,
          x2: curX,
          y2: curY,
          life: 0.24,
          maxLife: 0.24,
          color: stats.isEvolved ? '#fbbf24' : '#22d3ee',
        });

        if (curIsBoss && this.activeBoss && !hitBoss) {
          hitBoss = true;
          if (applySlow) this.activeBoss.slowTimer = Math.max(this.activeBoss.slowTimer, 1.0);
          if (weapon.level >= 3 || weapon.ascended) {
            this.activeBoss.shockTimer = Math.max(this.activeBoss.shockTimer, 2.4);
            this.activeBoss.shockTickTimer = 0.65;
            this.activeBoss.shockDamage = Math.max(6, Math.round(dmg * 0.2));
            this.activeBoss.shockSource = { kind: 'weapon', id };
          }
          if (curseConfused) this.activeBoss.confusedTimer = Math.max(this.activeBoss.confusedTimer, 1.2);
          if (curseVulnerable) this.activeBoss.vulnerableTimer = Math.max(this.activeBoss.vulnerableTimer, 2.2);
          this.damageBoss(dmg, isCrit ? '#fde047' : '#67e8f9', isCrit, def.element, {
            source: { kind: 'weapon', id },
          });
        } else if (curEnemy && curEnemy.hp > 0) {
          hitEnemyIds.add(curEnemy.id);
          if (applySlow) curEnemy.slowTimer = Math.max(curEnemy.slowTimer, 1.3);
          if (weapon.level >= 3 || weapon.ascended) {
            curEnemy.shockTimer = Math.max(curEnemy.shockTimer, 2.6);
            curEnemy.shockTickTimer = 0.65;
            curEnemy.shockDamage = Math.max(5, Math.round(dmg * 0.22));
            curEnemy.shockSource = { kind: 'weapon', id };
          }
          if (procBleed) {
            curEnemy.bleedTimer = 2.6;
            curEnemy.bleedTickTimer = 0.6;
            curEnemy.bleedDamage = Math.max(5, Math.round(dmg * 0.2));
            curEnemy.bleedSource = { kind: 'weapon', id };
          }
          if (curseConfused) curEnemy.confusedTimer = Math.max(curEnemy.confusedTimer, 1.5);
          if (curseVulnerable) curEnemy.vulnerableTimer = Math.max(curEnemy.vulnerableTimer, 2.5);
          this.damageEnemy(curEnemy, dmg, 0, 0, isCrit ? '#fde047' : '#67e8f9', isCrit, def.element, {
            source: { kind: 'weapon', id },
          });
        } else {
          break;
        }

        prevX = curX;
        prevY = curY;

        let nextEnemy: Enemy | null = null;
        let bestD2 = (205 * mods.rangeMult) ** 2;
        for (const cand of this.enemies) {
          if (hitEnemyIds.has(cand.id) || cand.hp <= 0) continue;
          const d2 = (cand.x - prevX) ** 2 + (cand.y - prevY) ** 2;
          if (d2 < bestD2) {
            bestD2 = d2;
            nextEnemy = cand;
          }
        }
        if (nextEnemy) {
          curEnemy = nextEnemy;
          curIsBoss = false;
          curX = nextEnemy.x;
          curY = nextEnemy.y;
        } else if (
          this.activeBoss &&
          !hitBoss &&
          (this.activeBoss.x - prevX) ** 2 + (this.activeBoss.y - prevY) ** 2 < bestD2
        ) {
          curEnemy = null;
          curIsBoss = true;
          curX = this.activeBoss.x;
          curY = this.activeBoss.y;
        } else {
          break;
        }
      }
      soundEngine.playDarkCast();
    } else if (def.attackType === 'explosive_mortar') {
      const count = stats.projectiles + Math.floor(extraCount / 2);
      const spreadStep = 0.3;
      const blastRadius = (weapon.ascended ? 115 : stats.isEvolved ? 94 : 76) * mods.rangeMult;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spreadStep;
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          'mortar_orb',
          p.x,
          p.y - 4,
          baseAngle + offset,
          def.projectileSpeed,
          dmg,
          0,
          1.35 * mods.rangeMult,
          applySlow,
          isCrit,
          190,
          blastRadius,
          0,
          homingStr,
          false,
          procBleed,
          def.accentColor,
          false,
          elemOpts
        );
      }
      soundEngine.playBloodBurst();
    } else if (def.attackType === 'ricochet') {
      const isRevolver = id === 'runic_revolver';
      const count = stats.projectiles + Math.floor(extraCount / 2);
      const spreadStep = isRevolver ? 0.14 : 0.24;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spreadStep;
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          isRevolver ? 'runic_bullet' : 'ricochet_disk',
          p.x,
          p.y - 3,
          baseAngle + offset,
          def.projectileSpeed * (isRevolver && weapon.level >= 2 ? 1.15 : 1),
          dmg,
          isRevolver && weapon.level >= 5 ? 1 : 0,
          2.1 * mods.rangeMult,
          applySlow,
          isCrit,
          125,
          0,
          stats.ricochet + extraRicochet,
          homingStr,
          false,
          procBleed,
          def.accentColor,
          false,
          elemOpts
        );
      }
      soundEngine.playShoot();
    } else if (def.attackType === 'homing') {
      const count = stats.projectiles + extraCount;
      const spreadStep = 0.25;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spreadStep;
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          'homing_dart',
          p.x,
          p.y - 4,
          baseAngle + offset,
          def.projectileSpeed,
          dmg,
          stats.pierce + p.pierce,
          1.85 * mods.rangeMult,
          applySlow,
          isCrit,
          110,
          0,
          extraRicochet,
          homingStr,
          false,
          procBleed,
          def.accentColor,
          false,
          elemOpts
        );
      }
      soundEngine.playDarkCast();
    } else if (def.attackType === 'pierce_arrow') {
      const count = stats.projectiles + Math.floor(extraCount / 2);
      const pierce = stats.pierce + p.pierce;
      const spreadStep = 0.11;
      const spawnRift = weapon.ascended || mods.activeSynergies.includes('flecha_fenda');
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spreadStep;
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          'rupture_arrow',
          p.x,
          p.y - 4,
          baseAngle + offset,
          def.projectileSpeed * (weapon.level >= 2 ? 1.18 : 1),
          dmg,
          pierce,
          1.55 * mods.rangeMult,
          applySlow,
          isCrit,
          145,
          0,
          extraRicochet,
          0,
          false,
          procBleed,
          def.accentColor,
          spawnRift,
          elemOpts
        );
      }
      soundEngine.playShoot();
    } else if (def.attackType === 'grimoire_homing') {
      const tomeCount = weapon.ascended ? 3 : weapon.level >= 5 ? 2 : 1;
      const count = stats.projectiles + extraCount;
      const hasCodexSynergy = mods.activeSynergies.includes('codice_paradoxal');
      for (let i = 0; i < count; i++) {
        const tomeIdx = i % tomeCount;
        const tomeAngle = this.grimoireOrbitAngle + (tomeIdx / tomeCount) * Math.PI * 2;
        const ox = p.x + Math.cos(tomeAngle) * 34;
        const oy = p.y - 6 + Math.sin(tomeAngle) * 26;
        const launchAngle = baseAngle + ((i - (count - 1) / 2) * 0.22);
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          'grimoire_page',
          ox,
          oy,
          launchAngle,
          def.projectileSpeed,
          dmg,
          stats.pierce + p.pierce,
          2.0 * mods.rangeMult,
          applySlow || weapon.level >= 4,
          isCrit,
          95,
          0,
          (hasCodexSynergy ? 1 : 0) + extraRicochet,
          Math.max(8, homingStr),
          false,
          procBleed,
          def.accentColor,
          false,
          elemOpts
        );
      }
      soundEngine.playDarkCast();
    } else if (def.attackType === 'turret') {
      const maxTurrets = weapon.ascended ? 3 : weapon.level >= 5 ? 2 : 1;
      if (this.turrets.length >= maxTurrets) {
        this.turrets.sort((a, b) => a.life - b.life);
        this.turrets.shift();
      }
      const deployAngle = baseAngle + (Math.random() - 0.5) * 0.7;
      const pad = WORLD_MARGIN + 24;
      const tx = Math.max(pad, Math.min(WORLD_SIZE - pad, p.x + Math.cos(deployAngle) * 42));
      const ty = Math.max(pad, Math.min(WORLD_SIZE - pad, p.y + Math.sin(deployAngle) * 42));
      const life = weapon.ascended ? 14 : weapon.level >= 2 ? 12 : 9;
      this.turrets.push({
        active: true,
        x: tx,
        y: ty,
        life,
        maxLife: life,
        fireTimer: 0.12,
        shellTimer: 1.5,
        angle: baseAngle,
        damage: Math.round(stats.damage * totalDmgMult),
        range: stats.range * mods.rangeMult,
        burstCount: weapon.ascended ? 4 : weapon.level >= 6 ? 3 : weapon.level >= 3 ? 2 : 1,
        ascended: weapon.ascended,
        lightningSynergy: mods.activeSynergies.includes('torreta_voltaica'),
        color: def.accentColor,
      });
      this.spawnHitSparks(tx, ty, def.accentColor, 8);
      soundEngine.playTurretFire();
    } else if (def.attackType === 'seismic_slam') {
      const slamX = p.x + Math.cos(baseAngle) * 26;
      const slamY = p.y + Math.sin(baseAngle) * 26;
      const waveRadius = stats.range * mods.rangeMult;
      const { dmg, isCrit } = rollHit();
      this.executeSeismicWave(
        slamX,
        slamY,
        waveRadius,
        dmg,
        applySlow,
        isCrit,
        def.accentColor,
        true,
        def.element,
        { kind: 'weapon', id }
      );

      const extraWaves = weapon.ascended ? 3 : weapon.level >= 6 ? 2 : weapon.level >= 3 ? 1 : 0;
      for (let w = 1; w <= extraWaves; w++) {
        this.pendingSeismicWaves.push({
          delay: w * 0.24,
          x: slamX,
          y: slamY,
          radius: waveRadius * (1 + w * 0.16),
          damage: Math.round(dmg * (weapon.ascended ? 0.78 : 0.65)),
          applySlow: true,
          isCrit: false,
          color: weapon.ascended ? '#fb923c' : def.accentColor,
          element: def.element,
          source: { kind: 'weapon', id },
        });
      }
      if (mods.activeSynergies.includes('abismo_tectonico')) {
        for (let t = 0; t < 3; t++) {
          const ang = (t / 3) * Math.PI * 2 + Math.random() * 0.5;
          const sx = slamX + Math.cos(ang) * (waveRadius * 0.55);
          const sy = slamY + Math.sin(ang) * (waveRadius * 0.55);
          this.tentacleStrikes.push({
            active: true,
            x: sx,
            y: sy,
            radius: 42,
            life: 0.42,
            maxLife: 0.42,
            color: '#f8fafc',
          });
        }
      }
    } else if (def.attackType === 'katana_slash') {
      const slashRange = stats.range * mods.rangeMult;
      const halfCone = weapon.level >= 4 || weapon.ascended ? Math.PI * 0.52 : Math.PI * 0.4;
      const hits = stats.attackCount;
      const hasCurseSyn = mods.activeSynergies.includes('corte_amaldicoado');
      const arcCol = hasCurseSyn || weapon.ascended ? '#fde047' : def.accentColor;

      for (let h = 0; h < hits; h++) {
        const swingAngle = baseAngle + (h - (hits - 1) / 2) * 0.22;
        this.slashArcVisuals.push({
          active: true,
          x: p.x,
          y: p.y,
          angle: swingAngle,
          radius: slashRange,
          arcSpan: halfCone * 2,
          life: 0.2,
          maxLife: 0.2,
          color: arcCol,
        });
        const { dmg, isCrit, procBleed } = rollHit();
        const r2 = slashRange * slashRange;
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          if ((e.mindControlledTimer ?? 0) > 0) continue;
          const dx = e.x - p.x;
          const dy = e.y - p.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > r2 + e.radius * e.radius) continue;
          let angDiff = Math.atan2(dy, dx) - swingAngle;
          while (angDiff > Math.PI) angDiff -= Math.PI * 2;
          while (angDiff < -Math.PI) angDiff += Math.PI * 2;
          if (Math.abs(angDiff) <= halfCone + 0.25) {
            if (procBleed) {
              e.bleedTimer = 2.8;
              e.bleedTickTimer = 0.55;
              e.bleedDamage = Math.max(6, Math.round(dmg * 0.24));
              e.bleedSource = { kind: 'weapon', id };
            }
            if (applySlow) e.slowTimer = Math.max(e.slowTimer, 1.2);
            if (curseConfused || hasCurseSyn) e.confusedTimer = Math.max(e.confusedTimer, 1.8);
            if (curseVulnerable) e.vulnerableTimer = Math.max(e.vulnerableTimer, 2.4);
            const dist = Math.max(1, Math.sqrt(d2));
            this.damageEnemy(
              e,
              dmg,
              (dx / dist) * 145,
              (dy / dist) * 145,
              isCrit ? '#fde047' : arcCol,
              isCrit,
              def.element,
              { source: { kind: 'weapon', id } }
            );
          }
        }
        if (this.activeBoss) {
          const b = this.activeBoss;
          if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 <= (slashRange + b.radius) ** 2) {
            if (procBleed) {
              b.bleedTimer = 2.6;
              b.bleedTickTimer = 0.6;
              b.bleedDamage = Math.max(6, Math.round(dmg * 0.2));
              b.bleedSource = { kind: 'weapon', id };
            }
            this.damageBoss(dmg, isCrit ? '#fde047' : arcCol, isCrit, def.element, {
              source: { kind: 'weapon', id },
            });
          }
        }
      }

      const waveCount = hasCurseSyn ? Math.max(1, stats.projectiles) : stats.projectiles;
      for (let w = 0; w < waveCount; w++) {
        const offset = (w - (waveCount - 1) / 2) * 0.22;
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          'katana_wave',
          p.x + Math.cos(baseAngle + offset) * 14,
          p.y + Math.sin(baseAngle + offset) * 14,
          baseAngle + offset,
          def.projectileSpeed,
          Math.round(dmg * 0.88),
          stats.pierce + p.pierce,
          0.9 * mods.rangeMult,
          applySlow,
          isCrit,
          120,
          0,
          extraRicochet,
          0,
          false,
          procBleed,
          arcCol,
          false,
          {
            element: def.element,
            applyConfused: curseConfused || hasCurseSyn,
            applyVulnerable: curseVulnerable,
            source: { kind: 'weapon', id },
          }
        );
      }
      soundEngine.playDarkCast();
    } else if (def.attackType === 'chainsaw_shred') {
      const shredRange = stats.range * mods.rangeMult;
      const halfCone = 0.95;
      const { dmg, isCrit, procBleed } = rollHit();
      const totalHitDmg = Math.round(dmg * (1 + (stats.attackCount - 1) * 0.42));
      const hasArmorSyn = mods.activeSynergies.includes('frenesi_blindado');
      this.slashArcVisuals.push({
        active: true,
        x: p.x + Math.cos(baseAngle) * 14,
        y: p.y + Math.sin(baseAngle) * 14,
        angle: baseAngle,
        radius: shredRange * 0.85,
        arcSpan: 1.75,
        life: 0.14,
        maxLife: 0.14,
        color: '#ef4444',
      });

      let hitAny = false;
      const r2 = shredRange * shredRange;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if ((e.mindControlledTimer ?? 0) > 0) continue;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2 + e.radius * e.radius) continue;
        let angDiff = Math.atan2(dy, dx) - baseAngle;
        while (angDiff > Math.PI) angDiff -= Math.PI * 2;
        while (angDiff < -Math.PI) angDiff += Math.PI * 2;
        if (Math.abs(angDiff) <= halfCone) {
          hitAny = true;
          if (procBleed) {
            e.bleedTimer = 2.8;
            e.bleedTickTimer = 0.5;
            e.bleedDamage = Math.max(6, Math.round(totalHitDmg * 0.3));
            e.bleedSource = { kind: 'weapon', id };
          }
          if (applySlow) e.slowTimer = Math.max(e.slowTimer, 0.9);
          if (curseConfused) e.confusedTimer = Math.max(e.confusedTimer, 1.2);
          if (curseVulnerable) e.vulnerableTimer = Math.max(e.vulnerableTimer, 2.2);
          const willDie = e.hp <= totalHitDmg;
          const dist = Math.max(1, Math.sqrt(d2));
          this.damageEnemy(
            e,
            totalHitDmg,
            (dx / dist) * 65,
            (dy / dist) * 65,
            isCrit ? '#fde047' : '#ef4444',
            isCrit,
            def.element,
            { source: { kind: 'weapon', id } }
          );
          if (willDie && (weapon.level >= 5 || weapon.ascended)) {
            for (let s = 0; s < 3; s++) {
              const sang = (s / 3) * Math.PI * 2 + Math.random() * 0.6;
              this.spawnProjectile(
                'crimson_shard',
                e.x,
                e.y,
                sang,
                380,
                Math.round(totalHitDmg * 0.8),
                1,
                0.55,
                false,
                false,
                140,
                0,
                0,
                0,
                false,
                true,
                '#ef4444',
                false,
                { element: 'sangue', source: { kind: 'weapon', id } }
              );
            }
          }
        }
      }
      if (this.activeBoss) {
        const b = this.activeBoss;
        if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 <= (shredRange + b.radius) ** 2) {
          hitAny = true;
          this.damageBoss(totalHitDmg, isCrit ? '#fde047' : '#ef4444', isCrit, def.element, {
            source: { kind: 'weapon', id },
          });
        }
      }
      if (hitAny && hasArmorSyn) {
        p.maxShield = Math.max(p.maxShield, 28);
        p.shield = Math.min(p.maxShield, p.shield + 4);
        p.shieldTimer = Math.max(p.shieldTimer, 3.0);
      }
      if (this.chainsawSoundTimer <= 0) {
        this.chainsawSoundTimer = 0.24;
        soundEngine.playChainsaw();
      }
    } else if (def.attackType === 'heavy_smash') {
      const slamDist = 34;
      const slamX = p.x + Math.cos(baseAngle) * slamDist;
      const slamY = p.y + Math.sin(baseAngle) * slamDist;
      const slamRadius = (stats.aoeRadius || 105) * mods.rangeMult;
      const { dmg, isCrit } = rollHit();
      this.executeSeismicWave(
        slamX,
        slamY,
        slamRadius,
        dmg,
        true,
        isCrit,
        def.accentColor,
        false,
        def.element,
        { kind: 'weapon', id }
      );
      if (weapon.level >= 3 || weapon.ascended) {
        this.pendingSeismicWaves.push({
          delay: 0.22,
          x: slamX,
          y: slamY,
          radius: slamRadius * 1.18,
          damage: Math.round(dmg * 0.72),
          applySlow: true,
          isCrit: false,
          color: '#fca5a5',
          element: def.element,
          source: { kind: 'weapon', id },
        });
      }
      if (stats.attackCount >= 2) {
        this.pendingSeismicWaves.push({
          delay: 0.34,
          x: slamX + Math.cos(baseAngle) * 26,
          y: slamY + Math.sin(baseAngle) * 26,
          radius: slamRadius * 1.1,
          damage: Math.round(dmg * 0.9),
          applySlow: true,
          isCrit,
          color: def.accentColor,
          element: def.element,
          source: { kind: 'weapon', id },
        });
      }
      this.addShake(0.16, 4.5);
      soundEngine.playHammerSlam();
    } else if (def.attackType === 'compound_arrow') {
      const count = stats.projectiles + extraCount;
      const pierce = stats.pierce + p.pierce;
      const spreadStep = 0.1;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spreadStep;
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          'compound_arrow',
          p.x,
          p.y - 4,
          baseAngle + offset,
          def.projectileSpeed * (weapon.level >= 2 ? 1.18 : 1),
          dmg,
          pierce,
          1.45 * mods.rangeMult,
          applySlow,
          isCrit,
          135,
          0,
          extraRicochet,
          homingStr,
          false,
          procBleed,
          def.accentColor,
          false,
          elemOpts
        );
      }
      soundEngine.playShoot();
    } else if (def.attackType === 'crossbow_bolt') {
      const count = stats.projectiles + Math.floor(extraCount / 2);
      const pierce = stats.pierce + p.pierce;
      const spreadStep = 0.09;
      const splitDestiny =
        weapon.level >= 5 || weapon.ascended || mods.activeSynergies.includes('virote_destino');
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spreadStep;
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          'crossbow_bolt',
          p.x,
          p.y - 4,
          baseAngle + offset,
          def.projectileSpeed,
          dmg,
          pierce,
          1.45 * mods.rangeMult,
          applySlow,
          isCrit,
          175,
          0,
          extraRicochet,
          0,
          false,
          procBleed || true,
          def.accentColor,
          false,
          { ...elemOpts, splitDestinyOnHit: splitDestiny }
        );
      }
      soundEngine.playShoot();
    } else if (def.attackType === 'tactical_revolver') {
      const count = stats.projectiles + extraCount;
      const pierce = stats.pierce + p.pierce;
      const spreadStep = 0.11;
      const hasElectroSyn = mods.activeSynergies.includes('tambor_voltaico');
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spreadStep;
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          'tactical_bullet',
          p.x,
          p.y - 3,
          baseAngle + offset,
          def.projectileSpeed,
          dmg,
          pierce,
          1.15 * mods.rangeMult,
          applySlow,
          isCrit,
          120,
          0,
          stats.ricochet + extraRicochet,
          homingStr,
          false,
          procBleed,
          def.accentColor,
          false,
          { ...elemOpts, chainElectroOnHit: hasElectroSyn }
        );
      }
      soundEngine.playFirearmShot();
    } else if (def.attackType === 'shotgun_blast') {
      const count = stats.projectiles + extraCount;
      const pierce = stats.pierce + p.pierce;
      const spreadSpan = 0.62;
      for (let i = 0; i < count; i++) {
        const offset =
          count === 1 ? 0 : -spreadSpan / 2 + (i / (count - 1)) * spreadSpan + (Math.random() - 0.5) * 0.04;
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          'shotgun_pellet',
          p.x,
          p.y - 2,
          baseAngle + offset,
          def.projectileSpeed * (0.94 + Math.random() * 0.14),
          dmg,
          pierce,
          0.56 * mods.rangeMult,
          applySlow,
          isCrit,
          245,
          0,
          extraRicochet,
          0,
          false,
          procBleed || weapon.level >= 3 || weapon.ascended,
          def.accentColor,
          false,
          elemOpts
        );
      }
      soundEngine.playShotgunBlast();
    } else if (def.attackType === 'sniper_shot') {
      const count = stats.projectiles + Math.floor(extraCount / 2);
      const pierce = stats.pierce + p.pierce;
      const spreadStep = 0.05;
      const hasMiraSyn = mods.activeSynergies.includes('mira_espectral');
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spreadStep;
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          'sniper_round',
          p.x,
          p.y - 4,
          baseAngle + offset,
          def.projectileSpeed,
          dmg,
          pierce,
          1.3 * mods.rangeMult,
          applySlow,
          isCrit,
          190,
          0,
          extraRicochet,
          0,
          false,
          procBleed,
          def.accentColor,
          false,
          {
            element: def.element,
            applyVulnerable:
              curseVulnerable || (isCrit && (weapon.level >= 5 || weapon.ascended || hasMiraSyn)),
            applyConfused: curseConfused || (isCrit && hasMiraSyn),
            source: { kind: 'weapon', id },
          }
        );
      }
      soundEngine.playSniperShot();
    } else if (def.attackType === 'flamethrower') {
      const count = stats.projectiles + Math.floor(extraCount / 2);
      const spreadStep = 0.16;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spreadStep + (Math.random() - 0.5) * 0.06;
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          'flame_jet',
          p.x + Math.cos(baseAngle) * 10,
          p.y - 2 + Math.sin(baseAngle) * 10,
          baseAngle + offset,
          def.projectileSpeed * (weapon.level >= 2 ? 1.18 : 1),
          dmg,
          stats.pierce,
          0.56 * mods.rangeMult,
          applySlow,
          isCrit,
          45,
          0,
          0,
          0,
          false,
          procBleed,
          def.accentColor,
          false,
          { ...elemOpts, applyBurn: true }
        );
      }
      if (
        (weapon.level >= 5 || weapon.ascended || mods.activeSynergies.includes('fornalha_purgatorio')) &&
        Math.random() < 0.3
      ) {
        const slot = this.groundHazards.find((h) => !h.active);
        if (slot) {
          slot.active = true;
          slot.kind = 'flame_pool';
          slot.x = p.x + Math.cos(baseAngle) * 92;
          slot.y = p.y + Math.sin(baseAngle) * 92;
          slot.radius = 44;
          slot.damage = Math.max(8, Math.round(stats.damage * totalDmgMult * 0.7));
          slot.life = 2.4;
          slot.maxLife = 2.4;
          slot.tickTimer = 0.1;
          slot.tickInterval = 0.45;
          slot.applySlow = mods.activeSynergies.includes('fornalha_purgatorio');
          slot.pullStrength = 0;
          slot.element = 'sangue';
          slot.applyBurn = true;
          slot.applyVulnerable = false;
          slot.color = '#f97316';
          slot.source = { kind: 'weapon', id: 'lanca_chamas' };
        }
      }
      if (this.flameSoundTimer <= 0) {
        this.flameSoundTimer = 0.24;
        soundEngine.playFlamethrower();
      }
    } else if (def.attackType === 'rocket_launcher') {
      const count = stats.projectiles + Math.floor(extraCount / 2);
      const spreadStep = 0.22;
      const blastRadius = (stats.aoeRadius || 92) * mods.rangeMult;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spreadStep;
        const { dmg, isCrit, procBleed } = rollHit();
        this.spawnProjectile(
          'bazooka_rocket',
          p.x,
          p.y - 4,
          baseAngle + offset,
          def.projectileSpeed * (weapon.level >= 4 ? 1.15 : 1),
          dmg,
          0,
          1.4 * mods.rangeMult,
          applySlow,
          isCrit,
          240,
          blastRadius,
          0,
          homingStr,
          false,
          procBleed,
          def.accentColor,
          false,
          { ...elemOpts, applyBurn: weapon.level >= 3 || weapon.ascended || Boolean(def.appliesBurn) }
        );
      }
      soundEngine.playRocketLaunch();
    }
  }

  private executeSeismicWave(
    x: number,
    y: number,
    radius: number,
    damage: number,
    applySlow: boolean,
    isCrit: boolean,
    color: string,
    spawnSynergyFissure = false,
    element?: ElementId,
    source?: DamageSourceInfo
  ) {
    this.shockwaves.push({
      active: true,
      x,
      y,
      radius: 16,
      maxRadius: radius,
      life: 0.34,
      maxLife: 0.34,
      color,
    });
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const spd = 110 + Math.random() * 140;
      this.spawnParticle(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        i % 2 === 0 ? color : '#fed7aa',
        0.32,
        4
      );
    }

    const r2 = radius * radius;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if ((e.mindControlledTimer ?? 0) > 0) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= r2 + e.radius * e.radius) {
        if (applySlow) e.slowTimer = Math.max(e.slowTimer, 1.8);
        const dist = Math.max(1, Math.sqrt(d2));
        this.damageEnemy(
          e,
          damage,
          (dx / dist) * 260,
          (dy / dist) * 260,
          isCrit ? '#fde047' : color,
          isCrit,
          element,
          { source }
        );
      }
    }

    if (this.activeBoss) {
      const b = this.activeBoss;
      if ((b.x - x) ** 2 + (b.y - y) ** 2 <= (radius + b.radius) ** 2) {
        if (applySlow) b.slowTimer = Math.max(b.slowTimer, 1.1);
        this.damageBoss(damage, isCrit ? '#fde047' : color, isCrit, element, { source });
      }
    }

    if (spawnSynergyFissure) {
      this.addShake(0.18, 4.5);
      soundEngine.playHammerSlam();
    }
  }

  private updatePendingSeismicWaves(dt: number) {
    for (let i = this.pendingSeismicWaves.length - 1; i >= 0; i--) {
      const w = this.pendingSeismicWaves[i];
      w.delay -= dt;
      if (w.delay <= 0) {
        this.pendingSeismicWaves.splice(i, 1);
        this.executeSeismicWave(w.x, w.y, w.radius, w.damage, w.applySlow, w.isCrit, w.color, false, w.element, w.source);
      }
    }
  }

  private updateFloatingSwords(dt: number) {
    const bladeWeapon = this.equippedWeaponInstances.find((w) => w.id === 'spectral_blade');
    if (!bladeWeapon) {
      this.floatingSwords = [];
      return;
    }

    const p = this.player;
    const bladeDef = WEAPON_CATALOG.spectral_blade;
    const permLv = this.activeSaveData.weaponLevels.spectral_blade ?? 1;
    const baseStats = computeInRunWeaponStats('spectral_blade', bladeWeapon.level, permLv, bladeWeapon.ascended);
    const bladeAff = computeWeaponAffinityBonus(
      'spectral_blade',
      bladeDef.element,
      p.element,
      bladeWeapon.level,
      bladeWeapon.ascended
    );
    const stats = bladeAff.hasAffinity
      ? {
          ...baseStats,
          damage: Math.round(baseStats.damage * bladeAff.damageMult),
          cooldown: Math.max(0.14, Number((baseStats.cooldown * bladeAff.cooldownMult).toFixed(3))),
          range: Math.round(baseStats.range * bladeAff.rangeMult),
          critChance: Math.min(0.85, baseStats.critChance + bladeAff.critBonus),
        }
      : baseStats;
    const hasSynergy = this.weaponMods.activeSynergies.includes('danca_espectral');
    const desiredCount =
      (bladeWeapon.ascended ? 3 : bladeWeapon.level >= 5 ? 2 : 1) + (hasSynergy ? 1 : 0);

    while (this.floatingSwords.length < desiredCount) {
      const ang = (this.floatingSwords.length / Math.max(1, desiredCount)) * Math.PI * 2;
      this.floatingSwords.push({
        id: this.nextSwordId++,
        x: p.x + Math.cos(ang) * 44,
        y: p.y + Math.sin(ang) * 44,
        vx: 0,
        vy: 0,
        angle: ang,
        attackCooldown: 0.1,
        slashTimer: 0,
        slashAngle: ang,
        color: bladeWeapon.ascended ? '#7dd3fc' : WEAPON_CATALOG.spectral_blade.accentColor,
      });
    }
    if (this.floatingSwords.length > desiredCount) {
      this.floatingSwords.length = desiredCount;
    }

    const inRunDmgMult = p.damage / 18;
    const inRunRateMult = 0.56 / Math.max(0.14, p.fireInterval);
    const totalDmgMult = p.globalDamageMult * inRunDmgMult * this.weaponMods.damageMult;
    const totalRateMult =
      p.attackSpeedMult *
      inRunRateMult *
      this.weaponMods.speedMult *
      this.getTimeDilationBuffMult() *
      (p.mortalSpeedTimer > 0 ? 2.0 : 1);
    const swordSpeed = (bladeWeapon.level >= 2 ? 320 : 260) * (bladeWeapon.ascended ? 1.2 : 1);
    const searchRange = stats.range * this.weaponMods.rangeMult * 1.35;

    for (let idx = 0; idx < this.floatingSwords.length; idx++) {
      const sw = this.floatingSwords[idx];
      sw.attackCooldown = Math.max(0, sw.attackCooldown - dt * totalRateMult);
      sw.slashTimer = Math.max(0, sw.slashTimer - dt);

      // Find nearest target near player or sword
      let targetX = p.x + Math.cos(this.worldTime * 2.2 + idx * 2.1) * 48;
      let targetY = p.y + Math.sin(this.worldTime * 2.2 + idx * 2.1) * 48;
      let hasCombatTarget = false;
      let bestScore = searchRange * searchRange;

      for (const e of this.enemies) {
        if ((e.mindControlledTimer ?? 0) > 0) continue;
        const dp2 = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
        if (dp2 > bestScore) continue;
        const ds2 = (e.x - sw.x) ** 2 + (e.y - sw.y) ** 2 + idx * 1400;
        if (ds2 < bestScore * 1.4) {
          bestScore = ds2;
          targetX = e.x;
          targetY = e.y;
          hasCombatTarget = true;
        }
      }
      if (this.activeBoss) {
        const b = this.activeBoss;
        const dp2 = (b.x - p.x) ** 2 + (b.y - p.y) ** 2;
        if (dp2 <= searchRange * searchRange) {
          targetX = b.x;
          targetY = b.y;
          hasCombatTarget = true;
        }
      }

      const dx = targetX - sw.x;
      const dy = targetY - sw.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const spd = hasCombatTarget ? swordSpeed : Math.min(swordSpeed, dist * 5);
        sw.vx = (dx / dist) * spd;
        sw.vy = (dy / dist) * spd;
        sw.x += sw.vx * dt;
        sw.y += sw.vy * dt;
        sw.angle = Math.atan2(dy, dx);
      }

      if (hasCombatTarget && dist <= 56 && sw.attackCooldown <= 0) {
        const comboHits = bladeWeapon.ascended ? 3 : bladeWeapon.level >= 3 ? 2 : 1;
        sw.attackCooldown = stats.cooldown;
        sw.slashTimer = 0.22;
        sw.slashAngle = sw.angle;

        const isCrit = Math.random() < p.critChance + stats.critChance;
        const baseDmg = Math.round(stats.damage * totalDmgMult * (isCrit ? p.critDamage : 1));
        const dmg = comboHits > 1 ? Math.round(baseDmg * (1 + (comboHits - 1) * 0.45)) : baseDmg;
        const slashRadius = bladeWeapon.level >= 4 ? 72 : 56;

        this.slashArcVisuals.push({
          active: true,
          x: sw.x,
          y: sw.y,
          angle: sw.angle,
          radius: slashRadius,
          arcSpan: Math.PI * 0.85,
          life: 0.2,
          maxLife: 0.2,
          color: sw.color,
        });
        this.recordAttackEcho('weapon', sw.angle, dmg, slashRadius, 'spectral_blade');

        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if ((e.mindControlledTimer ?? 0) > 0) continue;
          if ((e.x - sw.x) ** 2 + (e.y - sw.y) ** 2 <= (slashRadius + e.radius) ** 2) {
            if (bladeWeapon.level >= 3 || this.weaponMods.enableBleed) {
              e.bleedTimer = 2.6;
              e.bleedTickTimer = 0.6;
              e.bleedDamage = Math.max(5, Math.round(dmg * 0.22));
              e.bleedSource = { kind: 'weapon', id: 'spectral_blade' };
            }
            this.damageEnemy(e, dmg, Math.cos(sw.angle) * 110, Math.sin(sw.angle) * 110, isCrit ? '#fde047' : sw.color, isCrit, bladeDef.element, {
              source: { kind: 'weapon', id: 'spectral_blade' },
            });
          }
        }
        if (this.activeBoss) {
          const b = this.activeBoss;
          if ((b.x - sw.x) ** 2 + (b.y - sw.y) ** 2 <= (slashRadius + b.radius) ** 2) {
            this.damageBoss(dmg, isCrit ? '#fde047' : sw.color, isCrit, bladeDef.element, {
              source: { kind: 'weapon', id: 'spectral_blade' },
            });
          }
        }
        if ((bladeWeapon.level >= 6 || bladeWeapon.ascended) && isCrit) {
          this.spawnProjectile(
            'shadow_blade',
            sw.x,
            sw.y,
            sw.angle,
            380,
            Math.round(dmg * 0.65),
            3,
            0.85,
            false,
            true,
            90,
            0,
            0,
            0,
            false,
            true,
            sw.color,
            false,
            { element: bladeDef.element, source: { kind: 'weapon', id: 'spectral_blade' } }
          );
        }
        soundEngine.playDarkCast();
      }
    }
  }

  private updateTurrets(dt: number) {
    const p = this.player;
    const rateMult =
      p.attackSpeedMult *
      this.weaponMods.speedMult *
      this.getTimeDilationBuffMult() *
      (p.mortalSpeedTimer > 0 ? 2.0 : 1);
    for (let i = this.turrets.length - 1; i >= 0; i--) {
      const t = this.turrets[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.turrets.splice(i, 1);
        continue;
      }

      // Find nearest enemy to turret
      let bestDist2 = t.range * t.range;
      let targetX = 0;
      let targetY = 0;
      let found = false;
      for (const e of this.enemies) {
        if ((e.mindControlledTimer ?? 0) > 0) continue;
        const d2 = (e.x - t.x) ** 2 + (e.y - t.y) ** 2;
        if (d2 < bestDist2) {
          bestDist2 = d2;
          targetX = e.x;
          targetY = e.y;
          found = true;
        }
      }
      if (this.activeBoss) {
        const b = this.activeBoss;
        const d2 = (b.x - t.x) ** 2 + (b.y - t.y) ** 2;
        if (d2 < bestDist2) {
          targetX = b.x;
          targetY = b.y;
          found = true;
        }
      }

      if (found) {
        t.angle = Math.atan2(targetY - t.y, targetX - t.x);
        t.fireTimer -= dt * rateMult;
        if (t.fireTimer <= 0) {
          t.fireTimer = t.ascended ? 0.36 : 0.54;
          const spread = 0.14;
          for (let b = 0; b < t.burstCount; b++) {
            const offset = (b - (t.burstCount - 1) / 2) * spread;
            this.spawnProjectile(
              'turret_shot',
              t.x + Math.cos(t.angle) * 14,
              t.y + Math.sin(t.angle) * 14,
              t.angle + offset,
              460,
              t.damage,
              t.burstCount >= 2 ? 1 : 0,
              1.1,
              t.lightningSynergy,
              Math.random() < p.critChance,
              85,
              0,
              0,
              0,
              false,
              false,
              '#34d399',
              false,
              {
                element: WEAPON_CATALOG.auto_turret.element,
                source: { kind: 'weapon', id: 'auto_turret' },
              }
            );
          }
          soundEngine.playTurretFire();
        }

        if (t.ascended) {
          t.shellTimer -= dt * rateMult;
          if (t.shellTimer <= 0) {
            t.shellTimer = 1.75;
            this.spawnProjectile(
              'turret_shell',
              t.x,
              t.y,
              t.angle,
              320,
              Math.round(t.damage * 2.1),
              0,
              1.25,
              true,
              false,
              180,
              82,
              0,
              0,
              false,
              false,
              '#fbbf24',
              false,
              {
                element: WEAPON_CATALOG.auto_turret.element,
                source: { kind: 'weapon', id: 'auto_turret' },
              }
            );
            soundEngine.playBloodBurst();
          }
        }
      }
    }
  }

  private updateWeaponOrbitals(dt: number) {
    const orbitalWeapons = this.equippedWeaponInstances.filter(
      (w) => WEAPON_CATALOG[w.id].attackType === 'orbital'
    );
    if (orbitalWeapons.length === 0) return;

    const p = this.player;
    const inRunDmgMult = p.damage / 18;
    const inRunRateMult = 0.56 / Math.max(0.14, p.fireInterval);
    const totalDmgMult = p.globalDamageMult * inRunDmgMult * this.weaponMods.damageMult;
    const totalRateMult =
      p.attackSpeedMult *
      inRunRateMult *
      this.weaponMods.speedMult *
      this.getTimeDilationBuffMult() *
      (p.mortalSpeedTimer > 0 ? 2.0 : 1);

    this.orbitalWeaponAngle += dt * 3.2 * Math.min(1.85, totalRateMult);

    for (const [eid, cd] of this.orbitalWeaponHitCooldowns.entries()) {
      if (cd - dt <= 0) this.orbitalWeaponHitCooldowns.delete(eid);
      else this.orbitalWeaponHitCooldowns.set(eid, cd - dt);
    }
    if (this.bossOrbitalWeaponHitCooldown > 0) {
      this.bossOrbitalWeaponHitCooldown = Math.max(0, this.bossOrbitalWeaponHitCooldown - dt);
    }
    for (const [eid, cd] of this.crystalOrbitalHitCooldowns.entries()) {
      if (cd - dt <= 0) this.crystalOrbitalHitCooldowns.delete(eid);
      else this.crystalOrbitalHitCooldowns.set(eid, cd - dt);
    }
    if (this.bossCrystalHitCooldown > 0) {
      this.bossCrystalHitCooldown = Math.max(0, this.bossCrystalHitCooldown - dt);
    }

    for (const orbitalWeapon of orbitalWeapons) {
      const def = WEAPON_CATALOG[orbitalWeapon.id];
      const permLv = this.activeSaveData.weaponLevels[orbitalWeapon.id] ?? 1;
      const baseStats = computeInRunWeaponStats(
        orbitalWeapon.id,
        orbitalWeapon.level,
        permLv,
        orbitalWeapon.ascended
      );
      const orbAff = computeWeaponAffinityBonus(
        orbitalWeapon.id,
        def.element,
        p.element,
        orbitalWeapon.level,
        orbitalWeapon.ascended
      );
      const stats = orbAff.hasAffinity
        ? {
            ...baseStats,
            damage: Math.round(baseStats.damage * orbAff.damageMult),
            cooldown: Math.max(0.14, Number((baseStats.cooldown * orbAff.cooldownMult).toFixed(3))),
            range: Math.round(baseStats.range * orbAff.rangeMult),
            critChance: Math.min(0.85, baseStats.critChance + orbAff.critBonus),
          }
        : baseStats;
      const isCrystal = orbitalWeapon.id === 'orbital_crystals';
      const cdMap = isCrystal ? this.crystalOrbitalHitCooldowns : this.orbitalWeaponHitCooldowns;
      const orbitRadius = stats.range * this.weaponMods.rangeMult;
      const bladeCount =
        stats.projectiles +
        this.weaponMods.bonusProjectiles +
        Math.floor(p.projectileCount / 2);
      const hitCooldown = Math.max(0.14, stats.cooldown / totalRateMult);
      const hasSingularitySyn =
        isCrystal && this.weaponMods.activeSynergies.includes('singularidade_cristalina');

      // Ascended Tempestade Prismática periodically fires piercing crystal shards!
      if (isCrystal && orbitalWeapon.ascended) {
        this.crystalShardTimer -= dt * totalRateMult;
        if (this.crystalShardTimer <= 0) {
          this.crystalShardTimer = 0.5;
          const target = this.findClosestCombatTarget(360);
          if (target) {
            const ang = Math.atan2(target.y - p.y, target.x - p.x);
            for (let s = 0; s < 2; s++) {
              const offset = (s - 0.5) * 0.22;
              this.spawnProjectile(
                'crystal_shard',
                p.x + Math.cos(ang + offset) * 26,
                p.y + Math.sin(ang + offset) * 26,
                ang + offset,
                470,
                Math.round(stats.damage * totalDmgMult * 0.9),
                3,
                1.0,
                true,
                Math.random() < p.critChance + stats.critChance,
                95,
                0,
                0,
                0,
                false,
                false,
                '#22d3ee',
                false,
                { element: def.element, source: { kind: 'weapon', id: orbitalWeapon.id } }
              );
            }
          }
        }
      }

      for (let i = 0; i < bladeCount; i++) {
        const ang =
          this.orbitalWeaponAngle * (isCrystal ? -1.1 : 1) +
          (i / Math.max(1, bladeCount)) * Math.PI * 2;
        const bx = p.x + Math.cos(ang) * orbitRadius;
        const by = p.y + Math.sin(ang) * orbitRadius;

        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if ((e.mindControlledTimer ?? 0) > 0 || cdMap.has(e.id)) continue;
          const dx = e.x - bx;
          const dy = e.y - by;
          const hitDist = e.radius + 15;
          if (dx * dx + dy * dy <= hitDist * hitDist) {
            cdMap.set(e.id, hitCooldown);
            const isCrit = Math.random() < p.critChance + stats.critChance;
            const dmg = Math.round(stats.damage * totalDmgMult * (isCrit ? p.critDamage : 1));
            if (def.appliesBleed || this.weaponMods.enableBleed) {
              e.bleedTimer = 2.6;
              e.bleedTickTimer = 0.65;
              e.bleedDamage = Math.max(5, Math.round(dmg * 0.22));
              e.bleedSource = { kind: 'weapon', id: orbitalWeapon.id };
            }
            if (def.appliesSlow || this.weaponMods.enableSlow) {
              e.slowTimer = Math.max(e.slowTimer, 1.3);
            }
            if (hasSingularitySyn) {
              // Pull nearby enemies gently toward the crystal impact point
              for (const other of this.enemies) {
                const px = bx - other.x;
                const py = by - other.y;
                const pd2 = px * px + py * py;
                if (pd2 > 25 && pd2 <= 95 * 95) {
                  const pd = Math.sqrt(pd2);
                  other.x += (px / pd) * 14;
                  other.y += (py / pd) * 14;
                }
              }
            }
            const dist = Math.max(1, Math.hypot(dx, dy));
            this.damageEnemy(
              e,
              dmg,
              hasSingularitySyn ? 0 : (dx / dist) * 125,
              hasSingularitySyn ? 0 : (dy / dist) * 125,
              isCrit ? '#fde047' : def.accentColor,
              isCrit,
              def.element,
              { source: { kind: 'weapon', id: orbitalWeapon.id } }
            );
          }
        }

        const bossCd = isCrystal ? this.bossCrystalHitCooldown : this.bossOrbitalWeaponHitCooldown;
        if (this.activeBoss && bossCd <= 0) {
          const b = this.activeBoss;
          const dx = b.x - bx;
          const dy = b.y - by;
          if (dx * dx + dy * dy <= (b.radius + 15) ** 2) {
            if (isCrystal) this.bossCrystalHitCooldown = hitCooldown;
            else this.bossOrbitalWeaponHitCooldown = hitCooldown;
            const isCrit = Math.random() < p.critChance + stats.critChance;
            const dmg = Math.round(stats.damage * totalDmgMult * (isCrit ? p.critDamage : 1));
            this.damageBoss(dmg, isCrit ? '#fde047' : def.accentColor, isCrit, def.element, {
              source: { kind: 'weapon', id: orbitalWeapon.id },
            });
          }
        }
      }
    }
  }

  private updateOrbitBlades(dt: number) {
    const p = this.player;
    if (p.orbitCount <= 0) return;

    p.orbitAngle += dt * 3.4;
    const orbitRadius = 64;

    for (let i = 0; i < p.orbitCount; i++) {
      const ang = p.orbitAngle + (i / p.orbitCount) * Math.PI * 2;
      const bx = p.x + Math.cos(ang) * orbitRadius;
      const by = p.y + Math.sin(ang) * orbitRadius;

      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if ((e.mindControlledTimer ?? 0) > 0 || e.orbitHitCooldown > 0) continue;
        const dx = e.x - bx;
        const dy = e.y - by;
        const hitDist = e.radius + 12;
        if (dx * dx + dy * dy <= hitDist * hitDist) {
          e.orbitHitCooldown = 0.35;
          const dist = Math.max(1, Math.hypot(dx, dy));
          this.damageEnemy(e, p.orbitDamage, (dx / dist) * 110, (dy / dist) * 110, '#2dd4bf', false, p.element, {
            source: { kind: 'skill', id: 'laminas_orbitais' },
          });
        }
      }

      if (this.activeBoss && this.activeBoss.orbitHitCooldown <= 0) {
        const b = this.activeBoss;
        if ((b.x - bx) ** 2 + (b.y - by) ** 2 <= (b.radius + 12) ** 2) {
          b.orbitHitCooldown = 0.35;
          this.damageBoss(p.orbitDamage, '#2dd4bf', false, p.element, {
            source: { kind: 'skill', id: 'laminas_orbitais' },
          });
        }
      }
    }
  }

  // ============================================================================
  // 28 SUPERNATURAL & PARANORMAL POWERS SYSTEM
  // ============================================================================
  private updatePowers(dt: number) {
    const cdrMult = Math.max(0.45, 1 - this.player.cooldownReduction);
    const cinActive = this.player.cinerariaTimer > 0;
    const cinPow = this.activePowers.cineraria;
    const cinSynergy = this.weaponMods.activeSynergies.includes('ressonancia_medo') ? 0.2 : 0;
    const cinDmgMult = cinActive ? 1 + this.player.cinerariaAmp + cinSynergy : 1;
    const cinRangeMult =
      cinActive && cinPow && (cinPow.level >= 5 || cinPow.ascended) ? 1.2 : 1;

    for (const id of Object.keys(this.activePowers) as PowerId[]) {
      const basePower = this.activePowers[id];
      if (!basePower) continue;

      basePower.cooldownTimer -= dt;
      if (basePower.cooldownTimer > 0) continue;

      const power: PowerInstanceState =
        cinActive && id !== 'cineraria'
          ? {
              ...basePower,
              damage: Math.round(basePower.damage * cinDmgMult),
              range: Math.round(basePower.range * cinRangeMult),
            }
          : basePower;

      let castSuccess = false;
      switch (id) {
        case 'shadow_blade':
          castSuccess = this.castShadowBlade(power);
          break;
        case 'blood_explosion':
          castSuccess = this.castBloodExplosion(power);
          break;
        case 'dark_chains':
          castSuccess = this.castDarkChains(power);
          break;
        case 'abyss_spikes':
          castSuccess = this.castAbyssSpikes(power);
          break;
        case 'soul_swarm':
          castSuccess = this.castSoulSwarm(power);
          break;
        case 'death_aura':
          castSuccess = this.castDeathAura(power);
          break;
        case 'life_drain':
          castSuccess = this.castLifeDrain(power);
          break;
        case 'phantom_step':
          castSuccess = this.castPhantomStep(power);
          break;
        case 'ruin_mark':
          castSuccess = this.castRuinMark(power);
          break;
        case 'gravity_field':
          castSuccess = this.castGravityField(power);
          break;
        case 'dimensional_rift':
          castSuccess = this.castDimensionalRift(power);
          break;
        case 'temporal_echo':
          castSuccess = this.castTemporalEcho(power);
          break;
        case 'proliferation':
          castSuccess = this.castProliferation(power);
          break;
        case 'abyssal_reflection':
          castSuccess = this.castAbyssalReflection(power);
          break;
        case 'overload':
          castSuccess = this.castOverload(power);
          break;
        case 'vital_rupture':
          castSuccess = this.castVitalRupture(power);
          break;
        case 'echo_swarm':
          castSuccess = this.castEchoSwarm(power);
          break;
        case 'time_dilation':
          castSuccess = this.castTimeDilation(power);
          break;
        case 'spectral_passage':
          castSuccess = this.castSpectralPassage(power);
          break;
        case 'amaldicoar_arma':
          castSuccess = this.castAmaldicoarArma(power);
          break;
        case 'tecer_ilusao':
          castSuccess = this.castTecerIlusao(power);
          break;
        case 'coincidencia_forcada':
          castSuccess = this.castCoincidenciaForcada(power);
          break;
        case 'eletrocussao':
          castSuccess = this.castEletrocussao(power);
          break;
        case 'desacelerar_impacto':
          castSuccess = this.castDesacelerarImpacto(power);
          break;
        case 'cicatrizacao':
          castSuccess = this.castCicatrizacao(power);
          break;
        case 'armadura_de_sangue':
          castSuccess = this.castArmaduraDeSangue(power);
          break;
        case 'purgatorio':
          castSuccess = this.castPurgatorio(power);
          break;
        case 'cineraria':
          castSuccess = this.castCineraria(power);
          break;
      }

      if (castSuccess) {
        if (id !== 'temporal_echo') {
          this.recordAttackEcho('power', 0, power.damage, power.range, undefined, id);
        }
        this.onPowerActivated(basePower);
      }

      basePower.cooldownTimer = castSuccess ? basePower.maxCooldown * cdrMult : 0.2;
    }
  }

  private onPowerActivated(basePower: PowerInstanceState) {
    if (POWER_CATALOG[basePower.id].element !== 'medo') return;
    const nextCount = (basePower.activationCount ?? 0) + 1;
    basePower.activationCount = nextCount;
    basePower.progressiveDamageBonus = nextCount * 10;
    recalculateActivePowerStats(
      { [basePower.id]: basePower },
      this.activeSaveData.powerBaseLevels,
      this.player.cooldownReduction,
      this.player.effectDurationMult,
      this.player.element
    );
    if (nextCount === 1 || nextCount % 5 === 0) {
      const name = POWER_CATALOG[basePower.id].name;
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 34,
        `${name}: +${basePower.progressiveDamageBonus} Dano`,
        '#f8fafc'
      );
    }
  }

  private castShadowBlade(power: PowerInstanceState): boolean {
    const target = this.findClosestCombatTarget(power.range);
    if (!target) return false;

    const p = this.player;
    const baseAngle = Math.atan2(target.y - p.y, target.x - p.x);
    const spreadStep = 0.2;
    const pierce = 1 + (power.specialTier % 2 === 1 || power.specialTier >= 3 ? 1 : 0);
    const applySlow = power.specialTier >= 2;

    for (let i = 0; i < power.count; i++) {
      const offset = (i - (power.count - 1) / 2) * spreadStep;
      this.spawnProjectile(
        'shadow_blade',
        p.x,
        p.y - 2,
        baseAngle + offset,
        390,
        power.damage,
        pierce,
        power.duration,
        applySlow,
        false,
        125,
        0,
        0,
        0,
        false,
        false,
        '#a855f7',
        false,
        {
          element: POWER_CATALOG.shadow_blade.element,
          source: { kind: 'power', id: 'shadow_blade' },
        }
      );
    }

    soundEngine.playDarkCast();
    return true;
  }

  private castBloodExplosion(power: PowerInstanceState): boolean {
    const p = this.player;
    const r2 = power.range * power.range;

    let anyInRange = false;
    for (const e of this.enemies) {
      if ((e.mindControlledTimer ?? 0) > 0) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      if (dx * dx + dy * dy <= (power.range + e.radius) * (power.range + e.radius)) {
        anyInRange = true;
        break;
      }
    }
    if (!anyInRange && this.activeBoss) {
      const b = this.activeBoss;
      if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 <= (power.range + b.radius) ** 2) {
        anyInRange = true;
      }
    }
    if (!anyInRange) return false;

    this.shockwaves.push({
      active: true,
      x: p.x,
      y: p.y,
      radius: 14,
      maxRadius: power.range,
      life: 0.34,
      maxLife: 0.34,
      color: '#ef4444',
    });

    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      const spd = 140 + Math.random() * 140;
      this.spawnParticle(
        p.x,
        p.y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        i % 2 === 0 ? '#ef4444' : '#991b1b',
        0.34,
        4
      );
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if ((e.mindControlledTimer ?? 0) > 0) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= r2 + e.radius * e.radius) {
        const dist = Math.max(1, Math.sqrt(d2));
        if (power.specialTier > 0) {
          e.bleedTimer = 3.0;
          e.bleedTickTimer = 0.6;
          e.bleedDamage = Math.max(6, Math.round(power.damage * 0.22));
          e.bleedSource = { kind: 'power', id: 'blood_explosion' };
        }
        this.damageEnemy(
          e,
          power.damage,
          (dx / dist) * 210,
          (dy / dist) * 210,
          '#fb7185',
          false,
          POWER_CATALOG.blood_explosion.element,
          { source: { kind: 'power', id: 'blood_explosion' } }
        );
      }
    }

    if (this.activeBoss) {
      const b = this.activeBoss;
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      if (dx * dx + dy * dy <= (power.range + b.radius) ** 2) {
        if (power.specialTier > 0) {
          b.bleedTimer = 3.0;
          b.bleedTickTimer = 0.6;
          b.bleedDamage = Math.max(6, Math.round(power.damage * 0.22));
          b.bleedSource = { kind: 'power', id: 'blood_explosion' };
        }
        this.damageBoss(power.damage, '#fb7185', false, POWER_CATALOG.blood_explosion.element, {
          source: { kind: 'power', id: 'blood_explosion' },
        });
      }
    }

    this.addShake(0.14, 3.5);
    soundEngine.playBloodBurst();
    return true;
  }

  private castDarkChains(power: PowerInstanceState): boolean {
    const p = this.player;
    const r2 = power.range * power.range;

    const candidates = this.enemies
      .filter((e) => {
        if ((e.mindControlledTimer ?? 0) > 0) return false;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        return dx * dx + dy * dy <= r2;
      })
      .sort((a, b) => {
        if (a.rootedTimer <= 0 && b.rootedTimer > 0) return -1;
        if (b.rootedTimer <= 0 && a.rootedTimer > 0) return 1;
        const da = (a.x - p.x) ** 2 + (a.y - p.y) ** 2;
        const db = (b.x - p.x) ** 2 + (b.y - p.y) ** 2;
        return da - db;
      })
      .slice(0, power.count);

    const bossInRange =
      this.activeBoss &&
      (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <=
        (power.range + this.activeBoss.radius) ** 2;

    if (candidates.length === 0 && !bossInRange) return false;

    for (const e of candidates) {
      e.rootedTimer = Math.max(e.rootedTimer, power.duration);
      this.chainVisuals.push({
        x1: p.x,
        y1: p.y,
        x2: e.x,
        y2: e.y,
        life: 0.42,
        maxLife: 0.42,
        color: '#94a3b8',
      });
      this.damageEnemy(e, power.damage, 0, 0, '#cbd5e1', false, POWER_CATALOG.dark_chains.element, {
        source: { kind: 'power', id: 'dark_chains' },
      });
    }

    if (bossInRange && this.activeBoss && candidates.length < power.count) {
      const b = this.activeBoss;
      b.slowTimer = Math.max(b.slowTimer, power.duration);
      this.chainVisuals.push({
        x1: p.x,
        y1: p.y,
        x2: b.x,
        y2: b.y,
        life: 0.42,
        maxLife: 0.42,
        color: '#94a3b8',
      });
      this.damageBoss(power.damage, '#cbd5e1', false, POWER_CATALOG.dark_chains.element, {
        source: { kind: 'power', id: 'dark_chains' },
      });
    }

    soundEngine.playDarkCast();
    return true;
  }

  private castAbyssSpikes(power: PowerInstanceState): boolean {
    const p = this.player;
    const r2 = power.range * power.range;
    const nearby: Array<{ x: number; y: number }> = this.enemies
      .filter((e) => (e.mindControlledTimer ?? 0) <= 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= r2)
      .map((e) => ({ x: e.x, y: e.y }));

    if (
      this.activeBoss &&
      (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <=
        (power.range + this.activeBoss.radius) ** 2
    ) {
      nearby.push({ x: this.activeBoss.x, y: this.activeBoss.y });
    }
    if (nearby.length === 0) return false;

    const medoProg = computeProgressiveMedoBonus(power.activationCount ?? 0);
    const spikeRadius = Math.round((power.specialTier > 0 ? 44 : 34) * medoProg.rangeMult);
    const tickInterval = Math.max(
      0.36,
      Number((0.55 - Math.min(0.16, (power.activationCount ?? 0) * 0.012)).toFixed(2))
    );

    for (let i = 0; i < power.count; i++) {
      const target = nearby[i % nearby.length];
      const jitterX = i >= nearby.length ? (Math.random() - 0.5) * 60 : 0;
      const jitterY = i >= nearby.length ? (Math.random() - 0.5) * 60 : 0;
      const slot = this.groundHazards.find((h) => !h.active);
      if (!slot) break;

      slot.active = true;
      slot.kind = 'abyss_spikes';
      slot.x = target.x + jitterX;
      slot.y = target.y + jitterY;
      slot.radius = spikeRadius;
      slot.damage = power.damage;
      slot.life = power.duration;
      slot.maxLife = power.duration;
      slot.tickTimer = 0.05;
      slot.tickInterval = tickInterval;
      slot.applySlow = power.specialTier > 0 || (power.activationCount ?? 0) >= 2;
      slot.pullStrength = 0;
      slot.element = 'medo';
      slot.applyBurn = false;
      slot.applyVulnerable = true;
      slot.collapseDamage = 0;
      slot.color = '#f8fafc';
      slot.source = { kind: 'power', id: 'abyss_spikes' };

      this.spawnHitSparks(slot.x, slot.y, '#f8fafc', 6);
    }

    soundEngine.playDarkCast();
    return true;
  }

  private castSoulSwarm(power: PowerInstanceState): boolean {
    if (this.enemies.length === 0 && !this.activeBoss) return false;
    const p = this.player;

    let spawned = 0;
    for (let i = 0; i < power.count; i++) {
      const slot = this.homingSouls.find((s) => !s.active);
      if (!slot) break;
      const ang = (i / power.count) * Math.PI * 2 + this.worldTime;
      slot.active = true;
      slot.kind = 'soul';
      slot.x = p.x + Math.cos(ang) * 20;
      slot.y = p.y + Math.sin(ang) * 20;
      slot.vx = Math.cos(ang) * 180;
      slot.vy = Math.sin(ang) * 180;
      slot.damage = power.damage;
      slot.speed = 265;
      slot.life = power.duration;
      slot.pierceLeft = 1 + power.specialTier * 2;
      slot.color = '#22d3ee';
      slot.element = POWER_CATALOG.soul_swarm.element;
      slot.source = { kind: 'power', id: 'soul_swarm' };
      slot.hitIds.clear();
      spawned += 1;
    }

    if (spawned > 0) {
      soundEngine.playDarkCast();
      return true;
    }
    return false;
  }

  private castDeathAura(power: PowerInstanceState): boolean {
    const p = this.player;
    const r2 = power.range * power.range;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if ((e.mindControlledTimer ?? 0) > 0) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      if (dx * dx + dy * dy <= r2 + e.radius * e.radius) {
        if (power.specialTier > 0) {
          e.slowTimer = Math.max(e.slowTimer, 0.8);
        }
        this.damageEnemy(e, power.damage, 0, 0, '#4ade80', false, POWER_CATALOG.death_aura.element, {
          source: { kind: 'power', id: 'death_aura' },
        });
      }
    }

    if (this.activeBoss) {
      const b = this.activeBoss;
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      if (dx * dx + dy * dy <= (power.range + b.radius) ** 2) {
        if (power.specialTier > 0) {
          b.slowTimer = Math.max(b.slowTimer, 0.8);
        }
        this.damageBoss(power.damage, '#4ade80', false, POWER_CATALOG.death_aura.element, {
          source: { kind: 'power', id: 'death_aura' },
        });
      }
    }

    return true;
  }

  private castLifeDrain(power: PowerInstanceState): boolean {
    const p = this.player;
    const r2 = power.range * power.range;

    const targets = this.enemies
      .filter((e) => (e.mindControlledTimer ?? 0) <= 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= r2)
      .sort(
        (a, b) =>
          (a.x - p.x) ** 2 + (a.y - p.y) ** 2 - ((b.x - p.x) ** 2 + (b.y - p.y) ** 2)
      )
      .slice(0, power.count);

    const bossInRange =
      this.activeBoss &&
      (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <=
        (power.range + this.activeBoss.radius) ** 2;

    if (targets.length === 0 && !bossInRange) return false;

    const drainAff = computePowerAffinityBonus(
      'life_drain',
      POWER_CATALOG.life_drain.element,
      p.element,
      power.level,
      power.ascended
    );
    const healPerTarget = Math.max(5, Math.round((5 + power.specialTier) * drainAff.healMult));
    let totalHealed = 0;

    for (const e of targets) {
      this.chainVisuals.push({
        x1: p.x,
        y1: p.y - 4,
        x2: e.x,
        y2: e.y,
        life: 0.35,
        maxLife: 0.35,
        color: '#fb7185',
      });
      this.damageEnemy(e, power.damage, 0, 0, '#fb7185', false, POWER_CATALOG.life_drain.element, {
        source: { kind: 'power', id: 'life_drain' },
      });

      if (p.hp < p.maxHp) {
        const before = p.hp;
        p.hp = Math.min(p.maxHp, p.hp + healPerTarget);
        totalHealed += p.hp - before;
      }
    }

    if (bossInRange && this.activeBoss && targets.length < power.count) {
      const b = this.activeBoss;
      this.chainVisuals.push({
        x1: p.x,
        y1: p.y - 4,
        x2: b.x,
        y2: b.y,
        life: 0.35,
        maxLife: 0.35,
        color: '#fb7185',
      });
      this.damageBoss(power.damage, '#fb7185', false, POWER_CATALOG.life_drain.element, {
        source: { kind: 'power', id: 'life_drain' },
      });
      if (p.hp < p.maxHp) {
        const before = p.hp;
        p.hp = Math.min(p.maxHp, p.hp + healPerTarget);
        totalHealed += p.hp - before;
      }
    }

    if (totalHealed >= 1) {
      this.spawnFloatingText(p.x, p.y - 24, `+${Math.round(totalHealed)} Vida`, '#4ade80');
    }

    soundEngine.playDarkCast();
    return true;
  }

  private castPhantomStep(power: PowerInstanceState, forced = false): boolean {
    const p = this.player;
    const threatRange = Math.max(76, power.range * 0.68);
    let nearestX = 0;
    let nearestY = 0;
    let nearestD2 = threatRange * threatRange;
    let hasThreat = false;

    for (const e of this.enemies) {
      if ((e.mindControlledTimer ?? 0) > 0) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < nearestD2) {
        nearestD2 = d2;
        nearestX = e.x;
        nearestY = e.y;
        hasThreat = true;
      }
    }

    if (this.activeBoss) {
      const b = this.activeBoss;
      const d2 = (b.x - p.x) ** 2 + (b.y - p.y) ** 2;
      if (d2 < (threatRange + b.radius) ** 2) {
        nearestX = b.x;
        nearestY = b.y;
        hasThreat = true;
      }
    }

    if (!hasThreat && !forced) return false;

    const medoProg = computeProgressiveMedoBonus(power.activationCount ?? 0);
    p.invulnTimer = Math.max(
      p.invulnTimer,
      power.duration + Math.min(0.45, (power.activationCount ?? 0) * 0.03)
    );
    p.phantomDashTimer = 0.28;

    let dashDirX = p.facing;
    let dashDirY = 0;
    if (hasThreat) {
      const dx = p.x - nearestX;
      const dy = p.y - nearestY;
      const dist = Math.max(1, Math.hypot(dx, dy));
      dashDirX = dx / dist;
      dashDirY = dy / dist;
    }

    const pad = WORLD_MARGIN + p.radius;
    p.x = Math.max(pad, Math.min(WORLD_SIZE - pad, p.x + dashDirX * 42));
    p.y = Math.max(pad, Math.min(WORLD_SIZE - pad, p.y + dashDirY * 42));

    this.shockwaves.push({
      active: true,
      x: p.x,
      y: p.y,
      radius: 12,
      maxRadius: power.range * 0.85,
      life: 0.26,
      maxLife: 0.26,
      color: '#f8fafc',
    });

    const hitR2 = (power.range * 0.85) ** 2;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if ((e.mindControlledTimer ?? 0) > 0) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= hitR2 + e.radius * e.radius) {
        if (power.specialTier > 0 || (power.activationCount ?? 0) >= 2) {
          e.slowTimer = Math.max(e.slowTimer, 2.0 + medoProg.controlBonusSeconds * 0.5);
        }
        e.vulnerableTimer = Math.max(e.vulnerableTimer, 1.8 + medoProg.controlBonusSeconds);
        const dist = Math.max(1, Math.sqrt(d2));
        this.damageEnemy(e, power.damage, (dx / dist) * 180, (dy / dist) * 180, '#f8fafc', false, 'medo', {
          source: { kind: 'power', id: 'phantom_step' },
        });
      }
    }

    if (this.activeBoss) {
      const b = this.activeBoss;
      if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 <= (power.range * 0.85 + b.radius) ** 2) {
        b.vulnerableTimer = Math.max(b.vulnerableTimer, 1.5 + medoProg.controlBonusSeconds);
        this.damageBoss(power.damage, '#f8fafc', false, 'medo', {
          source: { kind: 'power', id: 'phantom_step' },
        });
      }
    }

    this.spawnHitSparks(p.x, p.y, '#f8fafc', 12);
    soundEngine.playDash();
    return true;
  }

  private castRuinMark(power: PowerInstanceState): boolean {
    const p = this.player;
    const r2 = power.range * power.range;

    const candidates = this.enemies
      .filter((e) => (e.mindControlledTimer ?? 0) <= 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= r2)
      .sort((a, b) => {
        if (a.markedTimer <= 0 && b.markedTimer > 0) return -1;
        if (b.markedTimer <= 0 && a.markedTimer > 0) return 1;
        return (a.x - p.x) ** 2 + (a.y - p.y) ** 2 - ((b.x - p.x) ** 2 + (b.y - p.y) ** 2);
      })
      .slice(0, power.count);

    const bossInRange =
      this.activeBoss &&
      (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <=
        (power.range + this.activeBoss.radius) ** 2;

    if (candidates.length === 0 && !bossInRange) return false;

    for (const e of candidates) {
      e.markedTimer = Math.max(e.markedTimer, power.duration);
      if (power.specialTier > 0) {
        e.slowTimer = Math.max(e.slowTimer, 2.2);
      }
      this.spawnHitSparks(e.x, e.y - 10, '#f43f5e', 6);
    }

    if (bossInRange && this.activeBoss && candidates.length < power.count) {
      this.activeBoss.markedTimer = Math.max(this.activeBoss.markedTimer, power.duration);
      this.spawnHitSparks(this.activeBoss.x, this.activeBoss.y - 14, '#f43f5e', 8);
    }

    soundEngine.playDarkCast();
    return true;
  }

  private castGravityField(power: PowerInstanceState): boolean {
    const p = this.player;
    const r2 = power.range * power.range;
    const targets: Array<{ x: number; y: number }> = this.enemies
      .filter((e) => (e.mindControlledTimer ?? 0) <= 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= r2)
      .map((e) => ({ x: e.x, y: e.y }));

    if (
      this.activeBoss &&
      (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <=
        (power.range + this.activeBoss.radius) ** 2
    ) {
      targets.push({ x: this.activeBoss.x, y: this.activeBoss.y });
    }
    if (targets.length === 0) return false;

    const gravAff = computePowerAffinityBonus(
      'gravity_field',
      POWER_CATALOG.gravity_field.element,
      this.player.element,
      power.level,
      power.ascended
    );
    const fieldRadius = Math.round(
      (power.ascended ? 116 : 86) * (power.range / 280)
    );
    const dur = power.duration * this.player.effectDurationMult;
    for (let i = 0; i < power.count; i++) {
      const target = targets[i % targets.length];
      const slot = this.groundHazards.find((h) => !h.active);
      if (!slot) break;
      slot.active = true;
      slot.kind = 'gravity_field';
      slot.x = target.x + (i > 0 ? (Math.random() - 0.5) * 70 : 0);
      slot.y = target.y + (i > 0 ? (Math.random() - 0.5) * 70 : 0);
      slot.radius = fieldRadius;
      slot.damage = power.damage;
      slot.life = dur;
      slot.maxLife = dur;
      slot.tickTimer = 0.08;
      slot.tickInterval = 0.42;
      slot.applySlow = true;
      slot.pullStrength = Math.round((power.ascended ? 215 : 150) * gravAff.controlIntensityMult);
      slot.ascended = power.ascended;
      slot.collapseDamage = power.ascended ? Math.round(power.damage * 3.8) : 0;
      slot.element = POWER_CATALOG.gravity_field.element;
      slot.applyBurn = false;
      slot.applyVulnerable = false;
      slot.color = power.ascended ? '#a5b4fc' : '#6366f1';
      slot.source = { kind: 'power', id: 'gravity_field' };
      this.spawnHitSparks(slot.x, slot.y, '#6366f1', 8);
    }

    soundEngine.playDarkCast();
    return true;
  }

  private castDimensionalRift(power: PowerInstanceState): boolean {
    const p = this.player;
    const r2 = power.range * power.range;
    const targets: Array<{ x: number; y: number }> = this.enemies
      .filter((e) => (e.mindControlledTimer ?? 0) <= 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= r2)
      .map((e) => ({ x: e.x, y: e.y }));
    if (this.activeBoss && (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <= (power.range + this.activeBoss.radius) ** 2) {
      targets.push({ x: this.activeBoss.x, y: this.activeBoss.y });
    }
    if (targets.length === 0) return false;

    const medoProg = computeProgressiveMedoBonus(power.activationCount ?? 0);
    const dur = power.duration * p.effectDurationMult;
    const count = power.ascended ? Math.max(4, power.count) : power.count;
    const tickInterval = Math.max(
      0.28,
      Number((0.4 - Math.min(0.1, (power.activationCount ?? 0) * 0.008)).toFixed(2))
    );
    for (let i = 0; i < count; i++) {
      const target = targets[i % targets.length];
      const slot = this.groundHazards.find((h) => !h.active);
      if (!slot) break;
      const baseAngle = Math.atan2(target.y - p.y, target.x - p.x);
      slot.active = true;
      slot.kind = 'dimensional_rift';
      slot.x = target.x + (i >= targets.length ? (Math.random() - 0.5) * 48 : 0);
      slot.y = target.y + (i >= targets.length ? (Math.random() - 0.5) * 48 : 0);
      slot.radius = Math.round((power.ascended ? 68 : 48) * medoProg.rangeMult);
      slot.damage = power.damage;
      slot.life = dur;
      slot.maxLife = dur;
      slot.tickTimer = 0.06;
      slot.tickInterval = tickInterval;
      slot.applySlow = true;
      slot.pullStrength = (power.ascended ? 115 : 0) + medoProg.pullBonus;
      slot.angle = power.ascended ? (i % 2 === 0 ? Math.PI * 0.25 : -Math.PI * 0.25) : baseAngle;
      slot.ascended = power.ascended;
      slot.collapseDamage = 0;
      slot.element = 'medo';
      slot.applyBurn = false;
      slot.applyVulnerable = true;
      slot.color = power.ascended ? '#f8fafc' : '#e2e8f0';
      slot.source = { kind: 'power', id: 'dimensional_rift' };
      this.spawnHitSparks(slot.x, slot.y, '#f8fafc', 8);
    }
    soundEngine.playDarkCast();
    return true;
  }

  private castTemporalEcho(power: PowerInstanceState): boolean {
    if (this.enemies.length === 0 && !this.activeBoss) return false;
    const p = this.player;
    const echoCount = power.ascended ? 4 : Math.max(1, power.count);
    const echoesToPlay =
      this.recentAttackEchoes.length > 0
        ? this.recentAttackEchoes.slice(-echoCount)
        : [{ kind: 'power' as const, angle: p.facing === 1 ? 0 : Math.PI, damage: power.damage, range: power.range }];

    for (let i = 0; i < echoesToPlay.length; i++) {
      const echo = echoesToPlay[i];
      const dmg = Math.max(power.damage, Math.round(echo.damage * (0.75 + power.level * 0.1)));
      const target = this.findClosestCombatTarget(power.range);
      const ang = target ? Math.atan2(target.y - p.y, target.x - p.x) + (i - (echoesToPlay.length - 1) / 2) * 0.16 : echo.angle;

      // Spawn glowing temporal blade projectile + echo wisp
      this.spawnProjectile(
        'shadow_blade',
        p.x,
        p.y - 2,
        ang,
        430,
        dmg,
        power.ascended ? 4 : 2,
        1.15,
        true,
        power.ascended || Math.random() < p.critChance + 0.2,
        100,
        0,
        power.ascended ? 1 : 0,
        3.6,
        false,
        false,
        '#38bdf8',
        false,
        {
          element: POWER_CATALOG.temporal_echo.element,
          source: { kind: 'power', id: 'temporal_echo' },
        }
      );

      if (power.ascended) {
        const slot = this.homingSouls.find((s) => !s.active);
        if (slot) {
          slot.active = true;
          slot.kind = 'echo';
          slot.x = p.x;
          slot.y = p.y;
          slot.vx = Math.cos(ang + 0.3) * 300;
          slot.vy = Math.sin(ang + 0.3) * 300;
          slot.damage = Math.round(dmg * 0.85);
          slot.speed = 310;
          slot.life = 2.4;
          slot.pierceLeft = 2;
          slot.color = '#38bdf8';
          slot.element = POWER_CATALOG.temporal_echo.element;
          slot.source = { kind: 'power', id: 'temporal_echo' };
          slot.hitIds.clear();
        }
      }
    }
    this.spawnHitSparks(p.x, p.y, '#38bdf8', 10);
    soundEngine.playDarkCast();
    return true;
  }

  private castProliferation(power: PowerInstanceState): boolean {
    const p = this.player;
    const r2 = power.range * power.range;
    const nearby = this.enemies
      .filter((e) => (e.mindControlledTimer ?? 0) <= 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= r2)
      .sort((a, b) => (a.x - p.x) ** 2 + (a.y - p.y) ** 2 - ((b.x - p.x) ** 2 + (b.y - p.y) ** 2));

    const targets: Array<{ x: number; y: number }> = nearby.map((e) => ({ x: e.x, y: e.y }));
    if (this.activeBoss && (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <= (power.range + this.activeBoss.radius) ** 2) {
      targets.unshift({ x: this.activeBoss.x, y: this.activeBoss.y });
    }
    if (targets.length === 0) return false;

    const tentacleCount = power.ascended ? 12 : power.count;
    const strikeRadius = power.ascended ? 62 : 44;

    for (let i = 0; i < tentacleCount; i++) {
      const base = targets[i % targets.length];
      const tx = base.x + (i >= targets.length ? (Math.random() - 0.5) * 65 : 0);
      const ty = base.y + (i >= targets.length ? (Math.random() - 0.5) * 65 : 0);
      this.tentacleStrikes.push({
        active: true,
        x: tx,
        y: ty,
        radius: strikeRadius,
        life: 0.45,
        maxLife: 0.45,
        color: power.ascended ? '#fb7185' : '#ef4444',
      });
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if ((e.mindControlledTimer ?? 0) > 0) continue;
        if ((e.x - tx) ** 2 + (e.y - ty) ** 2 <= (strikeRadius + e.radius) ** 2) {
          if (power.specialTier > 0 || power.ascended) e.slowTimer = Math.max(e.slowTimer, 1.4);
          this.damageEnemy(e, power.damage, 0, 0, '#f43f5e', false, POWER_CATALOG.proliferation.element, {
            source: { kind: 'power', id: 'proliferation' },
          });
        }
      }
      if (this.activeBoss && (this.activeBoss.x - tx) ** 2 + (this.activeBoss.y - ty) ** 2 <= (strikeRadius + this.activeBoss.radius) ** 2) {
        this.damageBoss(power.damage, '#f43f5e', false, POWER_CATALOG.proliferation.element, {
          source: { kind: 'power', id: 'proliferation' },
        });
      }
    }
    soundEngine.playDarkCast();
    return true;
  }

  private castAbyssalReflection(power: PowerInstanceState): boolean {
    const p = this.player;
    this.reflectionBarrierTimer = power.duration * p.effectDurationMult;
    this.reflectionBarrierRadius = power.range;
    this.reflectionPulseCooldown = 0.05;
    this.reflectionEchoBurst = power.ascended;

    this.shockwaves.push({
      active: true,
      x: p.x,
      y: p.y,
      radius: 14,
      maxRadius: power.range,
      life: 0.34,
      maxLife: 0.34,
      color: '#2dd4bf',
    });
    soundEngine.playDarkCast();
    return true;
  }

  private updateReflectionBarrier(dt: number) {
    if (this.reflectionBarrierTimer <= 0) return;
    this.reflectionBarrierTimer = Math.max(0, this.reflectionBarrierTimer - dt);
    this.reflectionPulseCooldown -= dt;
    if (this.reflectionPulseCooldown > 0) return;

    const reflPower = this.activePowers.abyssal_reflection;
    if (!reflPower) return;
    this.reflectionPulseCooldown = 0.48;

    const p = this.player;
    const r = this.reflectionBarrierRadius;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if ((e.mindControlledTimer ?? 0) > 0) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= (r + e.radius) ** 2) {
        const dist = Math.max(1, Math.sqrt(d2));
        this.damageEnemy(
          e,
          Math.round(reflPower.damage * 0.48),
          (dx / dist) * 195,
          (dy / dist) * 195,
          '#2dd4bf',
          false,
          POWER_CATALOG.abyssal_reflection.element,
          { source: { kind: 'power', id: 'abyssal_reflection' } }
        );
      }
    }
  }

  private castOverload(power: PowerInstanceState): boolean {
    const target = this.findClosestCombatTarget(power.range);
    if (!target) return false;

    const p = this.player;
    const maxJumps = power.ascended ? 13 : power.count;
    const hitIds = new Set<number>();
    let hitBoss = false;
    let prevX = p.x;
    let prevY = p.y - 4;
    let curX = target.x;
    let curY = target.y;
    let curEnemy = target.enemy;
    let curIsBoss = target.isBoss;

    for (let jump = 0; jump < maxJumps; jump++) {
      this.chainVisuals.push({
        x1: prevX,
        y1: prevY,
        x2: curX,
        y2: curY,
        life: 0.28,
        maxLife: 0.28,
        color: power.ascended ? '#fde047' : '#22d3ee',
      });

      const isCrit = Math.random() < p.critChance + (power.ascended ? 0.25 : 0.1);
      const dmg = Math.round(power.damage * (isCrit ? p.critDamage : 1));
      if (curIsBoss && this.activeBoss && !hitBoss) {
        hitBoss = true;
        this.activeBoss.slowTimer = Math.max(this.activeBoss.slowTimer, 1.1);
        this.damageBoss(dmg, '#22d3ee', isCrit, 'energia', {
          source: { kind: 'power', id: 'overload' },
        });
      } else if (curEnemy && curEnemy.hp > 0) {
        hitIds.add(curEnemy.id);
        curEnemy.slowTimer = Math.max(curEnemy.slowTimer, 1.4);
        this.damageEnemy(curEnemy, dmg, 0, 0, '#22d3ee', isCrit, 'energia', {
          source: { kind: 'power', id: 'overload' },
        });
      } else {
        break;
      }

      prevX = curX;
      prevY = curY;

      let nextEnemy: Enemy | null = null;
      let bestD2 = (power.range * 0.85) ** 2;
      for (const cand of this.enemies) {
        if (hitIds.has(cand.id) || cand.hp <= 0 || (cand.mindControlledTimer ?? 0) > 0) continue;
        const d2 = (cand.x - prevX) ** 2 + (cand.y - prevY) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          nextEnemy = cand;
        }
      }
      if (nextEnemy) {
        curEnemy = nextEnemy;
        curIsBoss = false;
        curX = nextEnemy.x;
        curY = nextEnemy.y;
      } else if (
        this.activeBoss &&
        !hitBoss &&
        (this.activeBoss.x - prevX) ** 2 + (this.activeBoss.y - prevY) ** 2 < bestD2
      ) {
        curEnemy = null;
        curIsBoss = true;
        curX = this.activeBoss.x;
        curY = this.activeBoss.y;
      } else {
        break;
      }
    }

    if (power.ascended) {
      this.shockwaves.push({
        active: true,
        x: prevX,
        y: prevY,
        radius: 12,
        maxRadius: 92,
        life: 0.26,
        maxLife: 0.26,
        color: '#22d3ee',
      });
    }
    soundEngine.playDarkCast();
    return true;
  }

  private castVitalRupture(power: PowerInstanceState): boolean {
    const p = this.player;
    const r2 = power.range * power.range;
    const maxTargets = power.ascended ? 11 : power.count;
    const dur = power.duration * p.effectDurationMult;

    const candidates = this.enemies
      .filter((e) => (e.mindControlledTimer ?? 0) <= 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= r2)
      .sort((a, b) => {
        if (a.vitalRuptureTimer <= 0 && b.vitalRuptureTimer > 0) return -1;
        if (b.vitalRuptureTimer <= 0 && a.vitalRuptureTimer > 0) return 1;
        return (a.x - p.x) ** 2 + (a.y - p.y) ** 2 - ((b.x - p.x) ** 2 + (b.y - p.y) ** 2);
      })
      .slice(0, maxTargets);

    const bossInRange =
      this.activeBoss &&
      (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <=
        (power.range + this.activeBoss.radius) ** 2;

    if (candidates.length === 0 && !bossInRange) return false;

    for (const e of candidates) {
      e.vitalRuptureTimer = Math.max(e.vitalRuptureTimer, dur);
      e.vitalRuptureThreshold = Math.max(22, Math.round(e.maxHp * 0.24));
      e.vitalRuptureDetonateDmg = power.damage;
      this.spawnHitSparks(e.x, e.y, '#fb7185', 6);
    }

    if (bossInRange && this.activeBoss) {
      const b = this.activeBoss;
      b.vitalRuptureTimer = Math.max(b.vitalRuptureTimer, dur);
      b.vitalRuptureThreshold = Math.max(120, Math.round(b.maxHp * 0.08));
      b.vitalRuptureDetonateDmg = power.damage;
      this.spawnHitSparks(b.x, b.y, '#fb7185', 8);
    }

    soundEngine.playDarkCast();
    return true;
  }

  private castEchoSwarm(power: PowerInstanceState): boolean {
    if (this.enemies.length === 0 && !this.activeBoss) return false;
    const p = this.player;
    const count = power.ascended ? 12 : power.count;
    let spawned = 0;

    for (let i = 0; i < count; i++) {
      const slot = this.homingSouls.find((s) => !s.active);
      if (!slot) break;
      const ang = (i / count) * Math.PI * 2 + this.worldTime * 1.3;
      slot.active = true;
      slot.kind = 'echo';
      slot.x = p.x + Math.cos(ang) * 24;
      slot.y = p.y + Math.sin(ang) * 24;
      slot.vx = Math.cos(ang) * 220;
      slot.vy = Math.sin(ang) * 220;
      slot.damage = power.damage;
      slot.speed = power.ascended ? 335 : 300;
      slot.life = power.duration * p.effectDurationMult;
      slot.pierceLeft = power.ascended ? 5 : 2 + power.specialTier;
      slot.color = '#fbbf24';
      slot.element = POWER_CATALOG.echo_swarm.element;
      slot.source = { kind: 'power', id: 'echo_swarm' };
      slot.hitIds.clear();
      spawned += 1;
    }

    if (spawned > 0) {
      soundEngine.playDarkCast();
      return true;
    }
    return false;
  }

  private castTimeDilation(power: PowerInstanceState): boolean {
    const p = this.player;
    const slot = this.groundHazards.find((h) => !h.active);
    if (!slot) return false;

    const dur = power.duration * p.effectDurationMult;
    slot.active = true;
    slot.kind = 'time_dilation';
    slot.x = p.x;
    slot.y = p.y;
    slot.radius = power.range;
    slot.damage = power.damage;
    slot.life = dur;
    slot.maxLife = dur;
    slot.tickTimer = 0.1;
    slot.tickInterval = 0.55;
    slot.applySlow = true;
    slot.pullStrength = 0;
    slot.ascended = power.ascended;
    slot.collapseDamage = 0;
    slot.element = POWER_CATALOG.time_dilation.element;
    slot.applyBurn = false;
    slot.applyVulnerable = false;
    slot.color = '#60a5fa';
    slot.source = { kind: 'power', id: 'time_dilation' };

    this.shockwaves.push({
      active: true,
      x: p.x,
      y: p.y,
      radius: 18,
      maxRadius: power.range,
      life: 0.35,
      maxLife: 0.35,
      color: '#60a5fa',
    });
    soundEngine.playDarkCast();
    return true;
  }

  private castSpectralPassage(power: PowerInstanceState): boolean {
    const p = this.player;
    p.invulnTimer = Math.max(p.invulnTimer, Math.min(1.4, power.duration * 0.42));
    p.phantomDashTimer = 0.42;

    const ang =
      Math.hypot(p.vx, p.vy) > 15 ? Math.atan2(p.vy, p.vx) : p.facing === 1 ? 0 : Math.PI;
    const pad = WORLD_MARGIN + p.radius;
    p.x = Math.max(pad, Math.min(WORLD_SIZE - pad, p.x + Math.cos(ang) * 48));
    p.y = Math.max(pad, Math.min(WORLD_SIZE - pad, p.y + Math.sin(ang) * 48));

    const r2 = (power.range * 0.85) ** 2;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= r2 + e.radius ** 2) {
        e.slowTimer = Math.max(e.slowTimer, 1.2);
        this.damageEnemy(e, power.damage, 0, 0, '#34d399', false, POWER_CATALOG.spectral_passage.element, {
          source: { kind: 'power', id: 'spectral_passage' },
        });
      }
    }
    if (this.activeBoss && (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <= (power.range * 0.85 + this.activeBoss.radius) ** 2) {
      this.damageBoss(power.damage, '#34d3ee', false, POWER_CATALOG.spectral_passage.element, {
        source: { kind: 'power', id: 'spectral_passage' },
      });
    }

    if (power.ascended) {
      for (let i = 0; i < 5; i++) {
        const offset = (i - 2) * 0.25;
        this.spawnProjectile(
          'shadow_blade',
          p.x,
          p.y,
          ang + offset,
          410,
          Math.round(power.damage * 0.9),
          3,
          1.0,
          true,
          true,
          100,
          0,
          0,
          0,
          false,
          true,
          '#34d399',
          false,
          {
            element: POWER_CATALOG.spectral_passage.element,
            source: { kind: 'power', id: 'spectral_passage' },
          }
        );
      }
    }

    this.spawnHitSparks(p.x, p.y, '#34d399', 10);
    soundEngine.playDash();
    return true;
  }

  private castAmaldicoarArma(power: PowerInstanceState): boolean {
    const p = this.player;
    const curseAff = computePowerAffinityBonus(
      'amaldicoar_arma',
      POWER_CATALOG.amaldicoar_arma.element,
      p.element,
      power.level,
      power.ascended
    );
    p.curseWeaponTimer = power.duration * p.effectDurationMult;
    p.curseWeaponBonus =
      (0.24 + (power.level - 1) * 0.085 + (power.ascended ? 0.2 : 0)) * curseAff.buffPowerMult;

    this.shockwaves.push({
      active: true,
      x: p.x,
      y: p.y,
      radius: 12,
      maxRadius: power.range,
      life: 0.34,
      maxLife: 0.34,
      color: '#fbbf24',
    });
    this.spawnHitSparks(p.x, p.y, '#fbbf24', 14);
    this.spawnFloatingText(p.x, p.y - 26, 'Arma Amaldiçoada!', '#fbbf24');

    if (power.level >= 5 || power.ascended) {
      const r2 = power.range * power.range;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if ((e.mindControlledTimer ?? 0) > 0) continue;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 <= r2 + e.radius * e.radius) {
          e.confusedTimer = Math.max(e.confusedTimer, 1.8);
          if (power.level >= 6 || power.ascended) {
            e.vulnerableTimer = Math.max(e.vulnerableTimer, 2.8);
          }
          const dist = Math.max(1, Math.sqrt(d2));
          this.damageEnemy(
            e,
            power.damage,
            (dx / dist) * 140,
            (dy / dist) * 140,
            '#fbbf24',
            false,
            'conhecimento',
            { source: { kind: 'power', id: 'amaldicoar_arma' } }
          );
        }
      }
    }

    soundEngine.playCurseInfuse();
    return true;
  }

  private castTecerIlusao(power: PowerInstanceState): boolean {
    const p = this.player;
    const count = power.ascended ? 4 : power.count;
    const dur = power.duration * p.effectDurationMult;
    for (let i = 0; i < count; i++) {
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + this.worldTime * 0.7;
      const dist = 74 + (i % 2) * 28;
      const pad = WORLD_MARGIN + 22;
      const ix = Math.max(pad, Math.min(WORLD_SIZE - pad, p.x + Math.cos(ang) * dist));
      const iy = Math.max(pad, Math.min(WORLD_SIZE - pad, p.y + Math.sin(ang) * dist));
      this.illusions.push({
        active: true,
        x: ix,
        y: iy,
        life: dur,
        maxLife: dur,
        radius: power.range,
        explosionDamage: power.damage,
        pulseTimer: 0.25,
        ascended: power.ascended,
        color: power.ascended ? '#fde047' : '#facc15',
      });
      this.spawnHitSparks(ix, iy, '#facc15', 8);
    }
    if (this.illusions.length > 6) {
      this.illusions.splice(0, this.illusions.length - 6);
    }
    soundEngine.playDarkCast();
    return true;
  }

  private updateIllusions(dt: number) {
    const ilPower = this.activePowers.tecer_ilusao;
    for (let i = this.illusions.length - 1; i >= 0; i--) {
      const il = this.illusions[i];
      il.life -= dt;
      il.pulseTimer -= dt;
      if (il.pulseTimer <= 0 && il.life > 0) {
        il.pulseTimer = 0.75;
        if ((ilPower?.level ?? 1) >= 4 || il.ascended) {
          const r2 = il.radius * il.radius;
          for (const e of this.enemies) {
            if ((e.mindControlledTimer ?? 0) > 0) continue;
            if ((e.x - il.x) ** 2 + (e.y - il.y) ** 2 <= r2) {
              e.confusedTimer = Math.max(e.confusedTimer, 1.3);
            }
          }
        }
      }

      if (il.life <= 0) {
        const blastR = Math.round(il.radius * (il.ascended ? 0.95 : 0.72));
        this.shockwaves.push({
          active: true,
          x: il.x,
          y: il.y,
          radius: 14,
          maxRadius: blastR,
          life: 0.32,
          maxLife: 0.32,
          color: il.color,
        });
        this.spawnHitSparks(il.x, il.y, il.color, 14);
        soundEngine.playExplosion();
        const r2 = blastR * blastR;
        const applyVuln = (ilPower?.level ?? 1) >= 5 || il.ascended;
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if ((e.mindControlledTimer ?? 0) > 0) continue;
          const dx = e.x - il.x;
          const dy = e.y - il.y;
          const d2 = dx * dx + dy * dy;
          if (d2 <= r2 + e.radius * e.radius) {
            e.confusedTimer = Math.max(e.confusedTimer, 2.0);
            if (applyVuln) e.vulnerableTimer = Math.max(e.vulnerableTimer, 3.0);
            const dist = Math.max(1, Math.sqrt(d2));
            this.damageEnemy(
              e,
              il.explosionDamage,
              (dx / dist) * 190,
              (dy / dist) * 190,
              il.color,
              il.ascended,
              'conhecimento',
              { source: { kind: 'power', id: 'tecer_ilusao' } }
            );
          }
        }
        if (this.activeBoss && (this.activeBoss.x - il.x) ** 2 + (this.activeBoss.y - il.y) ** 2 <= (blastR + this.activeBoss.radius) ** 2) {
          if (applyVuln) this.activeBoss.vulnerableTimer = Math.max(this.activeBoss.vulnerableTimer, 2.2);
          this.damageBoss(il.explosionDamage, il.color, il.ascended, 'conhecimento', {
            source: { kind: 'power', id: 'tecer_ilusao' },
          });
        }
        this.illusions.splice(i, 1);
      }
    }
  }

  private castCoincidenciaForcada(power: PowerInstanceState): boolean {
    const p = this.player;
    const coincAff = computePowerAffinityBonus(
      'coincidencia_forcada',
      POWER_CATALOG.coincidencia_forcada.element,
      p.element,
      power.level,
      power.ascended
    );
    p.coincidenceTimer = power.duration * p.effectDurationMult;
    p.dodgeChance = Math.min(
      0.52,
      0.12 + (power.level - 1) * 0.035 + (power.ascended ? 0.1 : 0) + coincAff.dodgeBonus
    );

    const target = this.findClosestCombatTarget(power.range);
    const baseAngle = target
      ? Math.atan2(target.y - p.y, target.x - p.x)
      : p.facing === 1
        ? 0
        : Math.PI;
    const count = power.count;
    for (let i = 0; i < count; i++) {
      const ang = baseAngle + ((i - (count - 1) / 2) * 0.34);
      this.spawnProjectile(
        'luck_bolt',
        p.x,
        p.y - 4,
        ang,
        450,
        power.damage,
        power.level >= 6 || power.ascended ? 3 : 1,
        1.45,
        false,
        true,
        95,
        0,
        power.ascended ? 2 : 1,
        7.8,
        false,
        false,
        '#38bdf8',
        false,
        {
          element: 'energia',
          applyShock: power.level >= 4 || power.ascended,
          source: { kind: 'power', id: 'coincidencia_forcada' },
        }
      );
    }
    this.spawnFloatingText(p.x, p.y - 24, 'Sorte Forçada!', '#38bdf8');
    soundEngine.playInteract();
    return true;
  }

  private castEletrocussao(power: PowerInstanceState): boolean {
    const target = this.findClosestCombatTarget(power.range);
    if (!target) return false;

    const p = this.player;
    const maxJumps = power.ascended ? 12 : power.count;
    const hitIds = new Set<number>();
    let hitBoss = false;
    let prevX = p.x;
    let prevY = p.y - 4;
    let curX = target.x;
    let curY = target.y;
    let curEnemy = target.enemy;
    let curIsBoss = target.isBoss;
    const shockDur = power.duration * p.effectDurationMult;

    for (let jump = 0; jump < maxJumps; jump++) {
      this.chainVisuals.push({
        x1: prevX,
        y1: prevY,
        x2: curX,
        y2: curY,
        life: 0.28,
        maxLife: 0.28,
        color: power.ascended ? '#fde047' : '#22d3ee',
      });
      const isCrit = Math.random() < p.critChance + (power.level >= 4 ? 0.15 : 0.08);
      const dmg = Math.round(power.damage * (isCrit ? p.critDamage : 1));
      if (curIsBoss && this.activeBoss && !hitBoss) {
        hitBoss = true;
        this.activeBoss.shockTimer = Math.max(this.activeBoss.shockTimer, shockDur);
        this.activeBoss.shockTickTimer = 0.6;
        this.activeBoss.shockDamage = Math.max(6, Math.round(power.damage * 0.24));
        this.activeBoss.shockSource = { kind: 'power', id: 'eletrocussao' };
        this.damageBoss(dmg, '#22d3ee', isCrit, 'energia', {
          source: { kind: 'power', id: 'eletrocussao' },
        });
      } else if (curEnemy && curEnemy.hp > 0) {
        hitIds.add(curEnemy.id);
        curEnemy.shockTimer = Math.max(curEnemy.shockTimer, shockDur);
        curEnemy.shockTickTimer = 0.58;
        curEnemy.shockDamage = Math.max(5, Math.round(power.damage * 0.26));
        curEnemy.shockSource = { kind: 'power', id: 'eletrocussao' };
        this.damageEnemy(curEnemy, dmg, 0, 0, '#22d3ee', isCrit, 'energia', {
          source: { kind: 'power', id: 'eletrocussao' },
        });
      } else {
        break;
      }

      prevX = curX;
      prevY = curY;

      let nextEnemy: Enemy | null = null;
      let bestD2 = (power.range * 0.85) ** 2;
      for (const cand of this.enemies) {
        if (hitIds.has(cand.id) || cand.hp <= 0 || (cand.mindControlledTimer ?? 0) > 0) continue;
        const d2 = (cand.x - prevX) ** 2 + (cand.y - prevY) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          nextEnemy = cand;
        }
      }
      if (nextEnemy) {
        curEnemy = nextEnemy;
        curIsBoss = false;
        curX = nextEnemy.x;
        curY = nextEnemy.y;
      } else if (
        this.activeBoss &&
        !hitBoss &&
        (this.activeBoss.x - prevX) ** 2 + (this.activeBoss.y - prevY) ** 2 < bestD2
      ) {
        curEnemy = null;
        curIsBoss = true;
        curX = this.activeBoss.x;
        curY = this.activeBoss.y;
      } else {
        break;
      }
    }
    soundEngine.playElectroShock();
    return true;
  }

  private castDesacelerarImpacto(power: PowerInstanceState): boolean {
    const p = this.player;
    const slot = this.groundHazards.find((h) => !h.active);
    if (!slot) return false;

    const dur = power.duration * p.effectDurationMult;
    slot.active = true;
    slot.kind = 'entropy_field';
    slot.x = p.x;
    slot.y = p.y;
    slot.radius = power.range;
    slot.damage = power.level >= 3 || power.ascended ? power.damage : Math.round(power.damage * 0.55);
    slot.life = dur;
    slot.maxLife = dur;
    slot.tickTimer = 0.12;
    slot.tickInterval = 0.5;
    slot.applySlow = power.level >= 4 || power.ascended;
    slot.pullStrength = 0;
    slot.ascended = power.ascended;
    slot.collapseDamage = 0;
    slot.element = 'morte';
    slot.applyBurn = false;
    slot.applyVulnerable = false;
    slot.color = '#94a3b8';
    slot.source = { kind: 'power', id: 'desacelerar_impacto' };

    if (power.level >= 5 || power.ascended) {
      const clearR2 = (power.ascended ? 135 : 95) ** 2;
      for (const ep of this.enemyProjectiles) {
        if (!ep.active) continue;
        if ((ep.x - p.x) ** 2 + (ep.y - p.y) ** 2 <= clearR2) {
          ep.active = false;
          this.spawnHitSparks(ep.x, ep.y, '#cbd5e1', 4);
        }
      }
    }

    this.shockwaves.push({
      active: true,
      x: p.x,
      y: p.y,
      radius: 16,
      maxRadius: power.range,
      life: 0.34,
      maxLife: 0.34,
      color: '#94a3b8',
    });
    soundEngine.playDarkCast();
    return true;
  }

  private castCicatrizacao(power: PowerInstanceState): boolean {
    const p = this.player;
    const cicAff = computePowerAffinityBonus(
      'cicatrizacao',
      POWER_CATALOG.cicatrizacao.element,
      p.element,
      power.level,
      power.ascended
    );
    const immediateHeal = Math.round(
      16 * (1 + (power.level - 1) * 0.28) * (power.ascended ? 1.45 : 1) * cicAff.healMult
    );
    const missing = Math.max(0, p.maxHp - p.hp);
    const healed = Math.min(missing, immediateHeal);
    p.hp = Math.min(p.maxHp, p.hp + immediateHeal);

    if (power.level >= 5 || power.ascended) {
      const excess = immediateHeal - healed;
      if (excess > 0) {
        p.maxShield = Math.max(p.maxShield, 28);
        p.shield = Math.min(p.maxShield, p.shield + excess);
        p.shieldTimer = Math.max(p.shieldTimer, 4.0);
      }
    }

    p.tempRegenTimer = power.duration * p.effectDurationMult;
    p.tempRegenRate = Math.max(
      3,
      Math.round((4.5 + (power.level - 1) * 1.4) * (power.ascended ? 1.5 : 1) * cicAff.healMult)
    );

    this.shockwaves.push({
      active: true,
      x: p.x,
      y: p.y,
      radius: 12,
      maxRadius: power.range,
      life: 0.3,
      maxLife: 0.3,
      color: '#4ade80',
    });

    if (power.level >= 3 || power.ascended) {
      const r2 = power.range * power.range;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if ((e.mindControlledTimer ?? 0) > 0) continue;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 <= r2 + e.radius * e.radius) {
          const dist = Math.max(1, Math.sqrt(d2));
          this.damageEnemy(
            e,
            Math.round(power.damage * 0.65),
            (dx / dist) * 210,
            (dy / dist) * 210,
            '#4ade80',
            false,
            'sangue',
            { source: { kind: 'power', id: 'cicatrizacao' } }
          );
        }
      }
    }

    this.spawnFloatingText(p.x, p.y - 24, `+${immediateHeal} Vida`, '#4ade80');
    soundEngine.playHealPulse();
    return true;
  }

  private castArmaduraDeSangue(power: PowerInstanceState): boolean {
    const p = this.player;
    const armAff = computePowerAffinityBonus(
      'armadura_de_sangue',
      POWER_CATALOG.armadura_de_sangue.element,
      p.element,
      power.level,
      power.ascended
    );
    const shieldCap = Math.round(
      (28 + (power.level - 1) * 9 + (power.ascended ? 28 : 0)) * armAff.shieldMult
    );
    p.maxShield = shieldCap;
    p.shield = shieldCap;
    p.shieldTimer = power.duration * p.effectDurationMult;
    p.damageReduction = Math.min(
      0.55,
      0.18 + (power.level - 1) * 0.04 + (power.ascended ? 0.1 : 0) + armAff.damageReductionBonus
    );
    p.thornsDamage = power.damage;

    this.shockwaves.push({
      active: true,
      x: p.x,
      y: p.y,
      radius: 14,
      maxRadius: 72,
      life: 0.3,
      maxLife: 0.3,
      color: '#f43f5e',
    });
    this.spawnFloatingText(p.x, p.y - 26, `+${shieldCap} Proteção`, '#f43f5e');
    soundEngine.playBloodBurst();
    return true;
  }

  private triggerBloodArmorBurst(power: PowerInstanceState) {
    const p = this.player;
    const radius = power.range;
    const burstDmg = Math.round(power.damage * (power.ascended ? 2.1 : 1.5));
    this.shockwaves.push({
      active: true,
      x: p.x,
      y: p.y,
      radius: 14,
      maxRadius: radius,
      life: 0.36,
      maxLife: 0.36,
      color: '#f43f5e',
    });
    const r2 = radius * radius;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if ((e.mindControlledTimer ?? 0) > 0) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= r2 + e.radius * e.radius) {
        e.bleedTimer = 2.8;
        e.bleedTickTimer = 0.6;
        e.bleedDamage = Math.max(6, Math.round(burstDmg * 0.25));
        e.bleedSource = { kind: 'power', id: 'armadura_de_sangue' };
        const dist = Math.max(1, Math.sqrt(d2));
        this.damageEnemy(e, burstDmg, (dx / dist) * 230, (dy / dist) * 230, '#f43f5e', false, 'sangue', {
          source: { kind: 'power', id: 'armadura_de_sangue' },
        });
      }
    }
    if (this.activeBoss && (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <= (radius + this.activeBoss.radius) ** 2) {
      this.damageBoss(burstDmg, '#f43f5e', false, 'sangue', {
        source: { kind: 'power', id: 'armadura_de_sangue' },
      });
    }
    soundEngine.playBloodBurst();
  }

  private castPurgatorio(power: PowerInstanceState): boolean {
    const p = this.player;
    const searchR2 = (power.range * 2.1) ** 2;
    const targets: Array<{ x: number; y: number }> = this.enemies
      .filter((e) => (e.mindControlledTimer ?? 0) <= 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= searchR2)
      .map((e) => ({ x: e.x, y: e.y }));
    if (this.activeBoss && (this.activeBoss.x - p.x) ** 2 + (this.activeBoss.y - p.y) ** 2 <= searchR2) {
      targets.unshift({ x: this.activeBoss.x, y: this.activeBoss.y });
    }
    if (targets.length === 0) return false;

    const dur = power.duration * p.effectDurationMult;
    const count = power.ascended ? 4 : power.count;
    const zoneR = Math.round(power.range * 0.64);
    for (let i = 0; i < count; i++) {
      const tgt = targets[i % targets.length];
      const slot = this.groundHazards.find((h) => !h.active);
      if (!slot) break;
      slot.active = true;
      slot.kind = 'purgatorio_zone';
      slot.x = tgt.x + (i >= targets.length ? (Math.random() - 0.5) * 65 : 0);
      slot.y = tgt.y + (i >= targets.length ? (Math.random() - 0.5) * 65 : 0);
      slot.radius = zoneR;
      slot.damage = power.damage;
      slot.life = dur;
      slot.maxLife = dur;
      slot.tickTimer = 0.08;
      slot.tickInterval = 0.45;
      slot.applySlow = power.level >= 4 || power.ascended;
      slot.pullStrength = 0;
      slot.ascended = power.ascended;
      slot.collapseDamage = power.level >= 5 || power.ascended ? Math.round(power.damage * 2.4) : 0;
      slot.element = 'sangue';
      slot.applyBurn = true;
      slot.applyVulnerable = false;
      slot.color = '#ef4444';
      slot.source = { kind: 'power', id: 'purgatorio' };
      this.spawnHitSparks(slot.x, slot.y, '#ef4444', 10);
    }
    soundEngine.playBloodBurst();
    return true;
  }

  private castCineraria(power: PowerInstanceState): boolean {
    const p = this.player;
    const medoProg = computeProgressiveMedoBonus(power.activationCount ?? 0);
    const dur = power.duration * p.effectDurationMult;
    p.cinerariaTimer = dur;
    p.cinerariaAmp =
      0.22 + (power.level - 1) * 0.056 + (power.ascended ? 0.22 : 0) + medoProg.cinerariaAmpBonus;

    const progBonus = power.progressiveDamageBonus ?? 0;
    const baseMistDmg = Math.max(0, power.damage - progBonus);

    const slot = this.groundHazards.find((h) => !h.active);
    if (slot) {
      slot.active = true;
      slot.kind = 'cineraria_mist';
      slot.x = p.x;
      slot.y = p.y;
      slot.radius = power.range;
      slot.damage =
        (power.level >= 3 || power.ascended ? baseMistDmg : Math.round(baseMistDmg * 0.45)) +
        progBonus;
      slot.life = dur;
      slot.maxLife = dur;
      slot.tickTimer = 0.1;
      slot.tickInterval = Math.max(
        0.38,
        Number((0.55 - Math.min(0.14, (power.activationCount ?? 0) * 0.01)).toFixed(2))
      );
      slot.applySlow = false;
      slot.pullStrength = 0;
      slot.ascended = power.ascended;
      slot.element = 'medo';
      slot.applyBurn = false;
      slot.applyVulnerable = true;
      slot.color = '#f8fafc';
      slot.source = { kind: 'power', id: 'cineraria' };
    }
    this.shockwaves.push({
      active: true,
      x: p.x,
      y: p.y,
      radius: 16,
      maxRadius: power.range,
      life: 0.36,
      maxLife: 0.36,
      color: '#f8fafc',
    });
    this.spawnFloatingText(p.x, p.y - 26, 'Névoa de Cinerária!', '#f8fafc');
    soundEngine.playDarkCast();
    return true;
  }

  // ============================================================================
  // PROJECTILES, SOULS & GROUND HAZARDS
  // ============================================================================
  private spawnProjectile(
    kind: Projectile['kind'],
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    pierceLeft: number,
    life: number,
    applySlow: boolean,
    isCrit = false,
    knockbackForce = 125,
    explosionRadius = 0,
    ricochetLeft = 0,
    homingStrength = 0,
    boomerangReturn = false,
    applyBleed = false,
    trailColor = '#38bdf8',
    spawnRiftOnHit = false,
    opts?: {
      element?: ElementId;
      applyBurn?: boolean;
      applyShock?: boolean;
      applyVulnerable?: boolean;
      applyConfused?: boolean;
      chainElectroOnHit?: boolean;
      splitDestinyOnHit?: boolean;
      source?: DamageSourceInfo;
    }
  ) {
    const slot = this.projectiles.find((pr) => !pr.active);
    if (!slot) return;

    slot.active = true;
    slot.kind = kind;
    slot.x = x;
    slot.y = y;
    slot.angle = angle;
    slot.spin = 0;
    slot.vx = Math.cos(angle) * speed;
    slot.vy = Math.sin(angle) * speed;
    slot.radius =
      kind === 'shadow_blade' || kind === 'void_scythe' || kind === 'katana_wave'
        ? 11
        : kind === 'mortar_orb' ||
            kind === 'ricochet_disk' ||
            kind === 'turret_shell' ||
            kind === 'bazooka_rocket'
          ? 9
          : kind === 'rupture_arrow' ||
              kind === 'reflected_orb' ||
              kind === 'sniper_round' ||
              kind === 'crossbow_bolt'
            ? 7
            : kind === 'flame_jet'
              ? 10
              : 6;
    slot.damage = damage;
    slot.element = opts?.element;
    slot.source = opts?.source;
    slot.pierceLeft = pierceLeft;
    slot.ricochetLeft = ricochetLeft;
    slot.homingStrength = homingStrength;
    slot.boomerangReturn = boomerangReturn;
    slot.age = 0;
    slot.life = life;
    slot.applySlow = applySlow;
    slot.applyBleed = applyBleed;
    slot.applyBurn = Boolean(opts?.applyBurn);
    slot.applyShock = Boolean(opts?.applyShock);
    slot.applyVulnerable = Boolean(opts?.applyVulnerable);
    slot.applyConfused = Boolean(opts?.applyConfused);
    slot.isCrit = isCrit;
    slot.knockbackForce = knockbackForce;
    slot.explosionRadius = explosionRadius;
    slot.trailColor = trailColor;
    slot.spawnRiftOnHit = spawnRiftOnHit;
    slot.chainElectroOnHit = Boolean(opts?.chainElectroOnHit);
    slot.splitDestinyOnHit = Boolean(opts?.splitDestinyOnHit);
    slot.hitIds.clear();
  }

  private spawnEnemyProjectile(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    color = '#84cc16',
    homingStrength = 0,
    applySlow = false,
    element?: ElementId
  ) {
    const slot = this.enemyProjectiles.find((ep) => !ep.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = Math.cos(angle) * speed;
    slot.vy = Math.sin(angle) * speed;
    slot.radius = homingStrength > 0 ? 7 : 6;
    slot.damage = damage;
    slot.life = homingStrength > 0 ? 3.5 : 2.8;
    slot.color = color;
    slot.homingStrength = homingStrength;
    slot.speed = speed;
    slot.applySlow = applySlow;
    slot.element = element;
  }

  private triggerMiniProjectilePulse(
    x: number,
    y: number,
    radius: number,
    damage: number,
    color: string,
    element?: ElementId,
    source?: DamageSourceInfo
  ) {
    this.shockwaves.push({
      active: true,
      x,
      y,
      radius: 8,
      maxRadius: radius,
      life: 0.2,
      maxLife: 0.2,
      color,
    });
    const r2 = radius * radius;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if ((e.mindControlledTimer ?? 0) > 0) continue;
      if ((e.x - x) ** 2 + (e.y - y) ** 2 <= r2 + e.radius ** 2) {
        this.damageEnemy(e, damage, 0, 0, color, false, element, { source });
      }
    }
    if (this.activeBoss && (this.activeBoss.x - x) ** 2 + (this.activeBoss.y - y) ** 2 <= (radius + this.activeBoss.radius) ** 2) {
      this.damageBoss(damage, color, false, element, { source });
    }
  }

  private handleProjectileSpecialHit(pr: Projectile, x: number, y: number) {
    if (pr.kind === 'runic_bullet') {
      const rev = this.equippedWeaponInstances.find((w) => w.id === 'runic_revolver');
      if (rev && (rev.level >= 6 || rev.ascended)) {
        this.triggerMiniProjectilePulse(x, y, 52, Math.round(pr.damage * 0.55), '#f59e0b', pr.element, pr.source);
      }
    } else if (pr.kind === 'grimoire_page') {
      const grim = this.equippedWeaponInstances.find((w) => w.id === 'wandering_grimoire');
      if (grim && (grim.level >= 6 || grim.ascended)) {
        this.triggerMiniProjectilePulse(x, y, 48, Math.round(pr.damage * 0.45), '#fbbf24', pr.element, pr.source);
      }
    } else if (pr.kind === 'turret_shot' && this.weaponMods.activeSynergies.includes('torreta_voltaica')) {
      let best: Enemy | null = null;
      let bd2 = 160 * 160;
      for (const cand of this.enemies) {
        if (pr.hitIds.has(cand.id) || cand.hp <= 0 || (cand.mindControlledTimer ?? 0) > 0) continue;
        const d2 = (cand.x - x) ** 2 + (cand.y - y) ** 2;
        if (d2 < bd2) {
          bd2 = d2;
          best = cand;
        }
      }
      if (best) {
        this.chainVisuals.push({
          x1: x,
          y1: y,
          x2: best.x,
          y2: best.y,
          life: 0.2,
          maxLife: 0.2,
          color: '#34d399',
        });
        this.damageEnemy(best, Math.round(pr.damage * 0.75), 0, 0, '#34d399', false, 'energia', {
          source: pr.source ?? { kind: 'weapon', id: 'auto_turret' },
        });
      }
    } else if (pr.kind === 'void_scythe' && pr.isCrit && this.weaponMods.activeSynergies.includes('ceifa_dos_ecos')) {
      const slot = this.homingSouls.find((s) => !s.active);
      if (slot) {
        slot.active = true;
        slot.kind = 'echo';
        slot.x = x;
        slot.y = y;
        slot.vx = Math.cos(pr.angle + 0.5) * 260;
        slot.vy = Math.sin(pr.angle + 0.5) * 260;
        slot.damage = Math.round(pr.damage * 0.65);
        slot.speed = 290;
        slot.life = 2.2;
        slot.pierceLeft = 1;
        slot.color = '#f8fafc';
        slot.source = pr.source;
        slot.hitIds.clear();
      }
    }

    if (pr.chainElectroOnHit) {
      let best: Enemy | null = null;
      let bd2 = 165 * 165;
      for (const cand of this.enemies) {
        if (pr.hitIds.has(cand.id) || cand.hp <= 0 || (cand.mindControlledTimer ?? 0) > 0) continue;
        const d2 = (cand.x - x) ** 2 + (cand.y - y) ** 2;
        if (d2 < bd2) {
          bd2 = d2;
          best = cand;
        }
      }
      if (best) {
        best.shockTimer = Math.max(best.shockTimer, 2.4);
        best.shockTickTimer = 0.6;
        best.shockDamage = Math.max(6, Math.round(pr.damage * 0.25));
        best.shockSource = pr.source;
        this.chainVisuals.push({
          x1: x,
          y1: y,
          x2: best.x,
          y2: best.y,
          life: 0.22,
          maxLife: 0.22,
          color: '#22d3ee',
        });
        this.damageEnemy(best, Math.round(pr.damage * 0.7), 0, 0, '#22d3ee', false, 'energia', {
          source: pr.source,
        });
      }
    }

    if (pr.splitDestinyOnHit && (pr.isCrit || this.weaponMods.activeSynergies.includes('virote_destino'))) {
      for (const delta of [-0.35, 0.35]) {
        this.spawnProjectile(
          'luck_bolt',
          x,
          y,
          pr.angle + delta,
          440,
          Math.max(10, Math.round(pr.damage * 0.45)),
          1,
          0.6,
          false,
          false,
          65,
          0,
          0,
          5.5,
          false,
          true,
          '#94a3b8',
          false,
          { element: pr.element, source: pr.source }
        );
      }
    }

    if (pr.spawnRiftOnHit && (pr.isCrit || this.equippedWeaponInstances.some((w) => w.id === 'rupture_bow' && w.ascended))) {
      const slot = this.groundHazards.find((h) => !h.active);
      if (slot) {
        slot.active = true;
        slot.kind = 'dimensional_rift';
        slot.x = x;
        slot.y = y;
        slot.radius = 38;
        slot.damage = Math.max(8, Math.round(pr.damage * 0.4));
        slot.life = 1.8;
        slot.maxLife = 1.8;
        slot.tickTimer = 0.1;
        slot.tickInterval = 0.45;
        slot.applySlow = true;
        slot.pullStrength = 0;
        slot.angle = pr.angle;
        slot.element = 'conhecimento';
        slot.applyBurn = false;
        slot.applyVulnerable = false;
        slot.color = '#fb7185';
        slot.source = pr.source;
      }
    }
  }

  private updateProjectiles(dt: number) {
    const p = this.player;
    for (const pr of this.projectiles) {
      if (!pr.active) continue;
      const prevAge = pr.age;
      pr.age += dt;
      pr.life -= dt;

      if (pr.boomerangReturn) {
        if (prevAge < 0.42 && pr.age >= 0.42) {
          pr.hitIds.clear();
        }
        if (pr.age > 0.36) {
          const toPlayerAngle = Math.atan2(p.y - pr.y, p.x - pr.x);
          const curAngle = Math.atan2(pr.vy, pr.vx);
          let diff = toPlayerAngle - curAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const turn = Math.max(-5.8 * dt, Math.min(5.8 * dt, diff));
          const speed = Math.max(300, Math.hypot(pr.vx, pr.vy));
          const nextAng = curAngle + turn;
          pr.vx = Math.cos(nextAng) * speed;
          pr.vy = Math.sin(nextAng) * speed;
          pr.angle = nextAng;
          if (pr.age > 0.7 && (p.x - pr.x) ** 2 + (p.y - pr.y) ** 2 <= 24 * 24) {
            pr.active = false;
            pr.hitIds.clear();
            continue;
          }
        }
      } else if (pr.homingStrength > 0) {
        let targetX = 0;
        let targetY = 0;
        let bestD2 = 380 * 380;
        let found = false;
        for (const e of this.enemies) {
          if (pr.hitIds.has(e.id) || (e.mindControlledTimer ?? 0) > 0) continue;
          const d2 = (e.x - pr.x) ** 2 + (e.y - pr.y) ** 2;
          if (d2 < bestD2) {
            bestD2 = d2;
            targetX = e.x;
            targetY = e.y;
            found = true;
          }
        }
        if (this.activeBoss && !pr.hitIds.has(-999)) {
          const d2 = (this.activeBoss.x - pr.x) ** 2 + (this.activeBoss.y - pr.y) ** 2;
          if (d2 < bestD2) {
            targetX = this.activeBoss.x;
            targetY = this.activeBoss.y;
            found = true;
          }
        }
        if (found) {
          const desired = Math.atan2(targetY - pr.y, targetX - pr.x);
          const cur = Math.atan2(pr.vy, pr.vx);
          let diff = desired - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const maxTurn = pr.homingStrength * dt;
          const nextAng = cur + Math.max(-maxTurn, Math.min(maxTurn, diff));
          const spd = Math.hypot(pr.vx, pr.vy);
          pr.vx = Math.cos(nextAng) * spd;
          pr.vy = Math.sin(nextAng) * spd;
          pr.angle = nextAng;
        }
      }

      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (
        pr.kind === 'shadow_blade' ||
        pr.kind === 'void_scythe' ||
        pr.kind === 'ricochet_disk'
      ) {
        pr.spin += dt * 16;
        if (Math.random() < 0.38) {
          this.spawnParticle(pr.x, pr.y, 0, 0, pr.trailColor, 0.16, 3);
        }
      } else if (
        (pr.kind === 'mortar_orb' ||
          pr.kind === 'homing_dart' ||
          pr.kind === 'runic_bullet' ||
          pr.kind === 'crystal_shard' ||
          pr.kind === 'rupture_arrow' ||
          pr.kind === 'grimoire_page' ||
          pr.kind === 'reflected_orb' ||
          pr.kind === 'turret_shell' ||
          pr.kind === 'katana_wave' ||
          pr.kind === 'compound_arrow' ||
          pr.kind === 'crossbow_bolt' ||
          pr.kind === 'tactical_bullet' ||
          pr.kind === 'sniper_round' ||
          pr.kind === 'flame_jet' ||
          pr.kind === 'bazooka_rocket' ||
          pr.kind === 'luck_bolt') &&
        Math.random() < 0.38
      ) {
        this.spawnParticle(pr.x, pr.y, 0, 0, pr.trailColor, 0.18, 2.8);
      }

      if (
        pr.life <= 0 ||
        pr.x < WORLD_MARGIN ||
        pr.x > WORLD_SIZE - WORLD_MARGIN ||
        pr.y < WORLD_MARGIN ||
        pr.y > WORLD_SIZE - WORLD_MARGIN
      ) {
        pr.active = false;
        pr.hitIds.clear();
        continue;
      }

      let hitWall = false;
      for (const obs of this.world.obstacles) {
        const dx = pr.x - obs.x;
        const dy = pr.y - obs.y;
        const minR = obs.radius + 4;
        if (dx * dx + dy * dy <= minR * minR) {
          this.spawnHitSparks(pr.x, pr.y, pr.trailColor, 4);
          if (pr.ricochetLeft > 0 && pr.explosionRadius === 0) {
            const dist = Math.max(1, Math.hypot(dx, dy));
            const nx = dx / dist;
            const ny = dy / dist;
            const dot = pr.vx * nx + pr.vy * ny;
            pr.vx -= 2 * dot * nx;
            pr.vy -= 2 * dot * ny;
            pr.angle = Math.atan2(pr.vy, pr.vx);
            pr.x = obs.x + nx * (minR + 2);
            pr.y = obs.y + ny * (minR + 2);
            pr.ricochetLeft -= 1;
          } else {
            hitWall = true;
          }
          break;
        }
      }
      if (hitWall) {
        if (pr.explosionRadius > 0) {
          this.detonateMortar(pr.x, pr.y, pr.explosionRadius, pr.damage, pr.isCrit, pr.element, pr.applyBurn, pr.source);
        }
        pr.active = false;
        continue;
      }

      let consumed = false;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (pr.hitIds.has(e.id) || (e.mindControlledTimer ?? 0) > 0) continue;

        const dx = e.x - pr.x;
        const dy = e.y - pr.y;
        const hitDist = e.radius + pr.radius;
        if (dx * dx + dy * dy <= hitDist * hitDist) {
          pr.hitIds.add(e.id);
          if (pr.applySlow) {
            e.slowTimer = Math.max(e.slowTimer, 1.4);
          }
          if (pr.applyBleed) {
            e.bleedTimer = 2.6;
            e.bleedTickTimer = 0.6;
            e.bleedDamage = Math.max(5, Math.round(pr.damage * 0.22));
            e.bleedSource = pr.source;
          }
          if (pr.applyBurn) {
            e.burnTimer = Math.max(e.burnTimer, 3.0);
            e.burnTickTimer = Math.min(e.burnTickTimer || 0.65, 0.65);
            e.burnDamage = Math.max(5, Math.round(pr.damage * 0.24));
            e.burnSource = pr.source;
          }
          if (pr.applyShock) {
            e.shockTimer = Math.max(e.shockTimer, 2.5);
            e.shockTickTimer = Math.min(e.shockTickTimer || 0.6, 0.6);
            e.shockDamage = Math.max(5, Math.round(pr.damage * 0.24));
            e.shockSource = pr.source;
          }
          if (pr.applyVulnerable) {
            e.vulnerableTimer = Math.max(e.vulnerableTimer, 2.8);
          }
          if (pr.applyConfused) {
            e.confusedTimer = Math.max(e.confusedTimer, 1.8);
          }

          if (pr.explosionRadius > 0) {
            this.detonateMortar(pr.x, pr.y, pr.explosionRadius, pr.damage, pr.isCrit, pr.element, pr.applyBurn, pr.source);
            pr.active = false;
            consumed = true;
            break;
          }

          const spd = Math.max(1, Math.hypot(pr.vx, pr.vy));
          const color = pr.isCrit ? '#fde047' : pr.trailColor;
          if (
            pr.kind === 'runic_bullet' &&
            e.vitalRuptureTimer > 0 &&
            this.weaponMods.activeSynergies.includes('calibre_hemorragico')
          ) {
            e.vitalRuptureStoredDmg += Math.round(pr.damage * 0.45);
          }
          this.damageEnemy(
            e,
            pr.damage,
            (pr.vx / spd) * pr.knockbackForce,
            (pr.vy / spd) * pr.knockbackForce,
            color,
            pr.isCrit,
            pr.element,
            { source: pr.source }
          );
          this.handleProjectileSpecialHit(pr, pr.x, pr.y);

          if (pr.ricochetLeft > 0) {
            pr.ricochetLeft -= 1;
            let nextTarget: { x: number; y: number } | null = null;
            let bestD2 = 285 * 285;
            for (const cand of this.enemies) {
              if (pr.hitIds.has(cand.id) || cand.hp <= 0 || (cand.mindControlledTimer ?? 0) > 0) continue;
              const cd2 = (cand.x - pr.x) ** 2 + (cand.y - pr.y) ** 2;
              if (cd2 < bestD2) {
                bestD2 = cd2;
                nextTarget = cand;
              }
            }
            if (!nextTarget && this.activeBoss && !pr.hitIds.has(-999)) {
              const bd2 = (this.activeBoss.x - pr.x) ** 2 + (this.activeBoss.y - pr.y) ** 2;
              if (bd2 < bestD2) nextTarget = this.activeBoss;
            }
            if (nextTarget) {
              const bounceAng = Math.atan2(nextTarget.y - pr.y, nextTarget.x - pr.x);
              pr.vx = Math.cos(bounceAng) * spd;
              pr.vy = Math.sin(bounceAng) * spd;
              pr.angle = bounceAng;
            }
            consumed = true;
            break;
          } else if (pr.pierceLeft > 0) {
            pr.pierceLeft -= 1;
          } else {
            pr.active = false;
            pr.hitIds.clear();
            consumed = true;
            break;
          }
        }
      }

      if (!consumed && pr.active && this.activeBoss && !pr.hitIds.has(-999)) {
        const b = this.activeBoss;
        const dx = b.x - pr.x;
        const dy = b.y - pr.y;
        const hitDist = b.radius + pr.radius;
        if (dx * dx + dy * dy <= hitDist * hitDist) {
          pr.hitIds.add(-999);
          if (pr.applySlow) b.slowTimer = Math.max(b.slowTimer, 1.0);
          if (pr.applyBleed) {
            b.bleedTimer = 2.6;
            b.bleedTickTimer = 0.6;
            b.bleedDamage = Math.max(5, Math.round(pr.damage * 0.22));
            b.bleedSource = pr.source;
          }
          if (pr.applyBurn) {
            b.burnTimer = Math.max(b.burnTimer, 3.0);
            b.burnTickTimer = Math.min(b.burnTickTimer || 0.65, 0.65);
            b.burnDamage = Math.max(6, Math.round(pr.damage * 0.22));
            b.burnSource = pr.source;
          }
          if (pr.applyShock) {
            b.shockTimer = Math.max(b.shockTimer, 2.5);
            b.shockTickTimer = Math.min(b.shockTickTimer || 0.6, 0.6);
            b.shockDamage = Math.max(6, Math.round(pr.damage * 0.22));
            b.shockSource = pr.source;
          }
          if (pr.applyVulnerable) {
            b.vulnerableTimer = Math.max(b.vulnerableTimer, 2.2);
          }
          if (pr.applyConfused) {
            b.confusedTimer = Math.max(b.confusedTimer, 1.2);
          }
          if (pr.explosionRadius > 0) {
            this.detonateMortar(pr.x, pr.y, pr.explosionRadius, pr.damage, pr.isCrit, pr.element, pr.applyBurn, pr.source);
            pr.active = false;
          } else {
            this.damageBoss(pr.damage, pr.isCrit ? '#fde047' : pr.trailColor, pr.isCrit, pr.element, {
              source: pr.source,
            });
            this.handleProjectileSpecialHit(pr, pr.x, pr.y);
            if (pr.ricochetLeft > 0) {
              pr.ricochetLeft -= 1;
              const spd = Math.max(1, Math.hypot(pr.vx, pr.vy));
              let nextE: Enemy | null = null;
              let bestD2 = 285 * 285;
              for (const cand of this.enemies) {
                if (pr.hitIds.has(cand.id) || cand.hp <= 0 || (cand.mindControlledTimer ?? 0) > 0) continue;
                const cd2 = (cand.x - pr.x) ** 2 + (cand.y - pr.y) ** 2;
                if (cd2 < bestD2) {
                  bestD2 = cd2;
                  nextE = cand;
                }
              }
              if (nextE) {
                const ang = Math.atan2(nextE.y - pr.y, nextE.x - pr.x);
                pr.vx = Math.cos(ang) * spd;
                pr.vy = Math.sin(ang) * spd;
                pr.angle = ang;
              }
            } else if (pr.pierceLeft > 0) {
              pr.pierceLeft -= 1;
            } else {
              pr.active = false;
            }
          }
        }
      }
    }
  }

  private detonateMortar(
    x: number,
    y: number,
    radius: number,
    damage: number,
    isCrit: boolean,
    element?: ElementId,
    applyBurn = false,
    source?: DamageSourceInfo
  ) {
    this.shockwaves.push({
      active: true,
      x,
      y,
      radius: 10,
      maxRadius: radius,
      life: 0.28,
      maxLife: 0.28,
      color: applyBurn ? '#f97316' : '#f59e0b',
    });
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const spd = 90 + Math.random() * 110;
      this.spawnParticle(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        i % 2 === 0 ? '#fbbf24' : '#ea580c',
        0.28,
        3.5
      );
    }

    const r2 = radius * radius;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if ((e.mindControlledTimer ?? 0) > 0) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= r2 + e.radius * e.radius) {
        if (applyBurn) {
          e.burnTimer = Math.max(e.burnTimer, 3.0);
          e.burnTickTimer = Math.min(e.burnTickTimer || 0.65, 0.65);
          e.burnDamage = Math.max(6, Math.round(damage * 0.22));
          e.burnSource = source;
        }
        const dist = Math.max(1, Math.sqrt(d2));
        this.damageEnemy(
          e,
          damage,
          (dx / dist) * 185,
          (dy / dist) * 185,
          isCrit ? '#fde047' : '#fbbf24',
          isCrit,
          element,
          { source }
        );
      }
    }

    if (this.activeBoss) {
      const b = this.activeBoss;
      if ((b.x - x) ** 2 + (b.y - y) ** 2 <= (radius + b.radius) ** 2) {
        if (applyBurn) {
          b.burnTimer = Math.max(b.burnTimer, 3.0);
          b.burnTickTimer = Math.min(b.burnTickTimer || 0.65, 0.65);
          b.burnDamage = Math.max(6, Math.round(damage * 0.2));
          b.burnSource = source;
        }
        this.damageBoss(damage, isCrit ? '#fde047' : '#fbbf24', isCrit, element, { source });
      }
    }

    if (applyBurn && radius >= 95) {
      const slot = this.groundHazards.find((h) => !h.active);
      if (slot) {
        slot.active = true;
        slot.kind = 'flame_pool';
        slot.x = x;
        slot.y = y;
        slot.radius = Math.round(radius * 0.58);
        slot.damage = Math.max(8, Math.round(damage * 0.28));
        slot.life = 2.5;
        slot.maxLife = 2.5;
        slot.tickTimer = 0.2;
        slot.tickInterval = 0.48;
        slot.applySlow = false;
        slot.pullStrength = 0;
        slot.element = 'sangue';
        slot.applyBurn = true;
        slot.applyVulnerable = false;
        slot.color = '#f97316';
        slot.source = source;
      }
    }

    this.addShake(0.12, 3);
    soundEngine.playBloodBurst();
  }

  private updateEnemyProjectiles(dt: number) {
    const p = this.player;
    const reflPower = this.activePowers.abyssal_reflection;
    for (const ep of this.enemyProjectiles) {
      if (!ep.active) continue;

      let timeScale = 1;
      for (const h of this.groundHazards) {
        if (!h.active || (h.kind !== 'time_dilation' && h.kind !== 'entropy_field')) continue;
        if ((ep.x - h.x) ** 2 + (ep.y - h.y) ** 2 <= h.radius * h.radius) {
          const baseScale =
            h.kind === 'entropy_field'
              ? h.ascended
                ? 0.2
                : h.applySlow
                  ? 0.28
                  : 0.48
              : h.ascended
                ? 0.16
                : 0.36;
          timeScale = p.element === 'morte' ? Number((baseScale * 0.85).toFixed(2)) : baseScale;
          break;
        }
      }

      if (ep.homingStrength && ep.homingStrength > 0 && ep.speed) {
        const desired = Math.atan2(p.y - ep.y, p.x - ep.x);
        const cur = Math.atan2(ep.vy, ep.vx);
        let diff = desired - cur;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const turn = ep.homingStrength * dt * timeScale;
        const next = cur + Math.max(-turn, Math.min(turn, diff));
        ep.vx = Math.cos(next) * ep.speed;
        ep.vy = Math.sin(next) * ep.speed;
      }
      ep.x += ep.vx * dt * timeScale;
      ep.y += ep.vy * dt * timeScale;
      ep.life -= dt;

      if (
        ep.life <= 0 ||
        ep.x < WORLD_MARGIN ||
        ep.x > WORLD_SIZE - WORLD_MARGIN ||
        ep.y < WORLD_MARGIN ||
        ep.y > WORLD_SIZE - WORLD_MARGIN
      ) {
        ep.active = false;
        continue;
      }

      // Abyssal Reflection barrier reflects enemy projectiles into homing player orbs!
      if (this.reflectionBarrierTimer > 0 && reflPower) {
        const dx = ep.x - p.x;
        const dy = ep.y - p.y;
        if (dx * dx + dy * dy <= this.reflectionBarrierRadius ** 2) {
          ep.active = false;
          const outAng = Math.atan2(dy, dx);
          const reflDmg = Math.round(
            Math.max(ep.damage * 2, reflPower.damage) * (reflPower.ascended ? 2.6 : 1.45)
          );
          const count = reflPower.ascended ? 2 : 1;
          for (let r = 0; r < count; r++) {
            this.spawnProjectile(
              'reflected_orb',
              ep.x,
              ep.y,
              outAng + (r - (count - 1) / 2) * 0.28,
              420,
              reflDmg,
              1,
              1.65,
              true,
              reflPower.ascended,
              130,
              0,
              reflPower.ascended ? 2 : 1,
              7.2,
              false,
              false,
              '#2dd4bf',
              false,
              {
                element: POWER_CATALOG.abyssal_reflection.element,
                source: { kind: 'power', id: 'abyssal_reflection' },
              }
            );
          }
          this.spawnHitSparks(ep.x, ep.y, '#2dd4bf', 6);
          if (this.reflectionEchoBurst) {
            this.triggerMiniProjectilePulse(
              ep.x,
              ep.y,
              58,
              Math.round(reflPower.damage * 0.8),
              '#2dd4bf',
              POWER_CATALOG.abyssal_reflection.element,
              { kind: 'power', id: 'abyssal_reflection' }
            );
          }
          continue;
        }
      }

      let blocked = false;
      for (const obs of this.world.obstacles) {
        const dx = ep.x - obs.x;
        const dy = ep.y - obs.y;
        if (dx * dx + dy * dy <= (obs.radius + 4) * (obs.radius + 4)) {
          blocked = true;
          this.spawnHitSparks(ep.x, ep.y, ep.color, 4);
          break;
        }
      }
      if (blocked) {
        ep.active = false;
        continue;
      }

      const pdx = p.x - ep.x;
      const pdy = p.y - ep.y;
      const hitDist = p.radius + ep.radius;
      if (pdx * pdx + pdy * pdy <= hitDist * hitDist) {
        ep.active = false;
        if (p.invulnTimer <= 0) {
          this.damagePlayer(ep.damage, ep.x, ep.y, true, ep.element);
        }
      }
    }
  }

  private updateHomingSouls(dt: number) {
    for (const soul of this.homingSouls) {
      if (!soul.active) continue;
      soul.life -= dt;
      if (soul.life <= 0) {
        soul.active = false;
        soul.hitIds.clear();
        continue;
      }

      let targetX = 0;
      let targetY = 0;
      let bestDistSq = 480 * 480;
      let hasTarget = false;
      for (const e of this.enemies) {
        if (soul.hitIds.has(e.id) || (e.mindControlledTimer ?? 0) > 0) continue;
        const d2 = (e.x - soul.x) ** 2 + (e.y - soul.y) ** 2;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          targetX = e.x;
          targetY = e.y;
          hasTarget = true;
        }
      }
      if (this.activeBoss && !soul.hitIds.has(-999)) {
        const d2 = (this.activeBoss.x - soul.x) ** 2 + (this.activeBoss.y - soul.y) ** 2;
        if (d2 < bestDistSq) {
          targetX = this.activeBoss.x;
          targetY = this.activeBoss.y;
          hasTarget = true;
        }
      }

      if (hasTarget) {
        const desiredAngle = Math.atan2(targetY - soul.y, targetX - soul.x);
        const curAngle = Math.atan2(soul.vy, soul.vx);
        let diff = desiredAngle - curAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = (soul.kind === 'echo' ? 8.8 : 7.5) * dt;
        const nextAngle = curAngle + Math.max(-maxTurn, Math.min(maxTurn, diff));
        soul.vx = Math.cos(nextAngle) * soul.speed;
        soul.vy = Math.sin(nextAngle) * soul.speed;
      }

      soul.x += soul.vx * dt;
      soul.y += soul.vy * dt;

      if (Math.random() < 0.35) {
        this.spawnParticle(soul.x, soul.y, 0, 0, soul.color, 0.2, 2.5);
      }

      let hit = false;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (soul.hitIds.has(e.id) || (e.mindControlledTimer ?? 0) > 0) continue;
        const dx = e.x - soul.x;
        const dy = e.y - soul.y;
        const hitDist = e.radius + 10;
        if (dx * dx + dy * dy <= hitDist * hitDist) {
          soul.hitIds.add(e.id);
          this.damageEnemy(e, soul.damage, 0, 0, soul.color, false, soul.element, {
            source: soul.source,
          });
          if (soul.pierceLeft > 0) {
            soul.pierceLeft -= 1;
          } else {
            soul.active = false;
            hit = true;
            break;
          }
        }
      }

      if (!hit && soul.active && this.activeBoss && !soul.hitIds.has(-999)) {
        const b = this.activeBoss;
        if ((b.x - soul.x) ** 2 + (b.y - soul.y) ** 2 <= (b.radius + 10) ** 2) {
          soul.hitIds.add(-999);
          this.damageBoss(soul.damage, soul.color, false, soul.element, { source: soul.source });
          if (soul.pierceLeft > 0) {
            soul.pierceLeft -= 1;
          } else {
            soul.active = false;
          }
        }
      }
    }
  }

  private updateGroundHazards(dt: number) {
    const p = this.player;
    for (const h of this.groundHazards) {
      if (!h.active) continue;
      h.life -= dt;

      if (h.kind === 'boss_aoe') {
        if (h.life <= 0) {
          h.active = false;
          h.source = undefined;
          this.shockwaves.push({
            active: true,
            x: h.x,
            y: h.y,
            radius: 10,
            maxRadius: h.radius,
            life: 0.28,
            maxLife: 0.28,
            color: h.color ?? '#f43f5e',
          });
          this.spawnHitSparks(h.x, h.y, h.color ?? '#fb7185', 14);
          soundEngine.playExplosion();
          const hitDist = h.radius + p.radius - 4;
          if ((p.x - h.x) ** 2 + (p.y - h.y) ** 2 <= hitDist * hitDist && p.invulnTimer <= 0) {
            this.damagePlayer(h.damage, h.x, h.y, false, h.element);
          }
        }
        continue;
      }

      if (h.kind === 'boss_trap') {
        if (h.life <= 0) {
          h.active = false;
          h.source = undefined;
          continue;
        }
        h.tickTimer -= dt;
        if (h.tickTimer <= 0) {
          h.tickTimer = h.tickInterval;
          const hitDist = h.radius + p.radius - 4;
          if ((p.x - h.x) ** 2 + (p.y - h.y) ** 2 <= hitDist * hitDist && p.invulnTimer <= 0) {
            this.damagePlayer(h.damage, h.x, h.y, false, h.element);
          }
        }
        continue;
      }

      if (h.kind === 'volcanic_vent') {
        if (h.life <= 0) {
          h.active = false;
          h.source = undefined;
          this.shockwaves.push({
            active: true,
            x: h.x,
            y: h.y,
            radius: 12,
            maxRadius: h.radius,
            life: 0.3,
            maxLife: 0.3,
            color: '#f97316',
          });
          this.spawnHitSparks(h.x, h.y, '#fbbf24', 12);
          soundEngine.playExplosion();
          const hitDist = h.radius + p.radius - 4;
          if ((p.x - h.x) ** 2 + (p.y - h.y) ** 2 <= hitDist * hitDist && p.invulnTimer <= 0) {
            this.damagePlayer(h.damage, h.x, h.y, false, 'sangue');
          }
          for (let i = this.enemies.length - 1; i >= 0; i--) {
            const e = this.enemies[i];
            if ((e.x - h.x) ** 2 + (e.y - h.y) ** 2 <= (h.radius + e.radius) ** 2) {
              this.damageEnemy(e, Math.round(h.damage * 1.15), 0, 0, '#fb923c', false, 'sangue');
            }
          }
        }
        continue;
      }

      if (h.kind === 'cursed_zone') {
        if (h.life <= 0) {
          h.active = false;
          h.source = undefined;
        }
        continue;
      }

      if (h.life <= 0) {
        // Ascended Singularidade do Colapso detonation on gravity_field expiry
        if (h.kind === 'gravity_field' && h.collapseDamage && h.collapseDamage > 0) {
          const blastR = Math.round(h.radius * 1.2);
          this.shockwaves.push({
            active: true,
            x: h.x,
            y: h.y,
            radius: 16,
            maxRadius: blastR,
            life: 0.42,
            maxLife: 0.42,
            color: '#a5b4fc',
          });
          this.addShake(0.22, 5.5);
          soundEngine.playExplosion();
          for (let i = this.enemies.length - 1; i >= 0; i--) {
            const e = this.enemies[i];
            if ((e.mindControlledTimer ?? 0) > 0) continue;
            if ((e.x - h.x) ** 2 + (e.y - h.y) ** 2 <= (blastR + e.radius) ** 2) {
              this.damageEnemy(e, h.collapseDamage, 0, 0, '#a5b4fc', true, 'morte', {
                source: h.source ?? { kind: 'power', id: 'gravity_field' },
              });
            }
          }
          if (this.activeBoss && (this.activeBoss.x - h.x) ** 2 + (this.activeBoss.y - h.y) ** 2 <= (blastR + this.activeBoss.radius) ** 2) {
            this.damageBoss(h.collapseDamage, '#a5b4fc', true, 'morte', {
              source: h.source ?? { kind: 'power', id: 'gravity_field' },
            });
          }
        } else if (h.kind === 'purgatorio_zone' && h.collapseDamage && h.collapseDamage > 0) {
          const blastR = Math.round(h.radius * 1.15);
          this.shockwaves.push({
            active: true,
            x: h.x,
            y: h.y,
            radius: 14,
            maxRadius: blastR,
            life: 0.36,
            maxLife: 0.36,
            color: '#ef4444',
          });
          this.addShake(0.18, 4.5);
          soundEngine.playBloodBurst();
          for (let i = this.enemies.length - 1; i >= 0; i--) {
            const e = this.enemies[i];
            if ((e.mindControlledTimer ?? 0) > 0) continue;
            if ((e.x - h.x) ** 2 + (e.y - h.y) ** 2 <= (blastR + e.radius) ** 2) {
              e.burnTimer = Math.max(e.burnTimer, 3.0);
              e.burnTickTimer = Math.min(e.burnTickTimer || 0.65, 0.65);
              e.burnDamage = Math.max(6, Math.round(h.collapseDamage * 0.2));
              e.burnSource = h.source ?? { kind: 'power', id: 'purgatorio' };
              this.damageEnemy(e, h.collapseDamage, 0, 0, '#ef4444', true, 'sangue', {
                source: h.source ?? { kind: 'power', id: 'purgatorio' },
              });
            }
          }
          if (this.activeBoss && (this.activeBoss.x - h.x) ** 2 + (this.activeBoss.y - h.y) ** 2 <= (blastR + this.activeBoss.radius) ** 2) {
            this.damageBoss(h.collapseDamage, '#ef4444', true, 'sangue', {
              source: h.source ?? { kind: 'power', id: 'purgatorio' },
            });
          }
        }
        h.active = false;
        h.source = undefined;
        continue;
      }

      if ((h.kind === 'gravity_field' || h.kind === 'dimensional_rift') && h.pullStrength > 0) {
        const pullR2 = (h.radius * 1.25) ** 2;
        for (const e of this.enemies) {
          if ((e.mindControlledTimer ?? 0) > 0) continue;
          const dx = h.x - e.x;
          const dy = h.y - e.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 16 && d2 <= pullR2) {
            const dist = Math.sqrt(d2);
            const resist = e.kind === 'brute' || e.kind === 'abyssal' ? 0.45 : 1;
            e.x += (dx / dist) * h.pullStrength * resist * dt;
            e.y += (dy / dist) * h.pullStrength * resist * dt;
          }
        }
      }

      h.tickTimer -= dt;
      if (h.tickTimer <= 0) {
        h.tickTimer = h.tickInterval;
        const r2 = h.radius * h.radius;
        const dmgColor =
          h.color ??
          (h.kind === 'gravity_field'
            ? '#818cf8'
            : h.kind === 'time_dilation'
              ? '#60a5fa'
              : h.kind === 'spectral_trail'
                ? '#34d399'
                : h.kind === 'dimensional_rift'
                  ? '#f8fafc'
                  : h.kind === 'purgatorio_zone'
                    ? '#ef4444'
                    : h.kind === 'cineraria_mist'
                      ? '#f8fafc'
                      : h.kind === 'flame_pool'
                        ? '#f97316'
                        : h.kind === 'entropy_field'
                          ? '#94a3b8'
                          : '#94a3b8');

        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          if ((e.mindControlledTimer ?? 0) > 0) continue;
          const dx = e.x - h.x;
          const dy = e.y - h.y;
          if (dx * dx + dy * dy <= r2 + e.radius * e.radius) {
            if (h.applySlow) {
              e.slowTimer = Math.max(e.slowTimer, 0.8);
            }
            if (h.applyBurn) {
              e.burnTimer = Math.max(e.burnTimer, 2.6);
              e.burnTickTimer = Math.min(e.burnTickTimer || 0.65, 0.65);
              e.burnDamage = Math.max(5, Math.round(Math.max(12, h.damage) * 0.28));
              e.burnSource = h.source;
            }
            if (h.applyVulnerable) {
              e.vulnerableTimer = Math.max(e.vulnerableTimer, 1.6);
            }
            if (
              (h.kind === 'dimensional_rift' && h.ascended) ||
              h.kind === 'purgatorio_zone'
            ) {
              e.bleedTimer = Math.max(e.bleedTimer, 2.0);
              e.bleedTickTimer = Math.min(e.bleedTickTimer || 0.6, 0.6);
              e.bleedDamage = Math.max(6, Math.round(h.damage * 0.25));
              e.bleedSource = h.source;
            }
            if (h.damage > 0) {
              this.damageEnemy(e, h.damage, 0, 0, dmgColor, false, h.element, {
                source: h.source,
              });
            }
          }
        }
        if (this.activeBoss && h.damage > 0) {
          const b = this.activeBoss;
          if ((b.x - h.x) ** 2 + (b.y - h.y) ** 2 <= (h.radius + b.radius) ** 2) {
            if (h.applyBurn) {
              b.burnTimer = Math.max(b.burnTimer, 2.6);
              b.burnTickTimer = Math.min(b.burnTickTimer || 0.65, 0.65);
              b.burnDamage = Math.max(6, Math.round(h.damage * 0.25));
              b.burnSource = h.source;
            }
            if (h.applyVulnerable) {
              b.vulnerableTimer = Math.max(b.vulnerableTimer, 1.4);
            }
            this.damageBoss(h.damage, dmgColor, false, h.element, { source: h.source });
          }
        }
      }
    }
  }

  private updateBossTelegraphsAndBeams(dt: number) {
    const p = this.player;
    for (const bt of this.bossTelegraphs) {
      if (!bt.active) continue;
      bt.life -= dt;
      if (bt.life <= 0) {
        bt.active = false;
      }
    }

    for (const beam of this.bossBeams) {
      if (!beam.active) continue;
      beam.life -= dt;
      if (beam.life <= 0) {
        beam.active = false;
        continue;
      }
      if (this.activeBoss) {
        beam.x = this.activeBoss.x;
        beam.y = this.activeBoss.y;
      }
      beam.tickTimer -= dt;
      if (beam.tickTimer <= 0) {
        beam.tickTimer = 0.24;
        // Distance from player to beam line segment
        const bx2 = beam.x + Math.cos(beam.angle) * beam.length;
        const by2 = beam.y + Math.sin(beam.angle) * beam.length;
        const segX = bx2 - beam.x;
        const segY = by2 - beam.y;
        const segLenSq = segX * segX + segY * segY;
        const t = Math.max(
          0,
          Math.min(1, ((p.x - beam.x) * segX + (p.y - beam.y) * segY) / Math.max(1, segLenSq))
        );
        const projX = beam.x + segX * t;
        const projY = beam.y + segY * t;
        const dist = Math.hypot(p.x - projX, p.y - projY);
        if (dist <= beam.width * 0.5 + p.radius - 2 && p.invulnTimer <= 0) {
          this.damagePlayer(beam.damage, beam.x, beam.y, true, beam.element);
        }
      }
    }
  }

  // ============================================================================
  // PLAYABLE SANCTUARY LOBBY, MINIGAMES, REGION HAZARDS & WORLD EVENTS
  // ============================================================================
  private updateLobbyFreeWalk(dt: number) {
    const p = this.player;
    let moveX = this.joyX;
    let moveY = this.joyY;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveY += 1;

    const len = Math.hypot(moveX, moveY);
    if (len > 1) {
      moveX /= len;
      moveY /= len;
    } else if (len > 0.08 && Math.hypot(this.joyX, this.joyY) === 0) {
      moveX /= len;
      moveY /= len;
    }

    if (Math.abs(moveX) > 0.05) {
      p.facing = moveX >= 0 ? 1 : -1;
    }

    const walkSpeed = Math.max(175, p.speed);
    p.vx = moveX * walkSpeed;
    p.vy = moveY * walkSpeed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    p.x = Math.max(SANCTUARY_BOUNDS.minX, Math.min(SANCTUARY_BOUNDS.maxX, p.x));
    p.y = Math.max(SANCTUARY_BOUNDS.minY, Math.min(SANCTUARY_BOUNDS.maxY, p.y));

    const speedMag = Math.hypot(p.vx, p.vy);
    if (speedMag > 15) {
      p.walkTimer += dt * (speedMag / walkSpeed);
      if (p.walkTimer >= 0.16) {
        p.walkTimer = 0;
        p.walkFrame = p.walkFrame === 0 ? 1 : 0;
      }
    } else {
      p.walkTimer = 0;
    }

    this.updateEffects(dt);
    this.updateCamera(dt);

    const near = findNearestLobbyStation(p.x, p.y);
    this.nearLobbyStation = near
      ? {
          id: near.id,
          title: near.title,
          subtitle: near.subtitle,
          actionLabel: near.actionLabel,
          accentColor: near.accentColor,
        }
      : null;
  }

  private spawnMinigameDummy(slotIdx: number) {
    const cx = WORLD_SIZE / 2;
    const cy = WORLD_SIZE / 2;
    const ang = (slotIdx / 4) * Math.PI * 2 + Math.random() * 0.45;
    const dist = 125 + Math.random() * 95;
    const x = Math.max(SANCTUARY_BOUNDS.minX + 32, Math.min(SANCTUARY_BOUNDS.maxX - 32, cx + Math.cos(ang) * dist));
    const y = Math.max(SANCTUARY_BOUNDS.minY + 32, Math.min(SANCTUARY_BOUNDS.maxY - 32, cy + Math.sin(ang) * dist));

    const dummyKind: EnemyKind = slotIdx % 2 === 0 ? 'automaton' : 'stalker';
    this.enemies.push({
      id: this.nextEnemyId++,
      kind: dummyKind,
      element: ENEMY_CATALOG[dummyKind].element,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 14,
      hp: 36,
      maxHp: 36,
      speed: 0,
      damage: 0,
      xpValue: 0,
      facing: x > this.player.x ? -1 : 1,
      animTimer: Math.random() * 0.5,
      hitFlash: 0,
      knockbackX: 0,
      knockbackY: 0,
      orbitHitCooldown: 0,
      rootedTimer: 0,
      slowTimer: 0,
      bleedTimer: 0,
      bleedTickTimer: 0,
      bleedDamage: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      burnDamage: 0,
      shockTimer: 0,
      shockTickTimer: 0,
      shockDamage: 0,
      vulnerableTimer: 0,
      confusedTimer: 0,
      markedTimer: 0,
      vitalRuptureTimer: 0,
      vitalRuptureStoredDmg: 0,
      vitalRuptureThreshold: 0,
      vitalRuptureDetonateDmg: 0,
      aiState: 'chase',
      aiTimer: 0,
      actionCooldown: 99,
      leapDirX: 0,
      leapDirY: 0,
      phaseOffset: Math.random() * Math.PI * 2,
      scale: 1,
      devourCount: 0,
      fuseTimer: 0,
      latchTimer: 0,
      flankSign: 1,
      isMinigameDummy: true,
    });
  }

  private finishMinigame(won: boolean) {
    const mg = this.activeMinigame;
    if (!mg || mg.finished) return;
    const def = getMinigameDef(mg.id);
    const alreadyCleared = (this.activeSaveData.minigamesCleared ?? []).includes(mg.id);
    const reward = won ? (alreadyCleared ? def.repeatReward : def.firstClearReward) : 0;

    mg.finished = true;
    mg.won = won;
    mg.rewardFragments = reward;
    mg.finishHoldTimer = 2.0;

    this.enemies = [];
    this.enemyProjectiles.forEach((ep) => {
      ep.active = false;
    });
    this.groundHazards.forEach((h) => {
      h.active = false;
    });

    if (won) {
      soundEngine.playEventSuccess();
      this.showBanner(`TREINO CONCLUÍDO! +${reward} Fragmentos`, 2.2);
    } else {
      soundEngine.playPlayerHit();
      this.showBanner('TREINO ENCERRADO · Tente novamente!', 2.0);
    }
    this.onMinigameComplete?.(mg.id, won, reward);
    this.emitHud();
  }

  private updateLobbyMinigame(dt: number) {
    const mg = this.activeMinigame;
    if (!mg) return;

    if (mg.finished) {
      mg.finishHoldTimer -= dt;
      this.updateEffects(dt);
      this.updateCamera(dt);
      if (mg.finishHoldTimer <= 0) {
        this.activeMinigame = null;
        this.enterLobby(this.activeSaveData);
      }
      return;
    }

    mg.timeRemaining = Math.max(0, mg.timeRemaining - dt);
    this.updatePlayer(dt);
    // Keep player inside Sanctuary arena during training minigames
    this.player.x = Math.max(SANCTUARY_BOUNDS.minX, Math.min(SANCTUARY_BOUNDS.maxX, this.player.x));
    this.player.y = Math.max(SANCTUARY_BOUNDS.minY, Math.min(SANCTUARY_BOUNDS.maxY, this.player.y));

    if (mg.id === 'short_survival' || mg.id === 'training_dummies') {
      this.updateAutoWeapon(dt);
      this.updateFloatingSwords(dt);
      this.updateTurrets(dt);
      this.updateWeaponOrbitals(dt);
      this.updateOrbitBlades(dt);
      this.updateProjectiles(dt);
    }
    this.updateEnemyProjectiles(dt);
    this.updateGroundHazards(dt);
    this.updateEnemies(dt);
    this.updateEffects(dt);
    this.updateCamera(dt);

    const p = this.player;
    const cx = WORLD_SIZE / 2;
    const cy = WORLD_SIZE / 2;

    if (mg.id === 'short_survival') {
      mg.score = Math.min(mg.targetScore, Math.floor(mg.duration - mg.timeRemaining));
      mg.spawnTimer -= dt;
      if (mg.spawnTimer <= 0 && this.enemies.length < 18) {
        mg.spawnTimer = 1.15;
        const ang = Math.random() * Math.PI * 2;
        const sx = Math.max(SANCTUARY_BOUNDS.minX + 24, Math.min(SANCTUARY_BOUNDS.maxX - 24, cx + Math.cos(ang) * 300));
        const sy = Math.max(SANCTUARY_BOUNDS.minY + 24, Math.min(SANCTUARY_BOUNDS.maxY - 24, cy + Math.sin(ang) * 230));
        this.spawnEnemyAtPos(sx, sy, Math.random() < 0.5 ? 'crawler' : 'stalker', true);
      }
      if (mg.timeRemaining <= 0) {
        this.finishMinigame(true);
        return;
      }
    } else if (mg.id === 'training_dummies') {
      if (this.enemies.length < 4 && mg.score + this.enemies.length < mg.targetScore) {
        this.spawnMinigameDummy(Math.floor(Math.random() * 4));
      }
      if (mg.score >= mg.targetScore) {
        this.finishMinigame(true);
        return;
      }
      if (mg.timeRemaining <= 0) {
        this.finishMinigame(false);
        return;
      }
    } else if (mg.id === 'precision_orbs') {
      if ((p.x - mg.orbX) ** 2 + (p.y - mg.orbY) ** 2 <= (p.radius + 24) ** 2) {
        mg.score += 1;
        soundEngine.playXp();
        this.spawnHitSparks(mg.orbX, mg.orbY, '#22d3ee', 10);
        this.spawnFloatingText(mg.orbX, mg.orbY - 16, `+1 (${mg.score}/${mg.targetScore})`, '#22d3ee');
        if (mg.score >= mg.targetScore) {
          this.finishMinigame(true);
          return;
        }
        const nextAng = Math.random() * Math.PI * 2;
        mg.orbX = Math.max(
          SANCTUARY_BOUNDS.minX + 48,
          Math.min(SANCTUARY_BOUNDS.maxX - 48, cx + Math.cos(nextAng) * (110 + Math.random() * 190))
        );
        mg.orbY = Math.max(
          SANCTUARY_BOUNDS.minY + 48,
          Math.min(SANCTUARY_BOUNDS.maxY - 48, cy + Math.sin(nextAng) * (90 + Math.random() * 140))
        );
      }
      if (mg.timeRemaining <= 0) {
        this.finishMinigame(false);
        return;
      }
    } else if (mg.id === 'obstacle_dash') {
      mg.pulseTimer -= dt;
      if (mg.pulseTimer <= 0) {
        mg.pulseTimer = 1.45;
        this.spawnBossAoeHazard(
          Math.max(SANCTUARY_BOUNDS.minX + 40, Math.min(SANCTUARY_BOUNDS.maxX - 40, p.x + (Math.random() - 0.5) * 90)),
          Math.max(SANCTUARY_BOUNDS.minY + 40, Math.min(SANCTUARY_BOUNDS.maxY - 40, p.y + (Math.random() - 0.5) * 90)),
          56,
          16,
          1.0,
          '#38bdf8'
        );
      }
      if ((p.x - mg.orbX) ** 2 + (p.y - mg.orbY) ** 2 <= (p.radius + 28) ** 2) {
        mg.score += 1;
        p.phantomDashTimer = Math.max(p.phantomDashTimer, 0.55);
        soundEngine.playDash();
        this.spawnHitSparks(mg.orbX, mg.orbY, '#fbbf24', 10);
        this.spawnFloatingText(mg.orbX, mg.orbY - 16, `Portal ${mg.score}/${mg.targetScore}`, '#fbbf24');
        if (mg.score >= mg.targetScore) {
          this.finishMinigame(true);
          return;
        }
        const nextAng = Math.random() * Math.PI * 2;
        mg.orbX = Math.max(
          SANCTUARY_BOUNDS.minX + 52,
          Math.min(SANCTUARY_BOUNDS.maxX - 52, cx + Math.cos(nextAng) * (130 + Math.random() * 170))
        );
        mg.orbY = Math.max(
          SANCTUARY_BOUNDS.minY + 52,
          Math.min(SANCTUARY_BOUNDS.maxY - 52, cy + Math.sin(nextAng) * (100 + Math.random() * 130))
        );
      }
      if (mg.timeRemaining <= 0) {
        this.finishMinigame(false);
        return;
      }
    }

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updateRegionEnvironment(dt: number) {
    if (this.activeRegionId === 'terras_vulcanicas') {
      this.regionHazardTimer -= dt;
      if (this.regionHazardTimer <= 0) {
        this.regionHazardTimer = 4.4 + Math.random() * 2.4;
        const slot = this.groundHazards.find((h) => !h.active);
        if (slot) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 48 + Math.random() * 96;
          const pad = WORLD_MARGIN + 56;
          slot.active = true;
          slot.kind = 'volcanic_vent';
          slot.x = Math.max(pad, Math.min(WORLD_SIZE - pad, this.player.x + Math.cos(ang) * dist));
          slot.y = Math.max(pad, Math.min(WORLD_SIZE - pad, this.player.y + Math.sin(ang) * dist));
          slot.radius = 54;
          slot.damage = Math.round(14 + this.elapsedTime * 0.12);
          slot.life = 1.45;
          slot.maxLife = 1.45;
          slot.tickTimer = 99;
          slot.tickInterval = 99;
          slot.applySlow = false;
          slot.pullStrength = 0;
          slot.collapseDamage = 0;
          slot.element = 'sangue';
          slot.applyBurn = false;
          slot.applyVulnerable = false;
          slot.color = '#f97316';
          soundEngine.playMeteorWarning();
        }
      }
    } else if (this.activeRegionId === 'dimensao_fraturada') {
      this.regionWarpTimer -= dt;
      if (this.regionWarpTimer <= 0) {
        this.regionWarpTimer = 5.4 + Math.random() * 2.4;
        let blinked = 0;
        const pad = WORLD_MARGIN + 32;
        for (const e of this.enemies) {
          if (blinked >= 2) break;
          if (e.rootedTimer > 0 || e.isRareEventTarget || e.hp <= 0) continue;
          const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
          if (d < 340 && d > 75) {
            this.spawnHitSparks(e.x, e.y, '#f8fafc', 6);
            const ang = Math.random() * Math.PI * 2;
            const shift = 68 + Math.random() * 28;
            e.x = Math.max(pad, Math.min(WORLD_SIZE - pad, e.x + Math.cos(ang) * shift));
            e.y = Math.max(pad, Math.min(WORLD_SIZE - pad, e.y + Math.sin(ang) * shift));
            this.spawnHitSparks(e.x, e.y, '#38bdf8', 7);
            blinked += 1;
          }
        }
      }
    }
  }

  private startWorldEvent() {
    const def = pickRandomWorldEvent(this.lastWorldEventKind);
    this.lastWorldEventKind = def.id;
    const p = this.player;
    const pad = WORLD_MARGIN + 75;
    const evt: ActiveWorldEventRuntime = {
      kind: def.id,
      name: def.name,
      objectiveText: def.objectiveText,
      timeRemaining: def.duration,
      maxTime: def.duration,
      accentColor: def.accentColor,
      tickTimer: 0.7,
    };

    if (def.id === 'rare_creature') {
      const ang = Math.random() * Math.PI * 2;
      const sx = Math.max(pad, Math.min(WORLD_SIZE - pad, p.x + Math.cos(ang) * 230));
      const sy = Math.max(pad, Math.min(WORLD_SIZE - pad, p.y + Math.sin(ang) * 230));
      const spawned = this.spawnEnemyAtPos(sx, sy, 'stalker', false, false);
      spawned.isRareEventTarget = true;
      spawned.hp = Math.round(spawned.hp * 2.3);
      spawned.maxHp = spawned.hp;
      spawned.xpValue = 18;
      spawned.scale = 1.25;
      evt.targetEnemyId = spawned.id;
    } else if (def.id === 'guarded_chest') {
      const ang = Math.random() * Math.PI * 2;
      const cx = Math.max(pad, Math.min(WORLD_SIZE - pad, p.x + Math.cos(ang) * 185));
      const cy = Math.max(pad, Math.min(WORLD_SIZE - pad, p.y + Math.sin(ang) * 185));
      evt.chestX = cx;
      evt.chestY = cy;
      evt.chestMaxHp = 110 + Math.round(this.elapsedTime * 1.4);
      evt.chestHp = evt.chestMaxHp;
      for (let i = 0; i < 3; i++) {
        const ga = (i / 3) * Math.PI * 2;
        this.spawnEnemyAtPos(cx + Math.cos(ga) * 48, cy + Math.sin(ga) * 48, i === 0 ? 'protector' : 'automaton', false, false);
      }
    } else if (def.id === 'cursed_zone') {
      const zx = Math.max(pad + 110, Math.min(WORLD_SIZE - pad - 110, p.x));
      const zy = Math.max(pad + 110, Math.min(WORLD_SIZE - pad - 110, p.y));
      evt.zoneX = zx;
      evt.zoneY = zy;
      evt.zoneRadius = 180;
      const slot = this.groundHazards.find((h) => !h.active);
      if (slot) {
        slot.active = true;
        slot.kind = 'cursed_zone';
        slot.x = zx;
        slot.y = zy;
        slot.radius = 180;
        slot.damage = 0;
        slot.life = def.duration;
        slot.maxLife = def.duration;
        slot.tickTimer = 99;
        slot.tickInterval = 99;
        slot.applySlow = false;
        slot.pullStrength = 0;
        slot.color = '#fbbf24';
      }
    } else if (def.id === 'elite_surge') {
      const ang = Math.random() * Math.PI * 2;
      const sx = Math.max(pad, Math.min(WORLD_SIZE - pad, p.x + Math.cos(ang) * 240));
      const sy = Math.max(pad, Math.min(WORLD_SIZE - pad, p.y + Math.sin(ang) * 240));
      const spawned = this.spawnEnemyAtPos(sx, sy, Math.random() < 0.5 ? 'brute' : 'protector', false, true);
      evt.targetEnemyId = spawned.id;
    } else if (def.id === 'survival_trial') {
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        this.spawnEnemyAtAngle(ang, i % 2 === 0 ? 'stalker' : 'leaper');
      }
    }

    this.activeWorldEvent = evt;
    this.showBanner(def.bannerText, 3.2);
    soundEngine.playInteract();
    this.emitHud();
  }

  private completeWorldEvent(success: boolean) {
    const evt = this.activeWorldEvent;
    if (!evt) return;
    const def = WORLD_EVENT_CATALOG[evt.kind];
    this.activeWorldEvent = null;

    if (success) {
      this.eventsCompletedInRun += 1;
      soundEngine.playEventSuccess();
      this.gainXp(def.rewardXp);
      this.bossBonusFragments += def.rewardFragments;
      this.showBanner(
        `EVENTO CONCLUÍDO: ${def.name} · +${def.rewardFragments} Frag. +${def.rewardXp} XP`,
        3.4
      );
      this.onWorldEventCompleted?.(def.rewardFragments, 'lore_eventos');
    } else {
      this.showBanner(`Evento encerrado: ${def.name}`, 2.2);
    }
    this.emitHud();
  }

  private updateWorldEvents(dt: number) {
    if (this.activeBoss || this.bossDefeatSeq) {
      return;
    }

    const evt = this.activeWorldEvent;
    if (!evt) {
      this.nextWorldEventTimer -= dt;
      if (this.nextWorldEventTimer <= 0) {
        this.nextWorldEventTimer = 42;
        this.startWorldEvent();
      }
      return;
    }

    evt.timeRemaining -= dt;
    const p = this.player;
    const pad = WORLD_MARGIN + 60;

    if (evt.kind === 'meteor_shower') {
      evt.tickTimer -= dt;
      if (evt.tickTimer <= 0) {
        evt.tickTimer = 0.92;
        const ang = Math.random() * Math.PI * 2;
        const dist = 35 + Math.random() * 145;
        this.spawnBossAoeHazard(
          Math.max(pad, Math.min(WORLD_SIZE - pad, p.x + Math.cos(ang) * dist)),
          Math.max(pad, Math.min(WORLD_SIZE - pad, p.y + Math.sin(ang) * dist)),
          56,
          Math.round(16 + this.elapsedTime * 0.12),
          1.05,
          '#f97316',
          'sangue'
        );
        soundEngine.playMeteorWarning();
      }
      if (evt.timeRemaining <= 0) {
        this.completeWorldEvent(true);
      }
    } else if (evt.kind === 'special_horde') {
      evt.tickTimer -= dt;
      if (evt.tickTimer <= 0 && this.enemies.length < 90) {
        evt.tickTimer = 2.5;
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2 + this.worldTime * 0.5;
          this.spawnEnemyAtAngle(ang, i % 2 === 0 ? 'stalker' : 'crawler');
        }
      }
      if (evt.timeRemaining <= 0) {
        this.completeWorldEvent(true);
      }
    } else if (evt.kind === 'rare_creature') {
      const stillAlive = this.enemies.some((e) => e.id === evt.targetEnemyId && e.hp > 0);
      if (!stillAlive) {
        this.completeWorldEvent(true);
      } else if (evt.timeRemaining <= 0) {
        const idx = this.enemies.findIndex((e) => e.id === evt.targetEnemyId);
        if (idx !== -1) {
          const target = this.enemies[idx];
          this.spawnHitSparks(target.x, target.y, '#facc15', 10);
          this.enemies.splice(idx, 1);
        }
        this.completeWorldEvent(false);
      }
    } else if (evt.kind === 'guarded_chest' && evt.chestX !== undefined && evt.chestY !== undefined) {
      // Allow both player proximity smash and player projectiles to break the ancient chest
      evt.tickTimer -= dt;
      const cx = evt.chestX;
      const cy = evt.chestY;
      if ((p.x - cx) ** 2 + (p.y - cy) ** 2 <= (p.radius + 54) ** 2 && evt.tickTimer <= 0) {
        evt.tickTimer = 0.32;
        const dmg = Math.max(18, Math.round(p.damage * 1.4));
        evt.chestHp = Math.max(0, (evt.chestHp ?? 0) - dmg);
        this.spawnHitSparks(cx, cy, '#fbbf24', 6);
        this.spawnFloatingText(cx, cy - 20, `-${dmg}`, '#fbbf24');
        soundEngine.playHit();
      }
      for (const pr of this.projectiles) {
        if (!pr.active) continue;
        if ((pr.x - cx) ** 2 + (pr.y - cy) ** 2 <= (24 + pr.radius) ** 2) {
          pr.active = false;
          evt.chestHp = Math.max(0, (evt.chestHp ?? 0) - pr.damage);
          this.spawnHitSparks(cx, cy, '#fbbf24', 5);
          soundEngine.playHit();
        }
      }
      if ((evt.chestHp ?? 0) <= 0) {
        this.shockwaves.push({
          active: true,
          x: cx,
          y: cy,
          radius: 14,
          maxRadius: 110,
          life: 0.35,
          maxLife: 0.35,
          color: '#fbbf24',
        });
        this.healthDrops.push({ active: true, x: cx, y: cy, heal: 28, bobPhase: 0 });
        this.completeWorldEvent(true);
      } else if (evt.timeRemaining <= 0) {
        this.completeWorldEvent(false);
      }
    } else if (evt.kind === 'cursed_zone') {
      if (evt.timeRemaining <= 0) {
        this.completeWorldEvent(true);
      }
    } else if (evt.kind === 'elite_surge') {
      const stillAlive = this.enemies.some((e) => e.id === evt.targetEnemyId && e.hp > 0);
      if (!stillAlive) {
        this.completeWorldEvent(true);
      } else if (evt.timeRemaining <= 0) {
        this.completeWorldEvent(false);
      }
    } else if (evt.kind === 'survival_trial') {
      if (evt.timeRemaining <= 0) {
        this.completeWorldEvent(true);
      }
    }
  }

  // ============================================================================
  // BALANCED WAVE SPAWNER, 15 ENEMY BEHAVIORS, ELITES & MULTI-PHASE BOSSES
  // ============================================================================
  private updateSpawner(dt: number) {
    const region = REGION_CATALOG[this.activeRegionId];
    if (
      !this.bossSpawnedThisRun &&
      !this.activeBoss &&
      this.elapsedTime >= region.bossSpawnTime
    ) {
      this.spawnRegionBoss(false);
    } else if (this.endlessMode && !this.activeBoss && !this.bossDefeatSeq) {
      this.endlessBossSpawnTimer = Math.max(0, this.endlessBossSpawnTimer - dt);
      if (
        !this.endlessBossWarningShown &&
        this.endlessBossSpawnTimer <= ENDLESS_BOSS_WARNING_SECONDS &&
        this.endlessBossSpawnTimer > 0
      ) {
        this.endlessBossWarningShown = true;
        this.arenaEventBanner = 'Presságio do Limiar: Chefe Recorrente em 15s!';
        this.arenaEventBannerTimer = 4.2;
        this.arenaEventBannerMaxTimer = 4.2;
        soundEngine.playMeteorWarning();
      }
      if (this.endlessBossSpawnTimer <= 0 && !this.activeBoss) {
        this.endlessBossSpawnTimer = ENDLESS_BOSS_INTERVAL_SECONDS;
        this.endlessBossWarningShown = false;
        const nextBossId = pickNextEndlessBoss(
          region.bossId,
          this.endlessLastBossId,
          this.endlessBossesDefeated
        );
        this.spawnBoss(nextBossId, this.endlessBossesDefeated + 1);
      }
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;

    const endlessScaling = this.endlessMode
      ? computeEndlessScaling(this.endlessElapsedTime, this.endlessBossesDefeated)
      : null;

    const maxEnemies = endlessScaling
      ? endlessScaling.maxEnemies
      : Math.min(96, 22 + Math.floor(this.elapsedTime * 0.65));
    if (this.enemies.length >= maxEnemies) {
      this.spawnTimer = 0.35;
      return;
    }

    const baseInterval = endlessScaling
      ? endlessScaling.spawnInterval
      : Math.max(0.3, 1.18 - this.elapsedTime * 0.0072);
    this.spawnTimer = baseInterval;

    const batchCount = endlessScaling
      ? endlessScaling.batchCount
      : this.elapsedTime > 85
        ? 3
        : this.elapsedTime > 32
          ? 2
          : 1;
    for (let i = 0; i < batchCount; i++) {
      const kind = endlessScaling
        ? pickEndlessEnemyKind(endlessScaling.stage, region.enemyWeights)
        : pickWeightedEnemy(this.elapsedTime, region.enemyWeights);
      const angle = Math.random() * Math.PI * 2;
      this.spawnEnemyAtAngle(angle, kind);
    }
  }

  private spawnEnemyAtAngle(angle: number, kind: EnemyKind) {
    const spawnRadius = Math.max(this.viewW, this.viewH) * 0.62 + 60;
    const rawX = this.player.x + Math.cos(angle) * spawnRadius;
    const rawY = this.player.y + Math.sin(angle) * spawnRadius;
    this.spawnEnemyAtPos(rawX, rawY, kind, false, false);
  }

  private spawnEnemyAtPos(
    rawX: number,
    rawY: number,
    kind: EnemyKind,
    isSummoned: boolean,
    forceElite = false
  ): Enemy {
    const pad = WORLD_MARGIN + 24;
    const x = Math.max(pad, Math.min(WORLD_SIZE - pad, rawX));
    const y = Math.max(pad, Math.min(WORLD_SIZE - pad, rawY));

    this.encounteredEnemies.add(kind);
    const region = REGION_CATALOG[this.activeRegionId];
    const diff = DIFFICULTY_CATALOG[this.activeDifficultyId];
    const entry = ENEMY_CATALOG[kind];
    const endlessScaling = this.endlessMode
      ? computeEndlessScaling(this.endlessElapsedTime, this.endlessBossesDefeated)
      : null;

    const timeScale = endlessScaling
      ? endlessScaling.enemyHpMult * 2.1
      : 1 + this.elapsedTime / 95;
    const dmgScale = endlessScaling ? endlessScaling.enemyDamageMult : 1;
    const spdScale = endlessScaling ? endlessScaling.enemySpeedMult : 1;

    let hp = entry.hp * timeScale * region.difficultyMult * diff.enemyHpMult;
    let speed = entry.speed * spdScale;
    let radius = entry.radius;
    const damage = Math.round(
      entry.damage * (0.85 + 0.15 * region.difficultyMult) * diff.enemyDamageMult * dmgScale
    );
    let xpValue = entry.xpValue;
    const actionCooldown = entry.actionCooldown + Math.random() * 1.1;

    if (isSummoned) {
      hp *= 0.65;
      xpValue = 1;
    }

    const eliteChance = endlessScaling ? endlessScaling.eliteChance : 0.11;
    const isElite =
      !isSummoned &&
      !this.activeMinigame &&
      (forceElite || (this.elapsedTime >= 24 && Math.random() < eliteChance));
    const dualChance = endlessScaling ? endlessScaling.dualModifierChance : 0;
    const modifierCount = isElite
      ? this.elapsedTime >= 110 || Math.random() < dualChance
        ? 2
        : 1
      : 0;
    const eliteModifiers = isElite
      ? rollEliteModifiers(modifierCount)
      : undefined;
    let scale = 1;
    let maxEliteShield = 0;

    if (isElite && eliteModifiers) {
      hp = Math.round(hp * 2.4);
      xpValue = Math.round(xpValue * 3);
      scale = 1.22;
      radius = Math.round(radius * 1.18);
      speed *= eliteModifiers.includes('swift') ? 1.28 : 1.05;
      if (eliteModifiers.includes('shielded')) {
        maxEliteShield = Math.round(hp * 0.45);
      }
    }

    const enemy: Enemy = {
      id: this.nextEnemyId++,
      kind,
      element: entry.element,
      x,
      y,
      vx: 0,
      vy: 0,
      radius,
      hp,
      maxHp: hp,
      speed,
      damage,
      xpValue,
      facing: x > this.player.x ? -1 : 1,
      animTimer: Math.random() * 0.5,
      hitFlash: 0,
      knockbackX: 0,
      knockbackY: 0,
      orbitHitCooldown: 0,
      rootedTimer: 0,
      slowTimer: 0,
      bleedTimer: 0,
      bleedTickTimer: 0,
      bleedDamage: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      burnDamage: 0,
      shockTimer: 0,
      shockTickTimer: 0,
      shockDamage: 0,
      vulnerableTimer: 0,
      confusedTimer: 0,
      markedTimer: 0,
      vitalRuptureTimer: 0,
      vitalRuptureStoredDmg: 0,
      vitalRuptureThreshold: 0,
      vitalRuptureDetonateDmg: 0,
      aiState: 'chase',
      aiTimer: 0,
      actionCooldown,
      leapDirX: 0,
      leapDirY: 0,
      phaseOffset: Math.random() * Math.PI * 2,
      scale,
      devourCount: 0,
      fuseTimer: 0,
      latchTimer: 0,
      flankSign: Math.random() < 0.5 ? 1 : -1,
      isSummoned,
      isElite,
      eliteModifiers,
      eliteShield: maxEliteShield,
      maxEliteShield,
      protectedTimer: 0,
    };
    this.enemies.push(enemy);
    return enemy;
  }

  private updateEnemies(dt: number) {
    const p = this.player;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e || e.hp <= 0) continue;

      e.animTimer += dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.orbitHitCooldown > 0) e.orbitHitCooldown -= dt;
      if (e.rootedTimer > 0) e.rootedTimer -= dt;
      if (e.slowTimer > 0) e.slowTimer -= dt;
      if (e.markedTimer > 0) e.markedTimer -= dt;
      if (e.vitalRuptureTimer > 0) e.vitalRuptureTimer = Math.max(0, e.vitalRuptureTimer - dt);
      if (e.vulnerableTimer > 0) e.vulnerableTimer = Math.max(0, e.vulnerableTimer - dt);
      if (e.confusedTimer > 0) e.confusedTimer = Math.max(0, e.confusedTimer - dt);
      if (e.latchTimer > 0) e.latchTimer -= dt;
      if (e.actionCooldown > 0) e.actionCooldown -= dt;
      if (e.protectedTimer && e.protectedTimer > 0) {
        e.protectedTimer = Math.max(0, e.protectedTimer - dt);
      }
      if (e.mindControlledTimer && e.mindControlledTimer > 0) {
        e.mindControlledTimer = Math.max(0, e.mindControlledTimer - dt);
      }
      if (e.mindControlAttackCooldown && e.mindControlAttackCooldown > 0) {
        e.mindControlAttackCooldown = Math.max(0, e.mindControlAttackCooldown - dt);
      }
      if (e.weakenedTimer && e.weakenedTimer > 0) {
        e.weakenedTimer = Math.max(0, e.weakenedTimer - dt);
      }

      if (e.isElite) {
        if (e.eliteModifiers?.includes('regenerating') && e.hp < e.maxHp) {
          e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.03 * dt);
        }
        if (
          e.eliteModifiers?.includes('summoner') &&
          e.actionCooldown <= 0 &&
          this.enemies.length < 88 &&
          e.kind !== 'summoner' &&
          (e.mindControlledTimer ?? 0) <= 0
        ) {
          e.actionCooldown = 6.0;
          for (let m = 0; m < 2; m++) {
            const ang = Math.random() * Math.PI * 2;
            this.spawnEnemyAtPos(e.x + Math.cos(ang) * 32, e.y + Math.sin(ang) * 32, 'crawler', true);
          }
          this.spawnHitSparks(e.x, e.y, '#f8fafc', 7);
        }
      }

      if (e.bleedTimer > 0) {
        e.bleedTimer -= dt;
        e.bleedTickTimer -= dt;
        if (e.bleedTickTimer <= 0) {
          e.bleedTickTimer = 0.65;
          this.spawnHitSparks(e.x, e.y, '#ef4444', 3);
          this.damageEnemy(e, e.bleedDamage, 0, 0, '#f87171', false, 'sangue', {
            skipEchoAmp: true,
            source: e.bleedSource,
          });
          if (e.hp <= 0) continue;
        }
      }

      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        e.burnTickTimer -= dt;
        if (e.burnTickTimer <= 0) {
          e.burnTickTimer = 0.65;
          this.spawnHitSparks(e.x, e.y, '#fb923c', 3);
          this.damageEnemy(e, Math.max(4, e.burnDamage), 0, 0, '#f97316', false, 'sangue', {
            skipEchoAmp: true,
            source: e.burnSource,
          });
          if (e.hp <= 0) continue;
        }
      }

      if (e.shockTimer > 0) {
        e.shockTimer -= dt;
        e.shockTickTimer -= dt;
        if (e.shockTickTimer <= 0) {
          e.shockTickTimer = 0.62;
          this.spawnHitSparks(e.x, e.y, '#22d3ee', 3);
          this.damageEnemy(e, Math.max(4, e.shockDamage), 0, 0, '#22d3ee', false, 'energia', {
            skipEchoAmp: true,
            source: e.shockSource,
          });
          if (e.hp <= 0) continue;
          // Shock arcs lightly to 1 adjacent foe
          for (const other of this.enemies) {
            if (other.id === e.id || other.hp <= 0 || (other.mindControlledTimer ?? 0) > 0) continue;
            if ((other.x - e.x) ** 2 + (other.y - e.y) ** 2 <= 95 * 95) {
              this.chainVisuals.push({
                x1: e.x,
                y1: e.y,
                x2: other.x,
                y2: other.y,
                life: 0.16,
                maxLife: 0.16,
                color: '#38bdf8',
              });
              this.damageEnemy(
                other,
                Math.max(3, Math.round(e.shockDamage * 0.55)),
                0,
                0,
                '#38bdf8',
                false,
                'energia',
                { skipEchoAmp: true, source: e.shockSource }
              );
              break;
            }
          }
          if (e.hp <= 0) continue;
        }
      }

      // Mind-controlled enemy fights alongside player against hostile foes & bosses
      if ((e.mindControlledTimer ?? 0) > 0) {
        let allyTargetEnemy: Enemy | null = null;
        let allyTargetBoss = false;
        let bestD2 = 520 * 520;
        for (const other of this.enemies) {
          if (other.id === e.id || other.hp <= 0 || (other.mindControlledTimer ?? 0) > 0) continue;
          const od2 = (other.x - e.x) ** 2 + (other.y - e.y) ** 2;
          if (od2 < bestD2) {
            bestD2 = od2;
            allyTargetEnemy = other;
          }
        }
        if (this.activeBoss && this.activeBoss.hp > 0) {
          const bd2 = (this.activeBoss.x - e.x) ** 2 + (this.activeBoss.y - e.y) ** 2;
          if (bd2 < bestD2) {
            allyTargetEnemy = null;
            allyTargetBoss = true;
          }
        }

        let allyMoveX = 0;
        let allyMoveY = 0;
        if (e.rootedTimer <= 0) {
          const tx = allyTargetEnemy ? allyTargetEnemy.x : allyTargetBoss && this.activeBoss ? this.activeBoss.x : e.x;
          const ty = allyTargetEnemy ? allyTargetEnemy.y : allyTargetBoss && this.activeBoss ? this.activeBoss.y : e.y;
          const targetRad = allyTargetEnemy ? allyTargetEnemy.radius : allyTargetBoss && this.activeBoss ? this.activeBoss.radius : 0;
          const adx = tx - e.x;
          const ady = ty - e.y;
          const adist = Math.hypot(adx, ady);
          if ((allyTargetEnemy || allyTargetBoss) && adist > 0.5) {
            e.facing = adx >= 0 ? 1 : -1;
            const allySpeed = e.speed * (e.slowTimer > 0 ? 0.65 : 1.15);
            if (adist > e.radius + targetRad + 6) {
              allyMoveX = (adx / adist) * allySpeed;
              allyMoveY = (ady / adist) * allySpeed;
            }
            if (adist <= e.radius + targetRad + 14 && (e.mindControlAttackCooldown ?? 0) <= 0) {
              e.mindControlAttackCooldown = 0.45;
              const allyDmg = Math.max(12, Math.round(e.damage * 1.85));
              if (allyTargetEnemy) {
                this.damageEnemy(
                  allyTargetEnemy,
                  allyDmg,
                  (adx / adist) * 140,
                  (ady / adist) * 140,
                  '#facc15',
                  false,
                  e.element,
                  { skipEchoAmp: true }
                );
              } else if (allyTargetBoss && this.activeBoss) {
                this.damageBoss(allyDmg, '#facc15', false, e.element, { skipEchoAmp: true });
              }
            }
          }
        }

        e.knockbackX *= Math.pow(0.002, dt);
        e.knockbackY *= Math.pow(0.002, dt);
        e.x += (allyMoveX + e.knockbackX) * dt;
        e.y += (allyMoveY + e.knockbackY) * dt;
        const pad = WORLD_MARGIN + e.radius;
        e.x = Math.max(pad, Math.min(WORLD_SIZE - pad, e.x));
        e.y = Math.max(pad, Math.min(WORLD_SIZE - pad, e.y));
        continue;
      }

      const atkDmg = (e.weakenedTimer ?? 0) > 0 ? Math.max(1, Math.round(e.damage * 0.7)) : e.damage;

      let targetX = p.x;
      let targetY = p.y;
      if (!e.isMinigameDummy && !e.isRareEventTarget && this.illusions.length > 0) {
        let bestIllD2 = 220 * 220;
        for (const il of this.illusions) {
          if (!il.active || il.life <= 0) continue;
          const id2 = (il.x - e.x) ** 2 + (il.y - e.y) ** 2;
          if (id2 < bestIllD2) {
            bestIllD2 = id2;
            targetX = il.x;
            targetY = il.y;
          }
        }
      }

      const dx = targetX - e.x;
      const dy = targetY - e.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const dirX = dx / dist;
      const dirY = dy / dist;

      e.facing = dx >= 0 ? 1 : -1;

      let timeDilationSlow = 1;
      for (const h of this.groundHazards) {
        if (!h.active || (h.kind !== 'time_dilation' && h.kind !== 'entropy_field')) continue;
        if ((e.x - h.x) ** 2 + (e.y - h.y) ** 2 <= h.radius * h.radius) {
          timeDilationSlow =
            h.kind === 'entropy_field'
              ? h.ascended
                ? 0.35
                : h.applySlow
                  ? 0.48
                  : 0.65
              : h.ascended
                ? 0.2
                : 0.38;
          break;
        }
      }

      const speedMult = (e.slowTimer > 0 ? 0.52 : 1) * timeDilationSlow;
      let moveX = 0;
      let moveY = 0;

      if (e.isMinigameDummy) {
        moveX = 0;
        moveY = 0;
      } else if (e.isRareEventTarget) {
        // Golden Runner flees away from the player along tangent/escape vector
        if (dist < 280) {
          moveX = (-dirX * 0.85 - dirY * 0.45) * e.speed * 1.15 * speedMult;
          moveY = (-dirY * 0.85 + dirX * 0.45) * e.speed * 1.15 * speedMult;
        } else {
          moveX = -dirY * e.speed * 0.7 * speedMult;
          moveY = dirX * e.speed * 0.7 * speedMult;
        }
      } else if (e.rootedTimer > 0) {
        moveX = 0;
        moveY = 0;
      } else if (e.kind === 'protector') {
        for (const ally of this.enemies) {
          if (ally.id === e.id || ally.kind === 'protector' || ally.hp <= 0) continue;
          if ((ally.x - e.x) ** 2 + (ally.y - e.y) ** 2 <= 140 * 140) {
            ally.protectedTimer = 0.28;
          }
        }
        if (dist > 165) {
          moveX = dirX * e.speed * speedMult;
          moveY = dirY * e.speed * speedMult;
        } else if (dist < 105) {
          moveX = -dirX * e.speed * 0.65 * speedMult;
          moveY = -dirY * e.speed * 0.65 * speedMult;
        } else {
          moveX = -dirY * e.speed * 0.55 * speedMult;
          moveY = dirX * e.speed * 0.55 * speedMult;
        }
      } else if (e.kind === 'spitter' || e.kind === 'escriba_dourado') {
        const isScribe = e.kind === 'escriba_dourado';
        if (e.aiState === 'windup') {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            const aimAngle = Math.atan2(dy, dx);
            this.spawnEnemyProjectile(
              e.x,
              e.y,
              aimAngle,
              isScribe ? 255 : 235,
              atkDmg,
              isScribe ? '#fbbf24' : '#84cc16',
              0,
              false,
              e.element
            );
            soundEngine.playSpit();
            e.aiState = 'chase';
            e.actionCooldown = isScribe ? 2.4 : 2.6;
          }
        } else {
          const minDist = isScribe ? 195 : 150;
          const maxDist = isScribe ? 305 : 260;
          if (dist > maxDist) {
            moveX = dirX * e.speed * speedMult;
            moveY = dirY * e.speed * speedMult;
          } else if (dist < minDist) {
            moveX = -dirX * e.speed * 0.85 * speedMult;
            moveY = -dirY * e.speed * 0.85 * speedMult;
          } else {
            moveX = -dirY * e.speed * 0.5 * speedMult;
            moveY = dirX * e.speed * 0.5 * speedMult;
          }

          if (dist < 340 && e.actionCooldown <= 0) {
            e.aiState = 'windup';
            e.aiTimer = 0.48;
          }
        }
      } else if (e.kind === 'centelha_caotica') {
        const zig = Math.sin(this.worldTime * 7 + e.phaseOffset) * 0.85;
        moveX = (dirX - dirY * zig) * e.speed * speedMult;
        moveY = (dirY + dirX * zig) * e.speed * speedMult;
        if (dist < 300 && e.actionCooldown <= 0) {
          this.spawnEnemyProjectile(e.x, e.y, Math.atan2(dy, dx), 285, atkDmg, '#38bdf8', 0, false, e.element);
          e.actionCooldown = 2.1;
        }
      } else if (e.kind === 'espectro_cinzento') {
        const wave = Math.sin(this.worldTime * 3.5 + e.phaseOffset) * 0.48;
        moveX = (dirX - dirY * wave) * e.speed * speedMult;
        moveY = (dirY + dirX * wave) * e.speed * speedMult;
        if (dist < 290 && e.actionCooldown <= 0) {
          this.spawnEnemyProjectile(e.x, e.y, Math.atan2(dy, dx), 215, atkDmg, '#94a3b8', 0, true, e.element);
          e.actionCooldown = 2.9;
        }
      } else if (e.kind === 'leaper' || e.kind === 'fera_sanguinaria') {
        const isBeast = e.kind === 'fera_sanguinaria';
        if (e.aiState === 'windup') {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 'leaping';
            e.aiTimer = isBeast ? 0.32 : 0.36;
            e.leapDirX = dirX;
            e.leapDirY = dirY;
            this.spawnHitSparks(e.x, e.y + 8, isBeast ? '#f43f5e' : '#f59e0b', 5);
          }
        } else if (e.aiState === 'leaping') {
          e.aiTimer -= dt;
          moveX = e.leapDirX * (isBeast ? 385 : 355) * speedMult;
          moveY = e.leapDirY * (isBeast ? 385 : 355) * speedMult;
          if (e.aiTimer <= 0) {
            e.aiState = 'recover';
            e.aiTimer = isBeast ? 0.32 : 0.42;
            e.actionCooldown = isBeast ? 2.0 : 2.4;
          }
        } else if (e.aiState === 'recover') {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 'chase';
          }
        } else {
          moveX = dirX * e.speed * speedMult;
          moveY = dirY * e.speed * speedMult;
          if (dist < (isBeast ? 220 : 235) && dist > 60 && e.actionCooldown <= 0) {
            e.aiState = 'windup';
            e.aiTimer = isBeast ? 0.36 : 0.46;
          }
        }
      } else if (e.kind === 'wraith') {
        const wave = Math.sin(this.worldTime * 4 + e.phaseOffset) * 0.55;
        moveX = (dirX - dirY * wave) * e.speed * speedMult;
        moveY = (dirY + dirX * wave) * e.speed * speedMult;
      } else if (e.kind === 'summoner' || e.kind === 'arauto_do_medo') {
        const isHerald = e.kind === 'arauto_do_medo';
        if (e.aiState === 'windup') {
          e.aiTimer -= dt;
          if (e.aiTimer <= 0) {
            e.aiState = 'chase';
            e.actionCooldown = isHerald ? 3.8 : 6.2;
            if (isHerald) {
              const baseAng = Math.atan2(dy, dx);
              for (const off of [-0.26, 0, 0.26]) {
                this.spawnEnemyProjectile(e.x, e.y, baseAng + off, 230, atkDmg, '#f8fafc', 0, false, e.element);
              }
              if (this.enemies.length < 88 && Math.random() < 0.45) {
                const ang = Math.random() * Math.PI * 2;
                this.spawnEnemyAtPos(e.x + Math.cos(ang) * 34, e.y + Math.sin(ang) * 34, 'crawler', true);
              }
              soundEngine.playDarkCast();
            } else if (this.enemies.length < 88) {
              for (let m = 0; m < 2; m++) {
                const ang = Math.random() * Math.PI * 2;
                const mx = e.x + Math.cos(ang) * 34;
                const my = e.y + Math.sin(ang) * 34;
                this.spawnEnemyAtPos(
                  mx,
                  my,
                  m === 0 ? 'crawler' : 'stalker',
                  true
                );
                this.spawnHitSparks(mx, my, '#f8fafc', 7);
              }
              soundEngine.playDarkCast();
            }
          }
        } else {
          if (dist > 320) {
            moveX = dirX * e.speed * speedMult;
            moveY = dirY * e.speed * speedMult;
          } else if (dist < 210) {
            moveX = -dirX * e.speed * 0.8 * speedMult;
            moveY = -dirY * e.speed * 0.8 * speedMult;
          }
          if (dist < 380 && e.actionCooldown <= 0) {
            e.aiState = 'windup';
            e.aiTimer = isHerald ? 0.65 : 0.72;
          }
        }
      } else if (e.kind === 'parasite') {
        moveX = dirX * e.speed * speedMult;
        moveY = dirY * e.speed * speedMult;
        if (dist <= 44 && e.latchTimer <= 0) {
          e.latchTimer = 0.85;
          this.spawnHitSparks(p.x, p.y, '#4ade80', 4);
          if (p.invulnTimer <= 0) {
            this.damagePlayer(atkDmg, e.x, e.y, false, e.element);
          }
        }
      } else if (e.kind === 'bomber') {
        if (e.aiState === 'fusing') {
          e.fuseTimer -= dt;
          moveX = dirX * e.speed * 1.35 * speedMult;
          moveY = dirY * e.speed * 1.35 * speedMult;
          if (e.fuseTimer <= 0 || dist <= 32) {
            this.detonateBomber(e);
            continue;
          }
        } else {
          moveX = dirX * e.speed * speedMult;
          moveY = dirY * e.speed * speedMult;
          if (dist <= 86) {
            e.aiState = 'fusing';
            e.fuseTimer = 0.85;
            this.spawnHitSparks(e.x, e.y, '#f97316', 5);
          }
        }
      } else if (e.kind === 'hunter') {
        if (e.aiState === 'leaping') {
          e.aiTimer -= dt;
          moveX = e.leapDirX * 320 * speedMult;
          moveY = e.leapDirY * 320 * speedMult;
          if (e.aiTimer <= 0) {
            e.aiState = 'chase';
            e.actionCooldown = 2.6;
          }
        } else {
          if (dist > 130 && dist < 320) {
            const perpX = -dirY * e.flankSign;
            const perpY = dirX * e.flankSign;
            moveX = (dirX * 0.72 + perpX * 0.68) * e.speed * speedMult;
            moveY = (dirY * 0.72 + perpY * 0.68) * e.speed * speedMult;
          } else {
            moveX = dirX * e.speed * speedMult;
            moveY = dirY * e.speed * speedMult;
          }
          if (dist < 220 && dist > 60 && e.actionCooldown <= 0) {
            e.aiState = 'leaping';
            e.aiTimer = 0.28;
            e.leapDirX = dirX;
            e.leapDirY = dirY;
          }
        }
      } else if (e.kind === 'devourer') {
        let prey: Enemy | null = null;
        if (e.actionCooldown <= 0 && e.devourCount < 4) {
          let bestD2 = 120 * 120;
          for (const other of this.enemies) {
            if (other.id === e.id || other.kind === 'devourer' || other.hp <= 0) continue;
            const od2 = (other.x - e.x) ** 2 + (other.y - e.y) ** 2;
            if (od2 < bestD2) {
              bestD2 = od2;
              prey = other;
            }
          }
        }
        if (prey) {
          const pdx = prey.x - e.x;
          const pdy = prey.y - e.y;
          const pdist = Math.max(1, Math.hypot(pdx, pdy));
          moveX = (pdx / pdist) * e.speed * 1.15 * speedMult;
          moveY = (pdy / pdist) * e.speed * 1.15 * speedMult;
          if (pdist <= e.radius + prey.radius + 10) {
            const preyIdx = this.enemies.indexOf(prey);
            if (preyIdx !== -1) {
              this.enemies.splice(preyIdx, 1);
              if (preyIdx < i) i -= 1;
              e.devourCount += 1;
              e.scale = Math.min(1.65, 1 + e.devourCount * 0.14);
              e.radius = Math.round(ENEMY_CATALOG.devourer.radius * e.scale);
              e.maxHp = Math.round(e.maxHp + prey.maxHp * 0.45);
              e.hp = Math.min(e.maxHp, e.hp + prey.maxHp * 0.65);
              e.damage = Math.round(e.damage * 1.15);
              e.xpValue += 3;
              e.actionCooldown = 4.2;
              this.spawnHitSparks(prey.x, prey.y, '#e11d48', 10);
              this.spawnFloatingText(e.x, e.y - 20, 'Devorou!', '#fb7185');
            }
          }
        } else {
          moveX = dirX * e.speed * speedMult;
          moveY = dirY * e.speed * speedMult;
        }
      } else {
        moveX = dirX * e.speed * speedMult;
        moveY = dirY * e.speed * speedMult;
      }

      if (e.confusedTimer > 0 && !e.isMinigameDummy && e.rootedTimer <= 0) {
        const wobble = Math.sin(this.worldTime * 8 + e.id) * 1.3;
        const c = Math.cos(wobble);
        const s = Math.sin(wobble);
        const rx = moveX * c - moveY * s;
        const ry = moveX * s + moveY * c;
        moveX = rx * 0.42;
        moveY = ry * 0.42;
      }

      e.knockbackX *= Math.pow(0.002, dt);
      e.knockbackY *= Math.pow(0.002, dt);
      if (e.rootedTimer <= 0) {
        moveX += e.knockbackX;
        moveY += e.knockbackY;
      }

      e.x += moveX * dt;
      e.y += moveY * dt;

      if (e.aiState !== 'leaping') {
        for (let j = i - 1; j >= 0; j--) {
          const other = this.enemies[j];
          if (!other) continue;
          const minSep = e.radius + other.radius + 2;
          const sx = e.x - other.x;
          if (sx > minSep || sx < -minSep) continue;
          const sy = e.y - other.y;
          if (sy > minSep || sy < -minSep) continue;
          const s2 = sx * sx + sy * sy;
          if (s2 < minSep * minSep && s2 > 0.01) {
            const sd = Math.sqrt(s2);
            const overlap = (minSep - sd) * 0.45;
            const nx = sx / sd;
            const ny = sy / sd;
            e.x += nx * overlap;
            e.y += ny * overlap;
            other.x -= nx * overlap;
            other.y -= ny * overlap;
          }
        }
      }

      if (e.kind !== 'drone' && e.kind !== 'wraith' && e.kind !== 'espectro_cinzento') {
        for (const obs of this.world.obstacles) {
          const minD = e.radius + obs.radius;
          const ox = e.x - obs.x;
          if (ox > minD || ox < -minD) continue;
          const oy = e.y - obs.y;
          if (oy > minD || oy < -minD) continue;
          const d2 = ox * ox + oy * oy;
          if (d2 < minD * minD && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const push = minD - d;
            e.x += (ox / d) * push;
            e.y += (oy / d) * push;
          }
        }
      }

      const pad = WORLD_MARGIN + e.radius;
      e.x = Math.max(pad, Math.min(WORLD_SIZE - pad, e.x));
      e.y = Math.max(pad, Math.min(WORLD_SIZE - pad, e.y));

      // Keep distant stranded enemies engaged in long runs without losing elites or rare targets
      if (
        !e.isMinigameDummy &&
        !e.isRareEventTarget &&
        (e.mindControlledTimer ?? 0) <= 0 &&
        (p.x - e.x) ** 2 + (p.y - e.y) ** 2 > 1550 * 1550
      ) {
        const ang = Math.random() * Math.PI * 2;
        const rDist = Math.max(this.viewW, this.viewH) * 0.6 + 64;
        e.x = Math.max(pad, Math.min(WORLD_SIZE - pad, p.x + Math.cos(ang) * rDist));
        e.y = Math.max(pad, Math.min(WORLD_SIZE - pad, p.y + Math.sin(ang) * rDist));
      }

      const pdx = p.x - e.x;
      const pdy = p.y - e.y;
      const hitDist = p.radius + e.radius - 2;
      if (!e.isMinigameDummy && (e.mindControlledTimer ?? 0) <= 0 && pdx * pdx + pdy * pdy <= hitDist * hitDist && p.invulnTimer <= 0) {
        this.damagePlayer(atkDmg, e.x, e.y, false, e.element);
      }
    }
  }

  private detonateBomber(e: Enemy) {
    const idx = this.enemies.indexOf(e);
    if (idx !== -1) {
      this.enemies.splice(idx, 1);
    }

    const blastR = 76;
    this.shockwaves.push({
      active: true,
      x: e.x,
      y: e.y,
      radius: 10,
      maxRadius: blastR,
      life: 0.3,
      maxLife: 0.3,
      color: '#f97316',
    });
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const spd = 95 + Math.random() * 120;
      this.spawnParticle(
        e.x,
        e.y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        i % 2 === 0 ? '#fb923c' : '#fef08a',
        0.32,
        4
      );
    }
    this.addShake(0.16, 4.5);
    soundEngine.playExplosion();

    const p = this.player;
    const bomberDmg = (e.weakenedTimer ?? 0) > 0 ? Math.max(1, Math.round(e.damage * 0.7)) : e.damage;
    if ((p.x - e.x) ** 2 + (p.y - e.y) ** 2 <= (blastR + p.radius - 6) ** 2 && p.invulnTimer <= 0) {
      this.damagePlayer(bomberDmg, e.x, e.y, false, e.element);
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const other = this.enemies[i];
      if (!other || other.hp <= 0 || (other.mindControlledTimer ?? 0) > 0) continue;
      const dx = other.x - e.x;
      const dy = other.y - e.y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= (blastR + other.radius) ** 2) {
        const dist = Math.max(1, Math.sqrt(d2));
        this.damageEnemy(other, Math.round(bomberDmg * 0.9), (dx / dist) * 180, (dy / dist) * 180, '#fb923c', false, e.element, { skipEchoAmp: true });
      }
    }
  }

  private detonateVitalRuptureAt(x: number, y: number, dmg: number, radius: number) {
    this.shockwaves.push({
      active: true,
      x,
      y,
      radius: 12,
      maxRadius: radius,
      life: 0.3,
      maxLife: 0.3,
      color: '#fb7185',
    });
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const spd = 85 + Math.random() * 120;
      this.spawnParticle(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        i % 2 === 0 ? '#fb7185' : '#fecdd3',
        0.28,
        3.5
      );
    }
    soundEngine.playBloodBurst();
    const r2 = radius * radius;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const other = this.enemies[i];
      if (!other || other.hp <= 0 || (other.mindControlledTimer ?? 0) > 0) continue;
      const dx = other.x - x;
      const dy = other.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= r2 + other.radius * other.radius) {
        const dist = Math.max(1, Math.sqrt(d2));
        this.damageEnemy(other, dmg, (dx / dist) * 150, (dy / dist) * 150, '#fb7185', false, POWER_CATALOG.vital_rupture.element, {
          skipEchoAmp: true,
          source: { kind: 'power', id: 'vital_rupture' },
        });
      }
    }
    if (
      this.activeBoss &&
      (this.activeBoss.x - x) ** 2 + (this.activeBoss.y - y) ** 2 <=
        (radius + this.activeBoss.radius) ** 2
    ) {
      this.damageBoss(dmg, '#fb7185', false, POWER_CATALOG.vital_rupture.element, {
        skipEchoAmp: true,
        source: { kind: 'power', id: 'vital_rupture' },
      });
    }
  }

  private damageEnemy(
    e: Enemy,
    amount: number,
    kbX: number,
    kbY: number,
    textColor: string,
    isCrit = false,
    element?: ElementId,
    opts?: { skipEchoAmp?: boolean; source?: DamageSourceInfo }
  ) {
    if (e.hp <= 0) return;
    const ecoMult = this.player.ecoDolorTimer > 0 && !opts?.skipEchoAmp ? 4 : 1;
    let finalDmg = Math.round(amount * ecoMult * computeElementalMultiplier(element, e.element).mult);
    if (e.markedTimer > 0) {
      const tier = this.activePowers.ruin_mark?.specialTier ?? 0;
      finalDmg = Math.round(finalDmg * (1.4 + tier * 0.14));
    }
    if (e.vulnerableTimer > 0) {
      finalDmg = Math.round(finalDmg * 1.25);
    }
    if (
      isCrit &&
      e.shockTimer > 0 &&
      ((this.activePowers.eletrocussao?.level ?? 0) >= 4 || this.activePowers.eletrocussao?.ascended)
    ) {
      finalDmg = Math.round(finalDmg * 1.15);
    }
    if (e.protectedTimer && e.protectedTimer > 0 && e.kind !== 'protector') {
      finalDmg = Math.max(1, Math.round(finalDmg * 0.65));
    }

    let shieldAbsorbed = 0;
    let shieldBroken = false;
    if (e.eliteShield && e.eliteShield > 0) {
      shieldAbsorbed = Math.min(e.eliteShield, finalDmg);
      e.eliteShield -= shieldAbsorbed;
      finalDmg -= shieldAbsorbed;
      if (e.eliteShield <= 0) {
        e.eliteShield = 0;
        shieldBroken = true;
      }
    }

    const actualHpDmg = Math.min(Math.max(0, e.hp), Math.max(0, finalDmg));
    const appliedTotal = shieldAbsorbed + actualHpDmg;
    if (!e.isMinigameDummy && appliedTotal > 0) {
      this.recordDamageDealt(opts?.source, appliedTotal);
    }

    e.hp -= finalDmg;
    e.hitFlash = 0.1;
    const kbResist = ENEMY_CATALOG[e.kind].kbResist;
    e.knockbackX += kbX * kbResist;
    e.knockbackY += kbY * kbResist;

    if (shieldBroken) {
      soundEngine.playShieldBreak();
      this.spawnHitSparks(e.x, e.y, '#38bdf8', 9);
      this.spawnFloatingText(e.x, e.y - e.radius - 16, 'Escudo Quebrado!', '#38bdf8');
    }

    let vitalProc = false;
    if (e.vitalRuptureTimer > 0) {
      e.vitalRuptureStoredDmg += finalDmg;
      if (e.hp > 0 && e.vitalRuptureStoredDmg >= e.vitalRuptureThreshold) {
        e.vitalRuptureStoredDmg = 0;
        e.vitalRuptureTimer = 0;
        vitalProc = true;
      }
    }

    if (this.activeSaveData.settings.showDamageNumbers) {
      const shown = Math.max(1, Math.round(finalDmg > 0 ? finalDmg : amount));
      this.spawnFloatingText(
        e.x + (Math.random() - 0.5) * 10,
        e.y - e.radius - 6,
        isCrit ? `${shown}!` : `${shown}`,
        shieldBroken || (e.eliteShield && e.eliteShield > 0 && finalDmg === 0) ? '#38bdf8' : textColor
      );
    }
    this.spawnHitSparks(e.x, e.y, textColor, isCrit ? 7 : 4);

    if (e.hp <= 0) {
      this.killEnemy(e);
    } else {
      soundEngine.playHit();
      if (vitalProc) {
        const vrPower = this.activePowers.vital_rupture;
        const detDmg =
          (e.vitalRuptureDetonateDmg || vrPower?.damage || 36) + Math.round(finalDmg * 0.35);
        this.detonateVitalRuptureAt(e.x, e.y, detDmg, vrPower?.ascended ? 115 : 88);
      }
    }
  }

  private killEnemy(e: Enemy) {
    if (e.isMinigameDummy) {
      const idx = this.enemies.indexOf(e);
      if (idx !== -1) this.enemies.splice(idx, 1);
      soundEngine.playKill();
      this.spawnHitSparks(e.x, e.y, '#f97316', 10);
      if (this.activeMinigame && this.activeMinigame.id === 'training_dummies' && !this.activeMinigame.finished) {
        this.activeMinigame.score += 1;
        this.spawnFloatingText(e.x, e.y - 16, `Alvo ${this.activeMinigame.score}/${this.activeMinigame.targetScore}`, '#fbbf24');
        if (this.activeMinigame.score >= this.activeMinigame.targetScore) {
          this.finishMinigame(true);
        }
      }
      return;
    }

    this.encounteredEnemies.add(e.kind);
    this.enemyKillsByKind[e.kind] = (this.enemyKillsByKind[e.kind] ?? 0) + 1;

    if (e.isElite) {
      this.elitesDefeatedInRun += 1;
      this.bossBonusFragments += 5;
      this.onEliteDefeated?.(5);
      this.onLoreDiscovered?.('lore_elites');
      this.spawnFloatingText(e.x, e.y - 26, 'ELITE ABATIDO! +5 Frag.', '#facc15');
      if (e.eliteModifiers?.includes('explosive')) {
        this.spawnBossAoeHazard(e.x, e.y, 74, Math.round(e.damage * 1.2), 0.72, '#f97316', e.element);
      }
      if (Math.random() < 0.4) {
        this.healthDrops.push({ active: true, x: e.x - 6, y: e.y + 4, heal: 22, bobPhase: 0 });
      }
    }

    if (
      this.weaponMods.activeSynergies.includes('danca_espectral') &&
      this.activePowers.spectral_passage
    ) {
      this.activePowers.spectral_passage.cooldownTimer = Math.max(
        0,
        this.activePowers.spectral_passage.cooldownTimer - 0.35
      );
    }

    if (e.kind === 'bomber') {
      this.kills += 1;
      this.spawnGem(e.x, e.y, e.xpValue, 2);
      this.detonateBomber(e);
      if (
        this.activeWorldEvent &&
        this.activeWorldEvent.targetEnemyId === e.id &&
        (this.activeWorldEvent.kind === 'rare_creature' || this.activeWorldEvent.kind === 'elite_surge')
      ) {
        this.completeWorldEvent(true);
      }
      return;
    }

    const idx = this.enemies.indexOf(e);
    if (idx !== -1) {
      this.enemies.splice(idx, 1);
    }

    this.kills += 1;
    soundEngine.playKill();

    if (
      this.activeWorldEvent &&
      this.activeWorldEvent.targetEnemyId === e.id &&
      (this.activeWorldEvent.kind === 'rare_creature' || this.activeWorldEvent.kind === 'elite_surge')
    ) {
      this.completeWorldEvent(true);
    }

    if (e.kind === 'abyssal' || e.kind === 'brute' || e.kind === 'devourer' || e.kind === 'protector') {
      this.hitstopTimer = 0.03;
      this.addShake(0.18, 4.5);
    }

    if (e.vitalRuptureTimer > 0) {
      e.vitalRuptureTimer = 0;
      const vrPower = this.activePowers.vital_rupture;
      const detDmg =
        (e.vitalRuptureDetonateDmg || vrPower?.damage || 36) +
        Math.round(e.vitalRuptureStoredDmg * 0.45);
      this.detonateVitalRuptureAt(e.x, e.y, detDmg, vrPower?.ascended ? 115 : 88);
    }

    if (e.markedTimer > 0) {
      const ruinPower = this.activePowers.ruin_mark;
      const burstDmg = ruinPower ? Math.round(ruinPower.damage * 1.8) : 30;
      const burstR = 84;
      this.shockwaves.push({
        active: true,
        x: e.x,
        y: e.y,
        radius: 10,
        maxRadius: burstR,
        life: 0.28,
        maxLife: 0.28,
        color: '#f43f5e',
      });
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const other = this.enemies[i];
        if (!other || other.hp <= 0 || (other.mindControlledTimer ?? 0) > 0) continue;
        const dx = other.x - e.x;
        const dy = other.y - e.y;
        const d2 = dx * dx + dy * dy;
        if (d2 <= (burstR + other.radius) ** 2) {
          const dist = Math.max(1, Math.sqrt(d2));
          this.damageEnemy(other, burstDmg, (dx / dist) * 140, (dy / dist) * 140, '#f43f5e', false, 'sangue', {
            skipEchoAmp: true,
            source: { kind: 'power', id: 'ruin_mark' },
          });
        }
      }
      if (this.activeBoss) {
        const b = this.activeBoss;
        if ((b.x - e.x) ** 2 + (b.y - e.y) ** 2 <= (burstR + b.radius) ** 2) {
          this.damageBoss(burstDmg, '#f43f5e', false, 'sangue', {
            skipEchoAmp: true,
            source: { kind: 'power', id: 'ruin_mark' },
          });
        }
      }
    }

    const burstColor = ENEMY_CATALOG[e.kind]?.burstColor ?? '#e2e8f0';

    for (let i = 0; i < 11; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 110;
      this.spawnParticle(
        e.x,
        e.y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        i % 2 === 0 ? burstColor : '#e2e8f0',
        0.3 + Math.random() * 0.2,
        3
      );
    }

    const tier: 1 | 2 | 3 =
      e.kind === 'abyssal' ||
      e.kind === 'summoner' ||
      e.kind === 'brute' ||
      e.kind === 'devourer'
        ? 3
        : e.kind === 'automaton' ||
            e.kind === 'wraith' ||
            e.kind === 'spitter' ||
            e.kind === 'hunter'
          ? 2
          : 1;
    this.spawnGem(e.x, e.y, e.xpValue, tier);

    if (
      e.kind === 'abyssal' ||
      e.kind === 'devourer' ||
      ((e.kind === 'brute' || e.kind === 'automaton') && Math.random() < 0.16)
    ) {
      this.healthDrops.push({
        active: true,
        x: e.x + 8,
        y: e.y + 4,
        heal: 22,
        bobPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private spawnRegionBoss(isEndlessEcho = false) {
    const region = REGION_CATALOG[this.activeRegionId];
    this.spawnBoss(region.bossId, isEndlessEcho ? this.endlessBossesDefeated + 1 : undefined);
  }

  private spawnBoss(bossId: BossId, endlessCycle?: number) {
    const region = REGION_CATALOG[this.activeRegionId];
    const def = BOSS_CATALOG[bossId];
    const isEndless = typeof endlessCycle === 'number' && endlessCycle >= 1;
    const endlessScaling = isEndless
      ? computeEndlessScaling(this.endlessElapsedTime, this.endlessBossesDefeated)
      : null;

    const scaled = computeBossScaledStats(
      def,
      region.difficultyMult,
      this.activeDifficultyId,
      this.player.level,
      1,
      endlessScaling
        ? {
            hpMult: endlessScaling.bossHpMult,
            damageMult: endlessScaling.bossDamageMult,
            speedMult: endlessScaling.bossSpeedMult,
            armorBonus: endlessScaling.bossArmorBonus,
          }
        : undefined
    );
    const maxHp = scaled.maxHp;
    const phase1Cfg = def.phases[0];
    const ang = Math.random() * Math.PI * 2;
    const pad = WORLD_MARGIN + 65;
    const rawX = this.player.x + Math.cos(ang) * 410;
    const rawY = this.player.y + Math.sin(ang) * 410;
    const cycleLabel = isEndless ? `Ciclo Infinito ${getEndlessCycleRoman(endlessCycle)}` : undefined;

    this.activeBoss = {
      id: def.id,
      name: isEndless ? `${def.name} · ${getEndlessCycleRoman(endlessCycle)}` : def.name,
      title: def.title,
      category: def.category,
      x: Math.max(pad, Math.min(WORLD_SIZE - pad, rawX)),
      y: Math.max(pad, Math.min(WORLD_SIZE - pad, rawY)),
      vx: 0,
      vy: 0,
      radius: def.radius,
      scale: phase1Cfg.visualScale,
      hp: maxHp,
      maxHp,
      shield: 0,
      maxShield: Math.round(maxHp * 0.25),
      speed: scaled.speed,
      damage: scaled.damage,
      armor: scaled.armor,
      resistance: scaled.resistance,
      phase: 1,
      phaseName: phase1Cfg.name,
      clearedPhases: [],
      phaseInvulnTimer: 0.4,
      facing: 1,
      animTimer: 0,
      hitFlash: 0,
      aiState: 'positioning',
      aiStateTimer: 1.5,
      attackTimer: 1.6,
      currentAttackId: null,
      lastAttackId: null,
      attackCooldowns: {},
      comboQueue: [],
      windupDuration: 0,
      windupX: 0,
      windupY: 0,
      windupAngle: 0,
      patternIndex: 0,
      enraged: false,
      accentColor: def.accentColor,
      auraColor: phase1Cfg.auraColor,
      rootedTimer: 0,
      slowTimer: 0,
      bleedTimer: 0,
      bleedTickTimer: 0,
      bleedDamage: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      burnDamage: 0,
      shockTimer: 0,
      shockTickTimer: 0,
      shockDamage: 0,
      confusedTimer: 0,
      markedTimer: 0,
      vitalRuptureTimer: 0,
      vitalRuptureStoredDmg: 0,
      vitalRuptureThreshold: 0,
      vitalRuptureDetonateDmg: 0,
      orbitHitCooldown: 0,
      dashTimer: 0,
      dashDirX: 0,
      dashDirY: 0,
      leapStartX: 0,
      leapStartY: 0,
      leapTargetX: 0,
      leapTargetY: 0,
      leapDuration: 0,
      leapElapsed: 0,
      isLeaping: false,
      arenaEventTimer: 13,
      activeArenaEventName: null,
      activeArenaEventColor: null,
      arenaShiftTimer: 0,
      fightTime: 0,
      hitsTakenDuringFight: 0,
      burstWindowDmg: 0,
      burstWindowTimer: 0,
      vulnerableTimer: 0,
      endlessCycle,
    };
    this.endlessLastBossId = def.id;
    this.bossSpawnedThisRun = true;
    this.encounteredBosses.add(def.id);
    this.onBossEncountered?.(def.id);

    this.bossIntro = {
      name: def.name,
      title: def.title,
      category: def.category,
      accentColor: def.accentColor,
      cycleLabel,
    };
    this.bossIntroTimer = 2.8;
    this.bossIntroMaxTimer = 2.8;

    this.showBanner(
      isEndless
        ? `CHEFE INFINITO (${getEndlessCycleRoman(endlessCycle)}): ${def.name}`
        : `CHEFE: ${def.name} · ${phase1Cfg.name}`,
      4.0
    );
    this.addShake(0.38, 7);
    soundEngine.playBossSpawn();
    soundEngine.triggerBossAudioCue(def.audioProfile.spawnCueId, def.audioProfile.themeMusicKey);
    musicEngine.setTheme('boss', 1);
    this.emitHud();
  }

  private spawnBossTelegraph(
    shape: BossTelegraph['shape'],
    x: number,
    y: number,
    life: number,
    color: string,
    opts: Partial<Pick<BossTelegraph, 'angle' | 'radius' | 'length' | 'width' | 'coneArc' | 'label'>> = {}
  ) {
    const slot = this.bossTelegraphs.find((t) => !t.active);
    if (!slot) return;
    slot.active = true;
    slot.shape = shape;
    slot.x = x;
    slot.y = y;
    slot.angle = opts.angle ?? 0;
    slot.radius = opts.radius ?? 60;
    slot.length = opts.length ?? 280;
    slot.width = opts.width ?? 32;
    slot.coneArc = opts.coneArc ?? Math.PI * 0.55;
    slot.life = life;
    slot.maxLife = Math.max(0.1, life);
    slot.color = color;
    slot.label = opts.label;
  }

  private triggerBossArenaEvent(b: BossRuntimeState, eventDef: BossArenaEventDef) {
    b.activeArenaEventName = eventDef.name;
    b.activeArenaEventColor = eventDef.accentColor;
    this.arenaEventBanner = `EVENTO DE ARENA: ${eventDef.name}`;
    this.arenaEventBannerTimer = 3.8;
    this.arenaEventBannerMaxTimer = 3.8;
    soundEngine.playBossArenaEvent();

    const pad = WORLD_MARGIN + 50;
    if (eventDef.kind === 'dark_arena_shift') {
      b.arenaShiftTimer = eventDef.duration;
      // Spawn 3 telegraphed shadow zones near player
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2 + Math.random() * 0.8;
        const dist = 70 + Math.random() * 110;
        this.spawnBossAoeHazard(
          Math.max(pad, Math.min(WORLD_SIZE - pad, this.player.x + Math.cos(ang) * dist)),
          Math.max(pad, Math.min(WORLD_SIZE - pad, this.player.y + Math.sin(ang) * dist)),
          64,
          Math.round(b.damage * 1.15),
          1.25,
          eventDef.accentColor,
          getBossElement(b.id)
        );
      }
    } else if (eventDef.kind === 'hazard_storm') {
      for (let i = 0; i < 5; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 40 + Math.random() * 170;
        this.spawnBossAoeHazard(
          Math.max(pad, Math.min(WORLD_SIZE - pad, this.player.x + Math.cos(ang) * dist)),
          Math.max(pad, Math.min(WORLD_SIZE - pad, this.player.y + Math.sin(ang) * dist)),
          58,
          Math.round(b.damage * 1.1),
          1.15 + i * 0.22,
          eventDef.accentColor,
          getBossElement(b.id)
        );
      }
    } else if (eventDef.kind === 'minion_surge') {
      const def = BOSS_CATALOG[b.id];
      if (this.enemies.length < 88) {
        const count = b.phase === 3 ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + this.worldTime;
          const mx = b.x + Math.cos(ang) * 90;
          const my = b.y + Math.sin(ang) * 90;
          this.spawnEnemyAtPos(mx, my, def.summonKind, true);
          this.spawnHitSparks(mx, my, eventDef.accentColor, 8);
        }
      }
    } else if (eventDef.kind === 'barrier_overcharge') {
      const bonusShield = Math.round(b.maxHp * 0.08);
      b.shield = Math.min(b.maxShield, b.shield + bonusShield);
      this.shockwaves.push({
        active: true,
        x: b.x,
        y: b.y,
        radius: 18,
        maxRadius: 190,
        life: 0.42,
        maxLife: 0.42,
        color: eventDef.accentColor,
      });
    }
  }

  private spawnBossAoeHazard(
    x: number,
    y: number,
    radius: number,
    damage: number,
    delay: number,
    color: string,
    element?: ElementId
  ) {
    const slot = this.groundHazards.find((h) => !h.active);
    if (!slot) return;
    slot.active = true;
    slot.kind = 'boss_aoe';
    slot.x = x;
    slot.y = y;
    slot.radius = radius;
    slot.damage = damage;
    slot.life = delay;
    slot.maxLife = delay;
    slot.tickTimer = 99;
    slot.tickInterval = 99;
    slot.applySlow = false;
    slot.pullStrength = 0;
    slot.collapseDamage = 0;
    slot.element = element;
    slot.applyBurn = false;
    slot.applyVulnerable = false;
    slot.color = color;
  }

  private transitionBossToPhase(b: BossRuntimeState, nextPhase: 2 | 3) {
    const def = BOSS_CATALOG[b.id];
    const prevPhase = b.phase;
    const diffMult = DIFFICULTY_CATALOG[this.activeDifficultyId].rewardMult;

    // Grant immediate per-phase reward for clearing the previous phase!
    if (!b.clearedPhases.includes(prevPhase)) {
      b.clearedPhases.push(prevPhase);
      const basePhaseReward = def.phaseRewards[prevPhase - 1] ?? 15;
      const scaledReward = Math.max(5, Math.round(basePhaseReward * diffMult));
      this.bossPhaseFragmentsEarned += scaledReward;
      this.bossPhasesClearedCount += 1;
      this.onBossPhaseCleared?.(def.id, prevPhase, scaledReward, this.activeDifficultyId);
      this.spawnFloatingText(b.x, b.y - b.radius - 28, `Fase ${prevPhase} Superada! +${scaledReward} Frag.`, '#22d3ee');
    }

    const phaseCfg = def.phases[nextPhase - 1];
    b.phase = nextPhase;
    b.phaseName = phaseCfg.name;
    b.enraged = nextPhase === 3;
    b.scale = phaseCfg.visualScale;
    b.radius = Math.round(def.radius * phaseCfg.visualScale);
    b.auraColor = phaseCfg.auraColor;
    b.phaseInvulnTimer = 0.85;
    b.vulnerableTimer = 0;
    b.aiState = 'recovering';
    b.aiStateTimer = 0.65;
    b.currentAttackId = null;
    b.comboQueue = [];
    b.dashTimer = 0;
    b.isLeaping = false;

    if (phaseCfg.onEnterHealRatio && phaseCfg.onEnterHealRatio > 0) {
      const healAmt = Math.round(b.maxHp * phaseCfg.onEnterHealRatio);
      b.hp = Math.min(b.maxHp, b.hp + healAmt);
    }
    if (phaseCfg.onEnterShieldRatio && phaseCfg.onEnterShieldRatio > 0) {
      b.shield = Math.min(b.maxShield, b.shield + Math.round(b.maxHp * phaseCfg.onEnterShieldRatio));
    }

    // Cancel old telegraphs cleanly on phase transform
    for (const bt of this.bossTelegraphs) bt.active = false;
    for (const bb of this.bossBeams) bb.active = false;

    this.showBanner(phaseCfg.transitionBanner, 3.2);
    this.shockwaves.push({
      active: true,
      x: b.x,
      y: b.y,
      radius: 20,
      maxRadius: 240,
      life: 0.48,
      maxLife: 0.48,
      color: phaseCfg.auraColor,
    });
    this.addShake(0.35, 8);
    soundEngine.playBossPhaseTransform(nextPhase);
    soundEngine.triggerBossAudioCue(
      nextPhase === 2 ? def.audioProfile.phase2CueId : def.audioProfile.phase3CueId
    );
    musicEngine.setTheme('boss', nextPhase);

    if (phaseCfg.arenaEvent) {
      this.triggerBossArenaEvent(b, phaseCfg.arenaEvent);
    }
    this.emitHud();
  }

  private startBossAttackWindup(b: BossRuntimeState, attack: BossAttackDef) {
    const p = this.player;
    const def = BOSS_CATALOG[b.id];
    const diff = DIFFICULTY_CATALOG[this.activeDifficultyId];
    const phaseCfg = def.phases[b.phase - 1];
    const freqMult = phaseCfg.attackRateMult * diff.bossAttackFreqMult;

    b.aiState = 'windup';
    b.currentAttackId = attack.id;
    b.lastAttackId = attack.id;
    b.attackCooldowns[attack.id] = attack.cooldown / freqMult;

    const windup = Math.max(0.32, attack.windupTime / (0.85 + 0.15 * freqMult));
    b.aiStateTimer = windup;
    b.windupDuration = windup;
    b.windupAngle = Math.atan2(p.y - b.y, p.x - b.x);
    b.windupX = p.x;
    b.windupY = p.y;

    soundEngine.playBossWindup();

    // Create explicit fair telegraphs before hit!
    if (attack.type === 'charge_dash') {
      const dashDist = (attack.projectileSpeed ?? 380) * attack.executeTime;
      this.spawnBossTelegraph('line', b.x, b.y, windup, attack.visualColor, {
        angle: b.windupAngle,
        length: dashDist,
        width: b.radius * 2 + 10,
        label: attack.name,
      });
    } else if (attack.type === 'energy_beam') {
      this.spawnBossTelegraph('line', b.x, b.y, windup, attack.visualColor, {
        angle: b.windupAngle,
        length: 520,
        width: attack.areaRadius,
        label: attack.name,
      });
    } else if (attack.type === 'leap_slam') {
      this.spawnBossTelegraph('circle', p.x, p.y, windup + attack.executeTime, attack.visualColor, {
        radius: attack.areaRadius,
        label: attack.name,
      });
    } else if (attack.type === 'melee_cleave') {
      this.spawnBossTelegraph('cone', b.x, b.y, windup, attack.visualColor, {
        angle: b.windupAngle,
        radius: attack.areaRadius,
        coneArc: Math.PI * 0.72,
      });
    } else if (
      attack.type === 'shockwave_ring' ||
      attack.type === 'radial_explosion' ||
      attack.type === 'arena_shift'
    ) {
      this.spawnBossTelegraph('ring', b.x, b.y, windup, attack.visualColor, {
        radius: attack.areaRadius,
      });
    } else if (attack.type === 'aoe_zones' || attack.type === 'trap_field' || attack.type === 'sequence_combo') {
      this.spawnBossTelegraph('circle', p.x, p.y, windup, attack.visualColor, {
        radius: attack.areaRadius,
      });
    }
  }

  private executeBossAttack(b: BossRuntimeState, attack: BossAttackDef) {
    const p = this.player;
    const def = BOSS_CATALOG[b.id];
    const phaseCfg = def.phases[b.phase - 1];
    const hitDmg = Math.round(b.damage * attack.damageMult * phaseCfg.damageMult);
    const pad = WORLD_MARGIN + 40;

    b.aiState = 'executing';
    b.aiStateTimer = attack.executeTime;

    const bossElem = getBossElement(b.id);

    switch (attack.type) {
      case 'projectile_barrage': {
        const count = (attack.projectileCount ?? 8) + (b.phase - 1) * 3;
        const speed = (attack.projectileSpeed ?? 230) + b.phase * 18;
        const baseAng = Math.atan2(p.y - b.y, p.x - b.x);
        for (let i = 0; i < count; i++) {
          const ang = baseAng + (i / count) * Math.PI * 2;
          this.spawnEnemyProjectile(b.x, b.y, ang, speed, hitDmg, attack.visualColor, 0, false, bossElem);
        }
        soundEngine.playDarkCast();
        break;
      }
      case 'homing_orbs': {
        const count = (attack.projectileCount ?? 4) + (b.phase - 1);
        const speed = (attack.projectileSpeed ?? 185) + b.phase * 12;
        const baseAng = Math.atan2(p.y - b.y, p.x - b.x);
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 0.42;
          this.spawnEnemyProjectile(
            b.x,
            b.y,
            baseAng + spread,
            speed,
            hitDmg,
            attack.visualColor,
            2.4,
            attack.additionalEffect === 'slow',
            bossElem
          );
        }
        soundEngine.playDarkCast();
        break;
      }
      case 'radial_explosion':
      case 'shockwave_ring': {
        this.shockwaves.push({
          active: true,
          x: b.x,
          y: b.y,
          radius: 18,
          maxRadius: attack.areaRadius,
          life: 0.36,
          maxLife: 0.36,
          color: attack.visualColor,
        });
        this.addShake(0.24, 6);
        soundEngine.playBossSlam();
        const dist = Math.hypot(p.x - b.x, p.y - b.y);
        if (dist <= attack.areaRadius + p.radius - 4 && p.invulnTimer <= 0) {
          this.damagePlayer(hitDmg, b.x, b.y, false, bossElem);
        }
        break;
      }
      case 'melee_cleave': {
        this.shockwaves.push({
          active: true,
          x: b.x + Math.cos(b.windupAngle) * 44,
          y: b.y + Math.sin(b.windupAngle) * 44,
          radius: 16,
          maxRadius: attack.areaRadius * 0.72,
          life: 0.25,
          maxLife: 0.25,
          color: attack.visualColor,
        });
        soundEngine.playBossSlam();
        const dx = p.x - b.x;
        const dy = p.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= attack.areaRadius + p.radius) {
          const ang = Math.atan2(dy, dx);
          let diff = ang - b.windupAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) <= Math.PI * 0.42 && p.invulnTimer <= 0) {
            this.damagePlayer(hitDmg, b.x, b.y, false, bossElem);
          }
        }
        break;
      }
      case 'charge_dash': {
        b.dashTimer = attack.executeTime;
        b.dashDirX = Math.cos(b.windupAngle);
        b.dashDirY = Math.sin(b.windupAngle);
        this.spawnHitSparks(b.x, b.y, attack.visualColor, 12);
        soundEngine.playDash();
        break;
      }
      case 'leap_slam': {
        b.isLeaping = true;
        b.leapStartX = b.x;
        b.leapStartY = b.y;
        b.leapTargetX = Math.max(pad, Math.min(WORLD_SIZE - pad, b.windupX));
        b.leapTargetY = Math.max(pad, Math.min(WORLD_SIZE - pad, b.windupY));
        b.leapDuration = attack.executeTime;
        b.leapElapsed = 0;
        soundEngine.playDash();
        break;
      }
      case 'aoe_zones':
      case 'sequence_combo': {
        const count = (attack.projectileCount ?? 3) + (b.phase - 1);
        for (let i = 0; i < count; i++) {
          const offsetAng = Math.random() * Math.PI * 2;
          const offsetDist = i === 0 ? 0 : 65 + Math.random() * 95;
          const zx = Math.max(pad, Math.min(WORLD_SIZE - pad, b.windupX + Math.cos(offsetAng) * offsetDist));
          const zy = Math.max(pad, Math.min(WORLD_SIZE - pad, b.windupY + Math.sin(offsetAng) * offsetDist));
          this.spawnBossAoeHazard(zx, zy, attack.areaRadius, hitDmg, 0.95, attack.visualColor, bossElem);
        }
        soundEngine.playSpit();
        break;
      }
      case 'trap_field': {
        const count = (attack.projectileCount ?? 4) + (b.phase >= 3 ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const slot = this.groundHazards.find((h) => !h.active);
          if (!slot) break;
          const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
          const dist = 55 + Math.random() * 110;
          slot.active = true;
          slot.kind = 'boss_trap';
          slot.x = Math.max(pad, Math.min(WORLD_SIZE - pad, b.windupX + Math.cos(ang) * dist));
          slot.y = Math.max(pad, Math.min(WORLD_SIZE - pad, b.windupY + Math.sin(ang) * dist));
          slot.radius = attack.areaRadius;
          slot.damage = hitDmg;
          slot.life = 5.5;
          slot.maxLife = 5.5;
          slot.tickTimer = 0.2;
          slot.tickInterval = 0.75;
          slot.applySlow = attack.additionalEffect === 'slow';
          slot.pullStrength = 0;
          slot.collapseDamage = 0;
          slot.element = bossElem;
          slot.applyBurn = false;
          slot.applyVulnerable = false;
          slot.color = attack.visualColor;
        }
        soundEngine.playBossTrap();
        break;
      }
      case 'energy_beam': {
        const beam = this.bossBeams.find((bm) => !bm.active);
        if (beam) {
          beam.active = true;
          beam.x = b.x;
          beam.y = b.y;
          beam.angle = b.windupAngle;
          beam.length = 520;
          beam.width = attack.areaRadius;
          beam.damage = hitDmg;
          beam.life = attack.executeTime;
          beam.maxLife = attack.executeTime;
          beam.tickTimer = 0.05;
          beam.color = attack.visualColor;
          beam.element = bossElem;
        }
        soundEngine.playBossBeam();
        break;
      }
      case 'summon_minions': {
        const count = (attack.projectileCount ?? 2) + (b.phase === 3 ? 1 : 0);
        if (this.enemies.length < 88) {
          for (let s = 0; s < count; s++) {
            const ang = (s / count) * Math.PI * 2 + this.worldTime;
            const mx = b.x + Math.cos(ang) * 65;
            const my = b.y + Math.sin(ang) * 65;
            this.spawnEnemyAtPos(mx, my, def.summonKind, true);
            this.spawnHitSparks(mx, my, attack.visualColor, 8);
          }
        }
        soundEngine.playDarkCast();
        break;
      }
      case 'arena_shift': {
        b.arenaShiftTimer = 6.0;
        b.shield = Math.min(b.maxShield, b.shield + Math.round(b.maxHp * 0.07));
        this.shockwaves.push({
          active: true,
          x: b.x,
          y: b.y,
          radius: 18,
          maxRadius: attack.areaRadius,
          life: 0.45,
          maxLife: 0.45,
          color: attack.visualColor,
        });
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2 + this.worldTime;
          this.spawnBossAoeHazard(
            Math.max(pad, Math.min(WORLD_SIZE - pad, p.x + Math.cos(ang) * 90)),
            Math.max(pad, Math.min(WORLD_SIZE - pad, p.y + Math.sin(ang) * 90)),
            60,
            hitDmg,
            1.15,
            attack.visualColor,
            bossElem
          );
        }
        soundEngine.playBossArenaEvent();
        break;
      }
    }

    if (attack.comboFollowupId && b.phase >= 2) {
      b.comboQueue.push(attack.comboFollowupId);
    }
  }

  private updateBoss(dt: number) {
    const b = this.activeBoss;
    if (!b) return;
    const p = this.player;
    const def = BOSS_CATALOG[b.id];
    const diff = DIFFICULTY_CATALOG[this.activeDifficultyId];
    const phaseCfg = def.phases[b.phase - 1];

    b.animTimer += dt;
    b.fightTime += dt;
    if (b.hitFlash > 0) b.hitFlash -= dt;
    if (b.phaseInvulnTimer > 0) b.phaseInvulnTimer = Math.max(0, b.phaseInvulnTimer - dt);
    if (b.vulnerableTimer > 0) b.vulnerableTimer = Math.max(0, b.vulnerableTimer - dt);
    if (b.confusedTimer > 0) b.confusedTimer = Math.max(0, b.confusedTimer - dt);
    if (b.rootedTimer > 0) b.rootedTimer -= dt;
    if (b.slowTimer > 0) b.slowTimer -= dt;
    if (b.markedTimer > 0) b.markedTimer -= dt;
    if (b.vitalRuptureTimer > 0) b.vitalRuptureTimer = Math.max(0, b.vitalRuptureTimer - dt);
    if (b.orbitHitCooldown > 0) b.orbitHitCooldown -= dt;
    if (b.arenaShiftTimer > 0) b.arenaShiftTimer = Math.max(0, b.arenaShiftTimer - dt);

    if (b.burstWindowTimer > 0) {
      b.burstWindowTimer -= dt;
      if (b.burstWindowTimer <= 0) {
        b.burstWindowDmg = 0;
      }
    }

    for (const key of Object.keys(b.attackCooldowns)) {
      if (b.attackCooldowns[key] > 0) {
        b.attackCooldowns[key] = Math.max(0, b.attackCooldowns[key] - dt);
      }
    }

    if (b.bleedTimer > 0) {
      b.bleedTimer -= dt;
      b.bleedTickTimer -= dt;
      if (b.bleedTickTimer <= 0) {
        b.bleedTickTimer = 0.65;
        this.damageBoss(b.bleedDamage, '#f87171', false, 'sangue', {
          skipEchoAmp: true,
          source: b.bleedSource,
        });
        if (!this.activeBoss) return;
      }
    }

    if (b.burnTimer > 0) {
      b.burnTimer -= dt;
      b.burnTickTimer -= dt;
      if (b.burnTickTimer <= 0) {
        b.burnTickTimer = 0.65;
        this.damageBoss(Math.max(4, b.burnDamage), '#f97316', false, 'sangue', {
          skipEchoAmp: true,
          source: b.burnSource,
        });
        if (!this.activeBoss) return;
      }
    }

    if (b.shockTimer > 0) {
      b.shockTimer -= dt;
      b.shockTickTimer -= dt;
      if (b.shockTickTimer <= 0) {
        b.shockTickTimer = 0.62;
        this.damageBoss(Math.max(4, b.shockDamage), '#22d3ee', false, 'energia', {
          skipEchoAmp: true,
          source: b.shockSource,
        });
        if (!this.activeBoss) return;
      }
    }

    // Periodic arena event inside boss encounter
    b.arenaEventTimer -= dt;
    if (b.arenaEventTimer <= 0 && def.periodicArenaEvents.length > 0) {
      b.arenaEventTimer = b.phase === 3 ? 11 : 14;
      const evt = def.periodicArenaEvents[Math.floor(Math.random() * def.periodicArenaEvents.length)];
      if (evt) {
        this.triggerBossArenaEvent(b, evt);
      }
    }

    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const dirX = dx / dist;
    const dirY = dy / dist;
    if (b.aiState === 'positioning') {
      b.facing = dx >= 0 ? 1 : -1;
    }

    const slowMult = b.slowTimer > 0 ? 0.72 : 1.0;
    const pad = WORLD_MARGIN + b.radius;

    // Movement & Leaping / Dashing
    if (b.isLeaping) {
      b.leapElapsed += dt;
      const t = Math.min(1, b.leapElapsed / Math.max(0.1, b.leapDuration));
      b.x = b.leapStartX + (b.leapTargetX - b.leapStartX) * t;
      b.y = b.leapStartY + (b.leapTargetY - b.leapStartY) * t;
      if (t >= 1) {
        b.isLeaping = false;
        const atk = def.attacks.find((a) => a.id === b.currentAttackId);
        const slamR = atk?.areaRadius ?? 115;
        const slamDmg = Math.round(b.damage * (atk?.damageMult ?? 1.35) * phaseCfg.damageMult);
        this.shockwaves.push({
          active: true,
          x: b.x,
          y: b.y,
          radius: 18,
          maxRadius: slamR,
          life: 0.36,
          maxLife: 0.36,
          color: phaseCfg.auraColor,
        });
        this.addShake(0.28, 7);
        soundEngine.playBossSlam();
        if (Math.hypot(p.x - b.x, p.y - b.y) <= slamR + p.radius - 4 && p.invulnTimer <= 0) {
          this.damagePlayer(slamDmg, b.x, b.y, false, getBossElement(b.id));
        }
      }
    } else if (b.dashTimer > 0) {
      b.dashTimer -= dt;
      const atk = def.attacks.find((a) => a.id === b.currentAttackId);
      const dashSpeed = atk?.projectileSpeed ?? 390;
      b.x += b.dashDirX * dashSpeed * slowMult * dt;
      b.y += b.dashDirY * dashSpeed * slowMult * dt;
      if (Math.random() < 0.75) {
        this.spawnParticle(b.x, b.y, 0, 0, phaseCfg.auraColor, 0.25, 4);
      }
    } else if (b.aiState === 'positioning' && b.rootedTimer <= 0) {
      // Distance-aware archetype positioning
      const moveSpeed = b.speed * phaseCfg.speedMult * slowMult;
      if (def.behaviorArchetype === 'artillery' && dist < phaseCfg.preferredRange - 35) {
        // Kiter/artillery backs off slightly while strafing
        b.x -= dirX * moveSpeed * 0.55 * dt;
        b.y -= dirY * moveSpeed * 0.55 * dt;
      } else if (dist > phaseCfg.preferredRange * 0.85 || def.behaviorArchetype === 'colossus' || def.behaviorArchetype === 'predator') {
        b.x += dirX * moveSpeed * dt;
        b.y += dirY * moveSpeed * dt;
      } else {
        // Strafe smoothly around player at preferred range
        b.x += -dirY * moveSpeed * 0.6 * dt;
        b.y += dirX * moveSpeed * 0.6 * dt;
      }
    }

    b.x = Math.max(pad, Math.min(WORLD_SIZE - pad, b.x));
    b.y = Math.max(pad, Math.min(WORLD_SIZE - pad, b.y));

    if (
      !b.isLeaping &&
      (p.x - b.x) ** 2 + (p.y - b.y) ** 2 <= (p.radius + b.radius - 2) ** 2 &&
      p.invulnTimer <= 0
    ) {
      this.damagePlayer(b.damage, b.x, b.y, false, getBossElement(b.id));
    }

    // State Machine: positioning -> windup -> executing -> recovering -> positioning
    b.aiStateTimer -= dt;
    if (b.aiState === 'positioning') {
      b.attackTimer -= dt * phaseCfg.attackRateMult * diff.bossAttackFreqMult;
      if (b.attackTimer <= 0) {
        let nextAttack: BossAttackDef | null = null;
        if (b.comboQueue.length > 0) {
          const cid = b.comboQueue.shift();
          nextAttack = def.attacks.find((a) => a.id === cid) ?? null;
        }
        if (!nextAttack) {
          nextAttack = pickNextBossAttack(
            def.attacks,
            b.phase,
            dist,
            b.attackCooldowns,
            b.lastAttackId
          );
        }
        if (nextAttack) {
          this.startBossAttackWindup(b, nextAttack);
        } else {
          b.attackTimer = 0.8;
        }
      }
    } else if (b.aiState === 'windup' && b.aiStateTimer <= 0) {
      const atk = def.attacks.find((a) => a.id === b.currentAttackId);
      if (atk) {
        this.executeBossAttack(b, atk);
      } else {
        b.aiState = 'recovering';
        b.aiStateTimer = 0.4;
      }
    } else if (b.aiState === 'executing' && b.aiStateTimer <= 0) {
      const atk = def.attacks.find((a) => a.id === b.currentAttackId);
      b.aiState = 'recovering';
      b.aiStateTimer = b.comboQueue.length > 0 ? 0.2 : (atk?.recoverTime ?? 0.45);
      // Heavy attacks open a tactical counter-attack vulnerability window
      if (
        b.comboQueue.length === 0 &&
        atk &&
        (atk.type === 'leap_slam' ||
          atk.type === 'charge_dash' ||
          atk.type === 'energy_beam' ||
          atk.type === 'arena_shift' ||
          atk.type === 'sequence_combo')
      ) {
        b.vulnerableTimer = Math.max(b.vulnerableTimer, 2.2);
      }
    } else if (b.aiState === 'recovering' && b.aiStateTimer <= 0) {
      b.aiState = 'positioning';
      b.currentAttackId = null;
      if (b.comboQueue.length > 0) {
        b.attackTimer = 0.15;
      } else {
        b.attackTimer = b.phase === 3 ? 1.55 : b.phase === 2 ? 1.95 : 2.35;
      }
    }
  }

  private damageBoss(
    amount: number,
    textColor: string,
    isCrit = false,
    element?: ElementId,
    opts?: { skipEchoAmp?: boolean; source?: DamageSourceInfo }
  ) {
    const b = this.activeBoss;
    if (!b || b.hp <= 0) return;

    const def = BOSS_CATALOG[b.id];
    const phaseCfg = def.phases[b.phase - 1];
    const markTier = this.activePowers.ruin_mark?.specialTier ?? 0;
    const ecoMult = this.player.ecoDolorTimer > 0 && !opts?.skipEchoAmp ? 4 : 1;
    const elemScaled = Math.round(
      amount * ecoMult * computeElementalMultiplier(element, getBossElement(b.id)).mult
    );

    if (b.burstWindowTimer <= 0) {
      b.burstWindowTimer = 0.35;
      b.burstWindowDmg = 0;
    }

    const res = computeBossDamageTaken({
      rawAmount: elemScaled,
      isMarked: b.markedTimer > 0,
      markTier,
      bossArmor: b.armor,
      bossResistance: b.resistance,
      phaseArmorBonus: phaseCfg.armorBonus,
      phaseResistanceBonus: phaseCfg.resistanceBonus,
      maxHp: b.maxHp,
      currentHp: b.hp,
      currentShield: b.shield,
      phase: b.phase,
      phaseInvulnTimer: b.phaseInvulnTimer,
      burstWindowDmg: b.burstWindowDmg,
      isVulnerable: b.vulnerableTimer > 0,
    });

    if (res.appliedTotal <= 0) {
      return;
    }

    this.recordDamageDealt(opts?.source, res.appliedTotal);
    b.shield = res.nextShield;
    b.hp = res.nextHp;
    b.burstWindowDmg = res.nextBurstWindowDmg;
    b.hitFlash = 0.08;

    let bossVitalProc = false;
    if (b.vitalRuptureTimer > 0) {
      b.vitalRuptureStoredDmg += res.appliedTotal;
      if (b.hp > 0 && b.vitalRuptureStoredDmg >= b.vitalRuptureThreshold) {
        b.vitalRuptureStoredDmg = 0;
        b.vitalRuptureTimer = 0;
        bossVitalProc = true;
      }
    }

    if (this.activeSaveData.settings.showDamageNumbers) {
      this.spawnFloatingText(
        b.x + (Math.random() - 0.5) * 18,
        b.y - b.radius - 10,
        isCrit ? `${res.appliedTotal}!` : `${res.appliedTotal}`,
        res.shieldAbsorbed > 0 && res.hpDamage === 0 ? '#38bdf8' : textColor
      );
    }
    this.spawnHitSparks(b.x, b.y, textColor, isCrit ? 7 : 4);

    if (bossVitalProc) {
      const vrPower = this.activePowers.vital_rupture;
      const detDmg =
        (b.vitalRuptureDetonateDmg || vrPower?.damage || 45) +
        Math.round(res.appliedTotal * 0.4);
      this.detonateVitalRuptureAt(b.x, b.y, detDmg, vrPower?.ascended ? 125 : 96);
      if (!this.activeBoss) return;
    }

    if (res.crossedPhaseTo) {
      this.transitionBossToPhase(b, res.crossedPhaseTo);
      return;
    }

    if (b.hp <= 0) {
      this.killBoss();
    } else {
      soundEngine.playHit();
    }
  }

  private killBoss() {
    const b = this.activeBoss;
    if (!b) return;
    const region = REGION_CATALOG[this.activeRegionId];
    const def = BOSS_CATALOG[b.id];
    const diffMult = DIFFICULTY_CATALOG[this.activeDifficultyId].rewardMult;

    // Award Phase 3 clear reward + final defeat bonus
    if (!b.clearedPhases.includes(b.phase)) {
      b.clearedPhases.push(b.phase);
      const p3Base = def.phaseRewards[2] ?? 25;
      const p3Scaled = Math.max(8, Math.round(p3Base * diffMult));
      this.bossPhaseFragmentsEarned += p3Scaled;
      this.bossPhasesClearedCount += 1;
      this.onBossPhaseCleared?.(def.id, b.phase, p3Scaled, this.activeDifficultyId);
    }

    const defeatBonus = Math.max(10, Math.round(def.defeatBonusFragments * diffMult));
    const killTime = b.fightTime;
    const hitsTaken = b.hitsTakenDuringFight;
    this.bossKillTimeInRun =
      this.bossKillTimeInRun === null ? killTime : Math.min(this.bossKillTimeInRun, killTime);
    this.bossHitsTakenInRun =
      this.bossHitsTakenInRun === null ? hitsTaken : Math.min(this.bossHitsTakenInRun, hitsTaken);
    if (!this.defeatedBossIdsInRun.includes(def.id)) {
      this.defeatedBossIdsInRun.push(def.id);
    }

    this.kills += 1;
    this.hitstopTimer = 0.09;
    this.addShake(0.5, 10);
    soundEngine.playBossDefeat();
    soundEngine.triggerBossAudioCue(def.audioProfile.defeatCueId);

    for (const bt of this.bossTelegraphs) bt.active = false;
    for (const bb of this.bossBeams) bb.active = false;
    for (const ep of this.enemyProjectiles) ep.active = false;

    // Dissolve boss-summoned minions cleanly upon guardian defeat
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.isSummoned) {
        this.spawnHitSparks(e.x, e.y, def.accentColor, 5);
        this.enemies.splice(i, 1);
      }
    }

    this.shockwaves.push({
      active: true,
      x: b.x,
      y: b.y,
      radius: 22,
      maxRadius: 260,
      life: 0.6,
      maxLife: 0.6,
      color: def.accentColor,
    });
    for (let i = 0; i < 40; i++) {
      const ang = (i / 40) * Math.PI * 2;
      const spd = 110 + Math.random() * 200;
      this.spawnParticle(
        b.x,
        b.y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        i % 2 === 0 ? def.accentColor : '#fbbf24',
        0.58,
        4.5
      );
    }

    for (let g = 0; g < 6; g++) {
      const ang = (g / 6) * Math.PI * 2;
      this.spawnGem(
        b.x + Math.cos(ang) * 26,
        b.y + Math.sin(ang) * 26,
        Math.ceil(def.xpReward / 6),
        3
      );
    }
    this.healthDrops.push({
      active: true,
      x: b.x,
      y: b.y,
      heal: 45,
      bobPhase: 0,
    });

    this.bossDefeatedName = def.name;
    if (region.nextRegionId) {
      this.unlockedRegionName = REGION_CATALOG[region.nextRegionId].name;
    }

    this.activeBoss = null;
    this.bossIntro = null;
    this.bossIntroTimer = 0;
    musicEngine.setTheme(this.activeRegionId, 1);

    if (!this.endlessMode) {
      this.bossDefeatSeq = {
        timer: 1.35,
        sparkTimer: 0.05,
        bossId: def.id,
        killTime,
        hitsTaken,
        x: b.x,
        y: b.y,
      };
      this.showBanner(`${def.name} Derrotado!`, 3.5);
      this.emitHud();
      return;
    }

    // Endless Mode: register recurring boss victory, heal 35%, grant scaled fragments, reset 2-min timer
    this.endlessBossesDefeated += 1;
    this.endlessBossStreak += 1;
    this.endlessMaxBossStreak = Math.max(this.endlessMaxBossStreak, this.endlessBossStreak);
    this.endlessBossSpawnTimer = ENDLESS_BOSS_INTERVAL_SECONDS;
    this.endlessBossWarningShown = false;

    const cycleNum = b.endlessCycle ?? this.endlessBossesDefeated;
    const endlessBonus = computeEndlessBossFragmentReward(
      def.defeatBonusFragments + def.fragmentReward * 0.4,
      cycleNum,
      region.fragmentMultiplier,
      diffMult
    );
    this.bossBonusFragments += endlessBonus;
    this.player.hp = Math.min(
      this.player.maxHp,
      this.player.hp + Math.round(this.player.maxHp * 0.35)
    );
    this.bossRewardsGranted.add(def.id);

    this.onBossDefeated?.({
      bossId: def.id,
      regionId: region.id,
      nextRegionId: region.nextRegionId,
      defeatBonusFragments: endlessBonus,
      difficultyId: this.activeDifficultyId,
      killTime,
      hitsTaken,
      newlyUnlockedWeapons: [],
      newlyUnlockedPowers: [],
      bonusRerollsGained: 0,
      statUpgradesGained: {},
    });
    const nextMins = Math.floor(ENDLESS_BOSS_INTERVAL_SECONDS / 60);
    const nextSecs = Math.floor(ENDLESS_BOSS_INTERVAL_SECONDS % 60);
    const nextTimerLabel = `${nextMins}:${String(nextSecs).padStart(2, '0')}`;
    this.showBanner(
      `${def.name} (${getEndlessCycleRoman(cycleNum)}) Abatido! +${endlessBonus} Frag. · Próximo Chefe em ${nextTimerLabel}`,
      4.4
    );
    this.emitHud();
  }

  private finalizeBossVictory() {
    const seq = this.bossDefeatSeq;
    this.bossDefeatSeq = null;
    if (!seq) return;

    const region = REGION_CATALOG[this.activeRegionId];
    const def = BOSS_CATALOG[seq.bossId];
    const diffDef = DIFFICULTY_CATALOG[this.activeDifficultyId];
    const defeatBonus = Math.max(10, Math.round(def.defeatBonusFragments * diffDef.rewardMult));

    const alreadyRewarded = this.bossRewardsGranted.has(def.id);
    this.bossRewardsGranted.add(def.id);

    const outcome = alreadyRewarded
      ? {
          fragmentsGained: defeatBonus,
          newlyUnlockedWeapons: [] as WeaponId[],
          newlyUnlockedPowers: [] as PowerId[],
          bonusRerollsGained: 0,
          statUpgradesGained: {} as Partial<Record<PermanentStatId, number>>,
          rewardItems: [
            {
              label: `+${defeatBonus} Fragmentos de Vitória`,
              category: 'guaranteed' as const,
              accentColor: '#22d3ee',
            },
          ],
        }
      : rollBossDefeatRewards(def.id, this.activeSaveData, defeatBonus);

    this.bossBonusFragments += outcome.fragmentsGained;

    const nextRegionName = region.nextRegionId
      ? REGION_CATALOG[region.nextRegionId].name
      : null;

    const dmgSummary = this.getDamageHighlights();
    this.bossVictorySummary = {
      bossId: def.id,
      bossName: def.name,
      bossTitle: def.title,
      difficultyName: diffDef.name,
      fightTime: seq.killTime,
      hitsTaken: seq.hitsTaken,
      fragmentsGained: outcome.fragmentsGained,
      unlockedRegionId: region.nextRegionId,
      unlockedRegionName: nextRegionName,
      newlyUnlockedWeapons: outcome.newlyUnlockedWeapons,
      newlyUnlockedPowers: outcome.newlyUnlockedPowers,
      rewards: outcome.rewardItems,
      totalDamageDealt: dmgSummary.totalDamageDealt,
      damageTaken: dmgSummary.damageTaken,
      topWeaponName: dmgSummary.topWeaponName,
      topPowerName: dmgSummary.topPowerName,
    };

    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.status = 'VICTORY';
    musicEngine.setTheme('victory', 1);

    this.onBossDefeated?.({
      bossId: def.id,
      regionId: region.id,
      nextRegionId: region.nextRegionId,
      defeatBonusFragments: outcome.fragmentsGained,
      difficultyId: this.activeDifficultyId,
      killTime: seq.killTime,
      hitsTaken: seq.hitsTaken,
      newlyUnlockedWeapons: outcome.newlyUnlockedWeapons,
      newlyUnlockedPowers: outcome.newlyUnlockedPowers,
      bonusRerollsGained: outcome.bonusRerollsGained,
      statUpgradesGained: outcome.statUpgradesGained,
    });
    this.emitHud();
  }

  private damagePlayer(
    amount: number,
    sourceX: number,
    sourceY: number,
    _isProjectile = false,
    attackerElement?: ElementId
  ) {
    const p = this.player;
    if (p.dodgeChance > 0 && Math.random() < p.dodgeChance) {
      p.invulnTimer = 0.25;
      this.spawnHitSparks(p.x, p.y, '#38bdf8', 5);
      this.spawnFloatingText(p.x, p.y - 24, 'Esquiva!', '#38bdf8');
      return;
    }

    const elemMatchup = computeElementalMultiplier(attackerElement, p.element);
    let decayBossMult = 1;
    if (p.decayFogTimer > 0 && this.activeBoss) {
      const b = this.activeBoss;
      const inScreenRange =
        Math.hypot(b.x - p.x, b.y - p.y) <= Math.max(this.viewW, this.viewH) * 0.65;
      const isBossHit =
        inScreenRange &&
        ((sourceX - b.x) ** 2 + (sourceY - b.y) ** 2 <= 96 * 96 ||
          attackerElement === getBossElement(b.id));
      if (isBossHit) {
        decayBossMult = 0.85;
      }
    }
    const elemAdjustedAmount = Math.max(
      1,
      Math.round(amount * elemMatchup.mult * decayBossMult)
    );
    let mitigated = Math.max(
      2,
      Math.round((elemAdjustedAmount - p.armor) * (1 - p.damageReduction))
    );
    if (p.shield > 0) {
      const absorbed = Math.min(p.shield, mitigated);
      p.shield -= absorbed;
      mitigated -= absorbed;
      this.spawnHitSparks(p.x, p.y, '#f43f5e', 5);
      if (p.shield <= 0) {
        p.shield = 0;
        p.shieldTimer = 0;
        p.damageReduction = 0;
        p.thornsDamage = 0;
        soundEngine.playShieldBreak();
        const ba = this.activePowers.armadura_de_sangue;
        if (ba && (ba.level >= 4 || ba.ascended)) {
          this.triggerBloodArmorBurst(ba);
        }
      }
    }

    if (p.thornsDamage > 0) {
      const applyBleed = (this.activePowers.armadura_de_sangue?.level ?? 0) >= 5;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if ((e.mindControlledTimer ?? 0) > 0) continue;
        if ((e.x - sourceX) ** 2 + (e.y - sourceY) ** 2 <= 62 * 62) {
          if (applyBleed) {
            e.bleedTimer = Math.max(e.bleedTimer, 2.2);
            e.bleedTickTimer = Math.min(e.bleedTickTimer || 0.6, 0.6);
            e.bleedDamage = Math.max(5, Math.round(p.thornsDamage * 0.3));
            e.bleedSource = { kind: 'power', id: 'armadura_de_sangue' };
          }
          this.damageEnemy(e, p.thornsDamage, 0, 0, '#fb7185', false, 'sangue', {
            skipEchoAmp: true,
            source: { kind: 'power', id: 'armadura_de_sangue' },
          });
        }
      }
    }

    // Vínculo de Sangue: divide damage received 50/50 with linked target
    if (p.bloodLinkTimer > 0 && mitigated > 1) {
      if (p.bloodLinkIsBoss && this.activeBoss && this.activeBoss.hp > 0) {
        const shared = Math.max(1, Math.floor(mitigated * 0.5));
        mitigated = Math.max(1, mitigated - shared);
        this.damageBoss(shared, '#ef4444', false, 'sangue', {
          skipEchoAmp: true,
          source: { kind: 'skill', id: 'vinculo_sangue' },
        });
        if (this.activeBoss) {
          this.spawnHitSparks(this.activeBoss.x, this.activeBoss.y, '#ef4444', 6);
          this.spawnFloatingText(
            this.activeBoss.x,
            this.activeBoss.y - this.activeBoss.radius - 16,
            `-${shared} (Vínculo)`,
            '#ef4444'
          );
        }
      } else if (p.bloodLinkEnemyId !== null) {
        const linked = this.enemies.find(
          (cand) => cand.id === p.bloodLinkEnemyId && cand.hp > 0
        );
        if (linked) {
          const shared = Math.max(1, Math.floor(mitigated * 0.5));
          mitigated = Math.max(1, mitigated - shared);
          this.damageEnemy(linked, shared, 0, 0, '#ef4444', false, 'sangue', {
            skipEchoAmp: true,
            source: { kind: 'skill', id: 'vinculo_sangue' },
          });
          this.spawnHitSparks(linked.x, linked.y, '#ef4444', 6);
          this.spawnFloatingText(
            linked.x,
            linked.y - linked.radius - 14,
            `-${shared} (Vínculo)`,
            '#ef4444'
          );
        }
      }
    }

    p.hp = Math.max(0, p.hp - mitigated);
    if (!this.activeMinigame && mitigated > 0) {
      this.damageTakenInRun += mitigated;
    }
    p.invulnTimer = 0.55;
    p.hitFlashTimer = 0.16;
    if (this.activeBoss) {
      this.activeBoss.hitsTakenDuringFight += 1;
    }
    if (p.maxHp > 0) {
      this.minHpReachedRatio = Math.min(this.minHpReachedRatio, p.hp / p.maxHp);
    }

    soundEngine.playPlayerHit();
    this.addShake(0.22, 6);

    if (this.activeSaveData.settings.showDamageNumbers && mitigated > 0) {
      this.spawnFloatingText(p.x, p.y - 24, `-${mitigated}`, '#ef4444');
    }
    const dx = p.x - sourceX;
    const dy = p.y - sourceY;
    const dist = Math.max(1, Math.hypot(dx, dy));
    this.spawnHitSparks(p.x, p.y, '#ef4444', 8);
    p.x += (dx / dist) * 8;
    p.y += (dy / dist) * 8;

    if (p.hp <= 0) {
      if (this.activeMinigame) {
        this.finishMinigame(false);
        return;
      }
      this.status = 'GAME_OVER';
      musicEngine.setTheme('defeat', 1);
      this.keys.clear();
      this.joyX = 0;
      this.joyY = 0;
      this.commitRunRewardsIfNeeded();
    }

    this.emitHud();
  }

  private spawnGem(x: number, y: number, value: number, tier: 1 | 2 | 3) {
    let slot = this.gems.find((g) => !g.active);
    if (!slot) {
      // Consolidate farthest unmagnetized gem in long Endless runs so XP never stalls or gets dropped
      const p = this.player;
      let farthest: XpGem | null = null;
      let maxD2 = -1;
      for (const g of this.gems) {
        if (!g.active || g.magnetized) continue;
        const d2 = (g.x - p.x) ** 2 + (g.y - p.y) ** 2;
        if (d2 > maxD2) {
          maxD2 = d2;
          farthest = g;
        }
      }
      if (!farthest) return;
      let mergeTarget: XpGem | null = null;
      let bestMergeD2 = Infinity;
      for (const g of this.gems) {
        if (!g.active || g === farthest) continue;
        const d2 = (g.x - farthest.x) ** 2 + (g.y - farthest.y) ** 2;
        if (d2 < bestMergeD2) {
          bestMergeD2 = d2;
          mergeTarget = g;
        }
      }
      if (mergeTarget) {
        mergeTarget.value += farthest.value;
        if (mergeTarget.tier < 2) mergeTarget.tier = 2;
      }
      slot = farthest;
    }
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.value = value;
    slot.tier = tier;
    slot.magnetized = false;
    slot.bobPhase = Math.random() * Math.PI * 2;
  }

  private updatePickups(dt: number) {
    const p = this.player;
    const magSq = p.magnetRadius * p.magnetRadius;
    const collectSq = (p.radius + 12) * (p.radius + 12);

    for (const g of this.gems) {
      if (!g.active) continue;
      g.bobPhase += dt * 4;
      const dx = p.x - g.x;
      const dy = p.y - g.y;
      const d2 = dx * dx + dy * dy;

      if (d2 <= magSq) {
        g.magnetized = true;
      }

      if (g.magnetized) {
        const d = Math.max(1, Math.sqrt(d2));
        const pullSpeed = 360 + (1 - Math.min(1, d / p.magnetRadius)) * 180;
        g.x += (dx / d) * pullSpeed * dt;
        g.y += (dy / d) * pullSpeed * dt;
      }

      if (d2 <= collectSq) {
        g.active = false;
        this.gainXp(g.value);
      }
    }

    if (this.healthDrops.length > 24) {
      this.healthDrops.splice(0, this.healthDrops.length - 24);
    }
    for (let i = this.healthDrops.length - 1; i >= 0; i--) {
      const h = this.healthDrops[i];
      h.bobPhase += dt * 4;
      const dx = p.x - h.x;
      const dy = p.y - h.y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= magSq * 0.7) {
        const d = Math.max(1, Math.sqrt(d2));
        h.x += (dx / d) * 280 * dt;
        h.y += (dy / d) * 280 * dt;
      }
      if (d2 <= collectSq) {
        const healed = Math.min(p.maxHp - p.hp, h.heal);
        p.hp = Math.min(p.maxHp, p.hp + h.heal);
        this.healthDrops.splice(i, 1);
        soundEngine.playXp();
        this.spawnFloatingText(p.x, p.y - 22, `+${Math.round(healed)} Vida`, '#4ade80');
      }
    }
  }

  private openNextLevelUp() {
    if (this.activeMinigame) return;
    const p = this.player;
    p.xp -= p.xpToNext;
    p.level += 1;
    p.xpToNext = Math.round(10 + p.level * 7 + Math.pow(p.level, 1.35) * 2);

    soundEngine.playLevelUp();
    this.previousRollIds = [];
    this.rerollsRemaining = 1 + (this.activeSaveData.bonusRerollsPerLevel ?? 0) + this.runBonusRerolls;
    this.upgradeChoices = rollUpgradeChoices(this.buildUpgradeDraftContext(), 3);
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.status = 'LEVEL_UP';
    this.emitHud();
  }

  private gainXp(amount: number) {
    const p = this.player;
    let zoneMult = 1;
    for (const h of this.groundHazards) {
      if (h.active && h.kind === 'cursed_zone') {
        if ((p.x - h.x) ** 2 + (p.y - h.y) ** 2 <= h.radius * h.radius) {
          zoneMult = 2;
          break;
        }
      }
    }
    const gained = Math.max(1, Math.round(amount * this.runXpMultiplier * zoneMult));
    p.xp += gained;
    p.totalXpCollected += gained;
    soundEngine.playXp();

    if (p.xp >= p.xpToNext && !this.activeMinigame) {
      this.openNextLevelUp();
    }
  }

  private spawnHitSparks(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 90;
      this.spawnParticle(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        color,
        0.18 + Math.random() * 0.12,
        2.5
      );
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    color: string,
    maxLife: number,
    size: number
  ) {
    const slot = this.particles.find((pt) => !pt.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.color = color;
    slot.life = maxLife;
    slot.maxLife = maxLife;
    slot.size = size;
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string) {
    const slot = this.floatingTexts.find((ft) => !ft.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vy = -34;
    slot.text = text;
    slot.color = color;
    slot.life = 0.55;
    slot.maxLife = 0.55;
    slot.scale = 1;
  }

  private addShake(duration: number, intensity: number) {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private updateEffects(dt: number) {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.06, dt);
      pt.vy *= Math.pow(0.06, dt);
      pt.life -= dt;
      if (pt.life <= 0) pt.active = false;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const progress = 1 - sw.life / sw.maxLife;
      sw.radius = 16 + (sw.maxRadius - 16) * (1 - Math.pow(1 - progress, 3));
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
      }
    }

    for (let i = this.chainVisuals.length - 1; i >= 0; i--) {
      const ch = this.chainVisuals[i];
      ch.life -= dt;
      if (ch.life <= 0) {
        this.chainVisuals.splice(i, 1);
      }
    }

    for (const ft of this.floatingTexts) {
      if (!ft.active) continue;
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) ft.active = false;
    }

    for (let i = this.tentacleStrikes.length - 1; i >= 0; i--) {
      const ts = this.tentacleStrikes[i];
      ts.life -= dt;
      if (ts.life <= 0) {
        this.tentacleStrikes.splice(i, 1);
      }
    }

    for (let i = this.slashArcVisuals.length - 1; i >= 0; i--) {
      const sa = this.slashArcVisuals[i];
      sa.life -= dt;
      if (sa.life <= 0) {
        this.slashArcVisuals.splice(i, 1);
      }
    }

    if (this.shockwaves.length > 64) {
      this.shockwaves.splice(0, this.shockwaves.length - 64);
    }
    if (this.chainVisuals.length > 48) {
      this.chainVisuals.splice(0, this.chainVisuals.length - 48);
    }
    if (this.tentacleStrikes.length > 32) {
      this.tentacleStrikes.splice(0, this.tentacleStrikes.length - 32);
    }
    if (this.slashArcVisuals.length > 32) {
      this.slashArcVisuals.splice(0, this.slashArcVisuals.length - 32);
    }
  }

  private updateCamera(dt: number) {
    const targetX = this.player.x - this.viewW / 2;
    const targetY = this.player.y - this.viewH / 2;
    const smooth = 1 - Math.pow(0.0005, dt);
    this.camX += (targetX - this.camX) * smooth;
    this.camY += (targetY - this.camY) * smooth;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }
  }

  // ============================================================================
  // RENDERING
  // ============================================================================
  private render() {
    const ctx = this.ctx;

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTime > 0) {
      const decay = this.shakeTime * 3.5;
      const mag = Math.min(this.shakeIntensity, this.shakeIntensity * decay);
      shakeX = (Math.random() - 0.5) * 2 * mag;
      shakeY = (Math.random() - 0.5) * 2 * mag;
    }

    const cx = Math.floor(this.camX + shakeX);
    const cy = Math.floor(this.camY + shakeY);

    // 1. Stone Arena Ground & Vegetation Props
    renderArenaGround(
      ctx,
      this.world,
      this.atlas,
      cx,
      cy,
      this.viewW,
      this.viewH,
      this.worldTime
    );

    // 2. Death Aura ground ring (if unlocked)
    const deathAura = this.activePowers.death_aura;
    if (this.status !== 'TITLE' && deathAura) {
      const px = this.player.x - cx;
      const py = this.player.y - cy;
      ctx.save();
      ctx.fillStyle = 'rgba(74, 222, 128, 0.07)';
      ctx.beginPath();
      ctx.arc(px, py, deathAura.range, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(74, 222, 128, 0.36)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -this.worldTime * 28;
      ctx.beginPath();
      ctx.arc(px, py, deathAura.range, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Ground Hazards (Espinhos do Abismo, Campo Gravitacional, Boss AoE Telegraphs)
    for (const h of this.groundHazards) {
      if (!h.active) continue;
      const hx = h.x - cx;
      const hy = h.y - cy;
      if (hx < -120 || hx > this.viewW + 120 || hy < -120 || hy > this.viewH + 120) continue;

      if (h.kind === 'boss_aoe') {
        const progress = Math.max(0, Math.min(1, 1 - h.life / h.maxLife));
        ctx.save();
        ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
        ctx.beginPath();
        ctx.arc(hx, hy, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
        ctx.beginPath();
        ctx.arc(hx, hy, h.radius * progress, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = h.color ?? 'rgba(251, 113, 133, 0.9)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        continue;
      }

      if (h.kind === 'volcanic_vent') {
        const progress = Math.max(0, Math.min(1, 1 - h.life / h.maxLife));
        ctx.save();
        ctx.fillStyle = 'rgba(249, 115, 22, 0.16)';
        ctx.beginPath();
        ctx.arc(hx, hy, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(251, 146, 60, 0.34)';
        ctx.beginPath();
        ctx.arc(hx, hy, h.radius * progress, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        continue;
      }

      if (h.kind === 'cursed_zone') {
        const fade = Math.min(1, h.life * 1.5);
        ctx.save();
        ctx.globalAlpha = fade * 0.85;
        ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
        ctx.beginPath();
        ctx.arc(hx, hy, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([10, 6]);
        ctx.lineDashOffset = -this.worldTime * 34;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText('2X XP', hx, hy - h.radius + 18);
        ctx.restore();
        continue;
      }

      if (h.kind === 'boss_trap') {
        const fade = Math.min(1, h.life * 2);
        const col = h.color ?? '#84cc16';
        ctx.save();
        ctx.globalAlpha = fade * 0.85;
        ctx.fillStyle = 'rgba(132, 204, 22, 0.16)';
        ctx.beginPath();
        ctx.arc(hx, hy, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.lineDashOffset = this.worldTime * 18;
        ctx.stroke();
        ctx.setLineDash([]);
        // Pixel spikes inside trap
        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2 + 0.3;
          const sx = hx + Math.cos(ang) * (h.radius * 0.45);
          const sy = hy + Math.sin(ang) * (h.radius * 0.45);
          ctx.fillStyle = col;
          ctx.fillRect(Math.floor(sx - 3), Math.floor(sy - 5), 6, 10);
        }
        ctx.restore();
        continue;
      }

      const fade = Math.min(1, h.life * 2);
      ctx.save();
      ctx.globalAlpha = fade * 0.85;
      if (h.kind === 'gravity_field') {
        ctx.fillStyle = h.ascended ? 'rgba(129, 140, 248, 0.22)' : 'rgba(99, 102, 241, 0.18)';
        ctx.beginPath();
        ctx.arc(hx, hy, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = h.ascended ? 'rgba(165, 180, 252, 0.88)' : 'rgba(129, 140, 248, 0.72)';
        ctx.lineWidth = h.ascended ? 2.5 : 2;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -this.worldTime * 42;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(hx, hy, h.radius * (0.45 + 0.1 * Math.sin(this.worldTime * 6)), 0, Math.PI * 2);
        ctx.stroke();
      } else if (h.kind === 'dimensional_rift') {
        ctx.translate(hx, hy);
        ctx.rotate(h.angle ?? 0);
        ctx.fillStyle = h.ascended ? 'rgba(248, 250, 252, 0.22)' : 'rgba(226, 232, 240, 0.16)';
        ctx.beginPath();
        ctx.ellipse(0, 0, h.radius, h.radius * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = h.color ?? '#f8fafc';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-Math.round(h.radius * 0.6), -2, Math.round(h.radius * 1.2), 4);
      } else if (h.kind === 'time_dilation') {
        ctx.fillStyle = 'rgba(59, 130, 246, 0.12)';
        ctx.beginPath();
        ctx.arc(hx, hy, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = h.color ?? 'rgba(96, 165, 250, 0.65)';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 6]);
        ctx.lineDashOffset = this.worldTime * 22;
        ctx.stroke();
        ctx.setLineDash([]);
        // Temporal clock arms inside zone
        const handAng = this.worldTime * 1.1;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(hx + Math.cos(handAng) * h.radius * 0.55, hy + Math.sin(handAng) * h.radius * 0.55);
        ctx.stroke();
      } else if (h.kind === 'spectral_trail') {
        ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
        ctx.beginPath();
        ctx.arc(hx, hy, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = h.color ?? 'rgba(45, 212, 191, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (h.kind === 'purgatorio_zone') {
        ctx.fillStyle = h.ascended ? 'rgba(239, 68, 68, 0.24)' : 'rgba(220, 38, 38, 0.18)';
        ctx.beginPath();
        ctx.arc(hx, hy, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -this.worldTime * 36;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.65)';
        ctx.beginPath();
        ctx.arc(hx, hy, h.radius * 0.62, 0, Math.PI * 2);
        ctx.stroke();
      } else if (h.kind === 'cineraria_mist') {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.14)';
        ctx.beginPath();
        ctx.arc(hx, hy, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.65)';
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 6]);
        ctx.lineDashOffset = this.worldTime * 24;
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (h.kind === 'flame_pool') {
        ctx.fillStyle = 'rgba(249, 115, 22, 0.26)';
        ctx.beginPath();
        ctx.arc(hx, hy, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (h.kind === 'entropy_field') {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.15)';
        ctx.beginPath();
        ctx.arc(hx, hy, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = this.worldTime * 16;
        ctx.stroke();
        ctx.setLineDash([]);
        const handAng = this.worldTime * 0.85;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(hx + Math.cos(handAng) * h.radius * 0.5, hy + Math.sin(handAng) * h.radius * 0.5);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.14)';
        ctx.beginPath();
        ctx.ellipse(hx, hy + 4, h.radius, h.radius * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();

        const sp = this.atlas.powers.abyssSpikes;
        ctx.drawImage(sp, Math.floor(hx - sp.width / 2), Math.floor(hy - sp.height / 2));
      }
      ctx.restore();
    }

    // 3.1 Tentacle Strikes (Proliferação & Abismo Tectônico)
    const tentacleSprite = this.atlas.powers.abyssTentacle;
    for (const ts of this.tentacleStrikes) {
      if (!ts.active) continue;
      const sx = ts.x - cx;
      const sy = ts.y - cy;
      if (sx < -80 || sx > this.viewW + 80 || sy < -80 || sy > this.viewH + 80) continue;
      const alpha = Math.max(0, ts.life / ts.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
      ctx.beginPath();
      ctx.arc(sx, sy, ts.radius * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(
        tentacleSprite,
        Math.floor(sx - tentacleSprite.width / 2),
        Math.floor(sy - tentacleSprite.height + 8)
      );
      ctx.restore();
    }

    // 3.2 Abyssal Reflection Barrier & Vínculo de Sangue Tether
    if (this.status !== 'TITLE' && this.reflectionBarrierTimer > 0) {
      const px = this.player.x - cx;
      const py = this.player.y - cy;
      ctx.save();
      ctx.fillStyle = 'rgba(45, 212, 191, 0.08)';
      ctx.beginPath();
      ctx.arc(px, py, this.reflectionBarrierRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = this.reflectionEchoBurst ? '#5eead4' : 'rgba(45, 212, 191, 0.78)';
      ctx.lineWidth = this.reflectionEchoBurst ? 3 : 2;
      ctx.setLineDash([8, 4]);
      ctx.lineDashOffset = -this.worldTime * 36;
      ctx.stroke();
      ctx.restore();
    }

    if (this.status === 'PLAYING' && this.player.bloodLinkTimer > 0) {
      let lx: number | null = null;
      let ly: number | null = null;
      let lr = 16;
      if (this.player.bloodLinkIsBoss && this.activeBoss && this.activeBoss.hp > 0) {
        lx = this.activeBoss.x;
        ly = this.activeBoss.y;
        lr = this.activeBoss.radius + 6;
      } else if (this.player.bloodLinkEnemyId !== null) {
        const linked = this.enemies.find(
          (cand) => cand.id === this.player.bloodLinkEnemyId && cand.hp > 0
        );
        if (linked) {
          lx = linked.x;
          ly = linked.y;
          lr = linked.radius + 5;
        }
      }
      if (lx !== null && ly !== null) {
        const px = this.player.x - cx;
        const py = this.player.y - cy;
        const tx = lx - cx;
        const ty = ly - cy;
        ctx.save();
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.88)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(px, py);
        const segs = 6;
        for (let s = 1; s < segs; s++) {
          const frac = s / segs;
          const jitter = Math.sin(this.worldTime * 18 + s * 2.1) * 5;
          ctx.lineTo(px + (tx - px) * frac + jitter, py + (ty - py) * frac - jitter);
        }
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(tx, ty, lr + Math.sin(this.worldTime * 8) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3.3 Player Illusions (Tecer Ilusão decoys)
    if (this.illusions.length > 0) {
      const illSpr = this.atlas.playerIllusion;
      for (const il of this.illusions) {
        if (!il.active) continue;
        const ix = il.x - cx;
        const iy = il.y - cy;
        if (ix < -60 || ix > this.viewW + 60 || iy < -60 || iy > this.viewH + 60) continue;
        const fade = Math.max(0.25, Math.min(1, il.life / Math.max(0.2, il.maxLife)));
        ctx.save();
        ctx.globalAlpha = 0.75 * fade;
        ctx.strokeStyle = il.color;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.lineDashOffset = -this.worldTime * 28;
        ctx.beginPath();
        ctx.arc(ix, iy, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.drawImage(illSpr, Math.floor(ix - illSpr.width / 2), Math.floor(iy - illSpr.height / 2));
        ctx.restore();
      }
    }

    // 3.5 Boss Attack Telegraphs (Lines, Cones, Rings, Circles)
    for (const bt of this.bossTelegraphs) {
      if (!bt.active) continue;
      const tx = bt.x - cx;
      const ty = bt.y - cy;
      const progress = Math.max(0, Math.min(1, 1 - bt.life / bt.maxLife));
      ctx.save();
      ctx.strokeStyle = bt.color;
      if (bt.shape === 'line') {
        ctx.translate(tx, ty);
        ctx.rotate(bt.angle);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
        ctx.fillRect(0, -bt.width / 2, bt.length, bt.width);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.34)';
        ctx.fillRect(0, -bt.width / 2, bt.length * progress, bt.width);
        ctx.lineWidth = 2;
        ctx.strokeRect(0, -bt.width / 2, bt.length, bt.width);
      } else if (bt.shape === 'cone') {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.arc(tx, ty, bt.radius, bt.angle - bt.coneArc / 2, bt.angle + bt.coneArc / 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(244, 63, 94, 0.32)';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.arc(tx, ty, bt.radius * progress, bt.angle - bt.coneArc / 2, bt.angle + bt.coneArc / 2);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.13)';
        ctx.beginPath();
        ctx.arc(tx, ty, bt.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
        ctx.beginPath();
        ctx.arc(tx, ty, bt.radius * progress, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3.6 Boss Active Energy Beams
    for (const beam of this.bossBeams) {
      if (!beam.active) continue;
      const bx = beam.x - cx;
      const by = beam.y - cy;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(beam.angle);
      ctx.fillStyle = beam.color;
      ctx.globalAlpha = 0.42;
      ctx.fillRect(0, -beam.width / 2, beam.length, beam.width);
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, -beam.width * 0.2, beam.length, beam.width * 0.4);
      ctx.restore();
    }

    // 4. Shockwaves on the ground plane
    for (const sw of this.shockwaves) {
      const sx = sw.x - cx;
      const sy = sw.y - cy;
      const alpha = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, sy, sw.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.16;
      ctx.fillStyle = sw.color;
      ctx.fill();
      ctx.restore();
    }

    // 5. XP Gems & Health Orbs
    for (const g of this.gems) {
      if (!g.active) continue;
      const sx = g.x - cx;
      const sy = g.y - cy;
      if (sx < -24 || sx > this.viewW + 24 || sy < -24 || sy > this.viewH + 24) continue;
      const sprite =
        g.tier === 3
          ? this.atlas.gems.large
          : g.tier === 2
            ? this.atlas.gems.medium
            : this.atlas.gems.small;
      const bob = Math.round(Math.sin(g.bobPhase) * 2);
      ctx.drawImage(
        sprite,
        Math.floor(sx - sprite.width / 2),
        Math.floor(sy - sprite.height / 2 + bob)
      );
    }

    for (const h of this.healthDrops) {
      const sx = h.x - cx;
      const sy = h.y - cy;
      if (sx < -24 || sx > this.viewW + 24 || sy < -24 || sy > this.viewH + 24) continue;
      const bob = Math.round(Math.sin(h.bobPhase) * 2);
      ctx.drawImage(
        this.atlas.healthOrb,
        Math.floor(sx - this.atlas.healthOrb.width / 2),
        Math.floor(sy - this.atlas.healthOrb.height / 2 + bob)
      );
    }

    // 6. Target lock indicator under nearest enemy
    if (this.status === 'PLAYING' && this.player.targetId !== null) {
      const target = this.enemies.find((e) => e.id === this.player.targetId);
      if (target) {
        const tx = target.x - cx;
        const ty = target.y - cy;
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(tx, ty + 4, target.radius + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 7. Y-Sorted Obstacles, Enemies, Boss, and Player
    type RenderItem =
      | { kind: 'player'; y: number }
      | { kind: 'boss'; y: number; boss: BossRuntimeState }
      | { kind: 'enemy'; y: number; enemy: Enemy }
      | {
          kind: 'obstacle';
          y: number;
          sprite: HTMLCanvasElement;
          x: number;
          glow: boolean;
          pulse: number;
        };

    const drawList: RenderItem[] = [];

    if (this.status !== 'TITLE') {
      drawList.push({ kind: 'player', y: this.player.y });
    }

    if (this.activeBoss) {
      drawList.push({ kind: 'boss', y: this.activeBoss.y, boss: this.activeBoss });
    }

    for (const e of this.enemies) {
      const sx = e.x - cx;
      const sy = e.y - cy;
      if (sx < -60 || sx > this.viewW + 60 || sy < -60 || sy > this.viewH + 60) continue;
      drawList.push({ kind: 'enemy', y: e.y, enemy: e });
    }

    for (const obs of this.world.obstacles) {
      const sx = obs.x - cx;
      const sy = obs.y - cy;
      if (sx < -80 || sx > this.viewW + 80 || sy < -80 || sy > this.viewH + 80) continue;
      drawList.push({
        kind: 'obstacle',
        y: obs.y,
        sprite: this.atlas.obstacles[obs.kind],
        x: obs.x,
        glow:
          obs.kind === 'obelisk' ||
          obs.kind === 'conduit' ||
          obs.kind === 'ancient_statue' ||
          obs.kind === 'lab_console' ||
          obs.kind === 'abyss_cluster' ||
          obs.kind === 'warped_monolith',
        pulse: obs.pulseOffset,
      });
    }

    drawList.sort((a, b) => a.y - b.y);

    for (const item of drawList) {
      if (item.kind === 'obstacle') {
        const sx = Math.floor(item.x - cx);
        const sy = Math.floor(item.y - cy);
        ctx.fillStyle = 'rgba(5, 8, 14, 0.45)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 10, 20, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        if (item.glow) {
          const alpha = 0.14 + 0.08 * Math.sin(this.worldTime * 2.2 + item.pulse);
          ctx.fillStyle = `rgba(14, 165, 233, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy - 6, 26, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.drawImage(
          item.sprite,
          sx - Math.floor(item.sprite.width / 2),
          sy - item.sprite.height + 14
        );
      } else if (item.kind === 'boss') {
        this.renderBoss(ctx, item.boss, cx, cy);
      } else if (item.kind === 'enemy') {
        this.renderEnemy(ctx, item.enemy, cx, cy);
      } else {
        this.renderPlayer(ctx, cx, cy);
      }
    }

    // 8. Chain & Siphon Visual Tethers (Correntes Negras / Drenagem Vital)
    for (const ch of this.chainVisuals) {
      const alpha = Math.max(0, ch.life / ch.maxLife);
      ctx.save();
      ctx.strokeStyle = ch.color;
      ctx.globalAlpha = alpha * 0.9;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(ch.x1 - cx, ch.y1 - cy);
      ctx.lineTo(ch.x2 - cx, ch.y2 - cy);
      ctx.stroke();
      ctx.restore();
    }

    // 8.5 Turrets (Torreta Automática & Artilharia Sentinela Ômega)
    const turretSprite = this.atlas.weapons.turretBase;
    for (const t of this.turrets) {
      if (!t.active) continue;
      const sx = t.x - cx;
      const sy = t.y - cy;
      if (sx < -48 || sx > this.viewW + 48 || sy < -48 || sy > this.viewH + 48) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(5, 8, 14, 0.5)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 11, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(
        turretSprite,
        Math.floor(sx - turretSprite.width / 2),
        Math.floor(sy - turretSprite.height / 2)
      );
      // Rotating barrel
      ctx.translate(sx, sy - 2);
      ctx.rotate(t.angle);
      ctx.fillStyle = t.ascended ? '#fbbf24' : t.color;
      ctx.fillRect(0, -3, t.ascended ? 18 : 14, 6);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(t.ascended ? 12 : 10, -2, 6, 4);
      ctx.restore();
      // Lifetime indicator bar
      const lifeRatio = Math.max(0, Math.min(1, t.life / t.maxLife));
      ctx.fillStyle = '#090d14';
      ctx.fillRect(Math.floor(sx - 12), Math.floor(sy + 14), 24, 3);
      ctx.fillStyle = t.color;
      ctx.fillRect(Math.floor(sx - 12), Math.floor(sy + 14), Math.round(24 * lifeRatio), 3);
    }

    // 9. Orbiting Tech Blades, Orbital Glaives, Orbital Crystals & Wandering Grimoires
    if (this.status !== 'TITLE' && this.player.orbitCount > 0) {
      const blade = this.atlas.orbitBlade;
      for (let i = 0; i < this.player.orbitCount; i++) {
        const ang = this.player.orbitAngle + (i / this.player.orbitCount) * Math.PI * 2;
        const bx = this.player.x + Math.cos(ang) * 64 - cx;
        const by = this.player.y + Math.sin(ang) * 64 - cy;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(this.worldTime * 10);
        ctx.drawImage(blade, -blade.width / 2, -blade.height / 2);
        ctx.restore();
      }
    }

    if (this.status !== 'TITLE') {
      for (const orbitalWeapon of this.equippedWeaponInstances) {
        if (WEAPON_CATALOG[orbitalWeapon.id].attackType !== 'orbital') continue;
        const permLv = this.activeSaveData.weaponLevels[orbitalWeapon.id] ?? 1;
        const stats = computeInRunWeaponStats(
          orbitalWeapon.id,
          orbitalWeapon.level,
          permLv,
          orbitalWeapon.ascended
        );
        const orbitRadius = stats.range * this.weaponMods.rangeMult;
        const bladeCount =
          stats.projectiles +
          this.weaponMods.bonusProjectiles +
          Math.floor(this.player.projectileCount / 2);
        const isCrystal = orbitalWeapon.id === 'orbital_crystals';
        const sprite = isCrystal
          ? this.atlas.weapons.orbitalCrystal
          : this.atlas.weapons.orbitalGlaive;
        for (let i = 0; i < bladeCount; i++) {
          const ang =
            this.orbitalWeaponAngle * (isCrystal ? -1.1 : 1) +
            (i / Math.max(1, bladeCount)) * Math.PI * 2;
          const bx = this.player.x + Math.cos(ang) * orbitRadius - cx;
          const by = this.player.y + Math.sin(ang) * orbitRadius - cy;
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(isCrystal ? ang + Math.PI / 2 : this.worldTime * 12);
          ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
          ctx.restore();
        }
      }

      const grimoireWeapon = this.equippedWeaponInstances.find(
        (w) => w.id === 'wandering_grimoire'
      );
      if (grimoireWeapon) {
        const tomeCount = grimoireWeapon.ascended ? 3 : grimoireWeapon.level >= 5 ? 2 : 1;
        const bookSprite = this.atlas.weapons.grimoireBook;
        for (let i = 0; i < tomeCount; i++) {
          const tomeAngle = this.grimoireOrbitAngle + (i / tomeCount) * Math.PI * 2;
          const gx = this.player.x + Math.cos(tomeAngle) * 34 - cx;
          const gy =
            this.player.y -
            6 +
            Math.sin(tomeAngle) * 26 +
            Math.sin(this.worldTime * 5 + i) * 3 -
            cy;
          ctx.drawImage(
            bookSprite,
            Math.floor(gx - bookSprite.width / 2),
            Math.floor(gy - bookSprite.height / 2)
          );
        }
      }

      // Autonomous Floating Spectral Swords + Slash Arc Visuals
      const swordSprite = this.atlas.weapons.spectralSword;
      for (const sw of this.floatingSwords) {
        const sx = sw.x - cx;
        const sy = sw.y - cy;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(sw.slashTimer > 0 ? sw.slashAngle + Math.PI * 0.45 : sw.angle);
        ctx.drawImage(swordSprite, -swordSprite.width / 2, -swordSprite.height / 2);
        ctx.restore();
      }
      for (const sa of this.slashArcVisuals) {
        if (!sa.active) continue;
        const sx = sa.x - cx;
        const sy = sa.y - cy;
        const alpha = Math.max(0, sa.life / sa.maxLife);
        ctx.save();
        ctx.strokeStyle = sa.color;
        ctx.globalAlpha = alpha * 0.9;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sx, sy, sa.radius * 0.72, sa.angle - sa.arcSpan / 2, sa.angle + sa.arcSpan / 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 9.4 Active World Event Chest & Minigame Orbs/Gates
    if (
      this.status === 'PLAYING' &&
      this.activeWorldEvent?.kind === 'guarded_chest' &&
      this.activeWorldEvent.chestX !== undefined &&
      this.activeWorldEvent.chestY !== undefined
    ) {
      const chx = this.activeWorldEvent.chestX - cx;
      const chy = this.activeWorldEvent.chestY - cy;
      const chestSprite = this.atlas.worldObjects.relicChest;
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(chx, chy + 4, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.drawImage(
        chestSprite,
        Math.floor(chx - chestSprite.width / 2),
        Math.floor(chy - chestSprite.height / 2)
      );
      const hpRatio = Math.max(
        0,
        Math.min(1, (this.activeWorldEvent.chestHp ?? 0) / Math.max(1, this.activeWorldEvent.chestMaxHp ?? 1))
      );
      ctx.fillStyle = '#090d14';
      ctx.fillRect(Math.floor(chx - 22), Math.floor(chy - 28), 44, 5);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(Math.floor(chx - 22), Math.floor(chy - 28), Math.round(44 * hpRatio), 5);
      ctx.restore();
    }

    if (
      this.status === 'LOBBY' &&
      this.activeMinigame &&
      !this.activeMinigame.finished &&
      (this.activeMinigame.id === 'precision_orbs' || this.activeMinigame.id === 'obstacle_dash')
    ) {
      const ox = this.activeMinigame.orbX - cx;
      const oy = this.activeMinigame.orbY - cy;
      const col = this.activeMinigame.id === 'precision_orbs' ? '#22d3ee' : '#fbbf24';
      ctx.save();
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(ox, oy, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ox, oy, 16 + Math.sin(this.worldTime * 6) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ox, oy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9.5 Sanctuary Hub Stations, NPCs, Portal & Equipped Weapon Preview in LOBBY
    if (this.status === 'LOBBY') {
      ctx.save();
      if (!this.activeMinigame) {
        // Sanctuary courtyard perimeter boundary indicator
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.lineWidth = 2;
        ctx.strokeRect(
          SANCTUARY_BOUNDS.minX - cx,
          SANCTUARY_BOUNDS.minY - cy,
          SANCTUARY_BOUNDS.maxX - SANCTUARY_BOUNDS.minX,
          SANCTUARY_BOUNDS.maxY - SANCTUARY_BOUNDS.minY
        );

        for (const st of LOBBY_STATIONS) {
          const sx = st.x - cx;
          const sy = st.y - cy;
          const isNear = this.nearLobbyStation?.id === st.id;

          ctx.strokeStyle = isNear ? st.accentColor : 'rgba(148, 163, 184, 0.28)';
          ctx.lineWidth = isNear ? 2.5 : 1.5;
          ctx.beginPath();
          ctx.arc(sx, sy + 6, st.id === 'portal' ? 42 : 30, 0, Math.PI * 2);
          ctx.stroke();

          if (st.id === 'portal') {
            const pulse = 0.25 + 0.14 * Math.sin(this.worldTime * 3);
            ctx.fillStyle = `rgba(56, 189, 248, ${pulse.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 44, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(
              this.atlas.portalGate,
              Math.floor(sx - this.atlas.portalGate.width / 2),
              Math.floor(sy - this.atlas.portalGate.height / 2)
            );
          } else if (st.id === 'minigames') {
            const spr = this.atlas.worldObjects.minigameObelisk;
            ctx.drawImage(spr, Math.floor(sx - spr.width / 2), Math.floor(sy - spr.height / 2));
          } else if (st.id === 'secret_terminal') {
            const spr = this.atlas.worldObjects.loreTerminal;
            ctx.drawImage(spr, Math.floor(sx - spr.width / 2), Math.floor(sy - spr.height / 2));
          } else if (st.npcId) {
            const spr = this.atlas.npcs[st.npcId];
            ctx.drawImage(spr, Math.floor(sx - spr.width / 2), Math.floor(sy - spr.height / 2));
          }

          ctx.font = '700 11px "Inter", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#070a0f';
          ctx.fillText(st.title, Math.floor(sx + 1), Math.floor(sy - 26));
          ctx.fillStyle = isNear ? '#ffffff' : st.accentColor;
          ctx.fillText(st.title, Math.floor(sx), Math.floor(sy - 27));
        }
      }

      const eq = this.player.equippedWeapons;
      for (let i = 0; i < eq.length; i++) {
        const wid = eq[i];
        const ang = this.worldTime * 1.4 + (i / Math.max(1, eq.length)) * Math.PI * 2;
        const wx = this.player.x + Math.cos(ang) * 44 - cx;
        const wy = this.player.y + Math.sin(ang) * 26 - cy;
        ctx.fillStyle = WEAPON_CATALOG[wid].accentColor;
        ctx.fillRect(Math.floor(wx - 4), Math.floor(wy - 4), 8, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.floor(wx - 2), Math.floor(wy - 2), 4, 4);
      }
      ctx.restore();
    }

    // 10. Homing Souls & Echo Wisps (Enxame de Almas / Enxame de Ecos)
    const wisp = this.atlas.powers.soulWisp;
    const echoWisp = this.atlas.powers.echoWisp;
    for (const soul of this.homingSouls) {
      if (!soul.active) continue;
      const sx = soul.x - cx;
      const sy = soul.y - cy;
      if (sx < -24 || sx > this.viewW + 24 || sy < -24 || sy > this.viewH + 24) continue;
      const spr = soul.kind === 'echo' ? echoWisp : wisp;
      ctx.drawImage(spr, Math.floor(sx - spr.width / 2), Math.floor(sy - spr.height / 2));
    }

    // 11. Player Projectiles
    const bladeSprite = this.atlas.powers.shadowBlade;
    const luckBoltSprite = this.atlas.powers.luckBolt;
    const scytheSprite = this.atlas.weapons.voidScythe;
    const shardSprite = this.atlas.weapons.crimsonShard;
    const mortarSprite = this.atlas.weapons.mortarOrb;
    const diskSprite = this.atlas.weapons.ricochetDisk;
    const dartSprite = this.atlas.weapons.homingDart;
    const bulletSprite = this.atlas.weapons.runicBullet;
    const crystalSprite = this.atlas.weapons.orbitalCrystal;
    const arrowSprite = this.atlas.weapons.ruptureArrow;
    const pageSprite = this.atlas.weapons.grimoirePage;
    const katanaSprite = this.atlas.weapons.katanaWave;
    const crossbowSprite = this.atlas.weapons.crossbowBolt;
    const compoundArrowSprite = this.atlas.weapons.compoundArrow;
    const sniperSprite = this.atlas.weapons.sniperRound;
    const bazookaSprite = this.atlas.weapons.bazookaRocket;
    const flameSprite = this.atlas.weapons.flameJet;
    const tacticalSprite = this.atlas.weapons.tacticalBullet;
    const shotgunSprite = this.atlas.weapons.shotgunPellet;
    for (const pr of this.projectiles) {
      if (!pr.active) continue;
      const sx = pr.x - cx;
      const sy = pr.y - cy;
      if (sx < -36 || sx > this.viewW + 36 || sy < -36 || sy > this.viewH + 36) continue;

      ctx.save();
      ctx.translate(sx, sy);
      if (pr.kind === 'shadow_blade') {
        ctx.rotate(pr.spin);
        ctx.drawImage(
          bladeSprite,
          -Math.floor(bladeSprite.width / 2),
          -Math.floor(bladeSprite.height / 2)
        );
      } else if (pr.kind === 'luck_bolt') {
        ctx.rotate(pr.angle);
        ctx.drawImage(
          luckBoltSprite,
          -Math.floor(luckBoltSprite.width / 2),
          -Math.floor(luckBoltSprite.height / 2)
        );
      } else if (pr.kind === 'katana_wave') {
        ctx.rotate(pr.angle);
        ctx.drawImage(
          katanaSprite,
          -Math.floor(katanaSprite.width / 2),
          -Math.floor(katanaSprite.height / 2)
        );
      } else if (pr.kind === 'compound_arrow') {
        ctx.rotate(pr.angle);
        ctx.drawImage(
          compoundArrowSprite,
          -Math.floor(compoundArrowSprite.width / 2),
          -Math.floor(compoundArrowSprite.height / 2)
        );
      } else if (pr.kind === 'crossbow_bolt') {
        ctx.rotate(pr.angle);
        ctx.drawImage(
          crossbowSprite,
          -Math.floor(crossbowSprite.width / 2),
          -Math.floor(crossbowSprite.height / 2)
        );
      } else if (pr.kind === 'tactical_bullet') {
        ctx.rotate(pr.angle);
        ctx.drawImage(
          tacticalSprite,
          -Math.floor(tacticalSprite.width / 2),
          -Math.floor(tacticalSprite.height / 2)
        );
      } else if (pr.kind === 'shotgun_pellet') {
        ctx.rotate(pr.angle);
        ctx.drawImage(
          shotgunSprite,
          -Math.floor(shotgunSprite.width / 2),
          -Math.floor(shotgunSprite.height / 2)
        );
      } else if (pr.kind === 'sniper_round') {
        ctx.rotate(pr.angle);
        ctx.drawImage(
          sniperSprite,
          -Math.floor(sniperSprite.width / 2),
          -Math.floor(sniperSprite.height / 2)
        );
      } else if (pr.kind === 'flame_jet') {
        ctx.rotate(pr.angle);
        ctx.drawImage(
          flameSprite,
          -Math.floor(flameSprite.width / 2),
          -Math.floor(flameSprite.height / 2)
        );
      } else if (pr.kind === 'bazooka_rocket') {
        ctx.rotate(pr.angle);
        ctx.drawImage(
          bazookaSprite,
          -Math.floor(bazookaSprite.width / 2),
          -Math.floor(bazookaSprite.height / 2)
        );
      } else if (pr.kind === 'void_scythe') {
        ctx.rotate(pr.spin);
        ctx.drawImage(
          scytheSprite,
          -Math.floor(scytheSprite.width / 2),
          -Math.floor(scytheSprite.height / 2)
        );
      } else if (pr.kind === 'ricochet_disk') {
        ctx.rotate(pr.spin);
        ctx.drawImage(
          diskSprite,
          -Math.floor(diskSprite.width / 2),
          -Math.floor(diskSprite.height / 2)
        );
      } else if (pr.kind === 'homing_dart') {
        ctx.rotate(pr.angle);
        ctx.drawImage(
          dartSprite,
          -Math.floor(dartSprite.width / 2),
          -Math.floor(dartSprite.height / 2)
        );
      } else if (pr.kind === 'crimson_shard') {
        ctx.rotate(pr.angle);
        ctx.drawImage(
          shardSprite,
          -Math.floor(shardSprite.width / 2),
          -Math.floor(shardSprite.height / 2)
        );
      } else if (pr.kind === 'mortar_orb' || pr.kind === 'turret_shell') {
        ctx.drawImage(
          mortarSprite,
          -Math.floor(mortarSprite.width / 2),
          -Math.floor(mortarSprite.height / 2)
        );
      } else if (pr.kind === 'runic_bullet') {
        ctx.rotate(pr.angle);
        ctx.drawImage(
          bulletSprite,
          -Math.floor(bulletSprite.width / 2),
          -Math.floor(bulletSprite.height / 2)
        );
      } else if (pr.kind === 'crystal_shard') {
        ctx.rotate(pr.angle);
        ctx.scale(0.75, 0.75);
        ctx.drawImage(
          crystalSprite,
          -Math.floor(crystalSprite.width / 2),
          -Math.floor(crystalSprite.height / 2)
        );
      } else if (pr.kind === 'rupture_arrow') {
        ctx.rotate(pr.angle);
        ctx.drawImage(
          arrowSprite,
          -Math.floor(arrowSprite.width / 2),
          -Math.floor(arrowSprite.height / 2)
        );
      } else if (pr.kind === 'grimoire_page') {
        ctx.rotate(pr.angle);
        ctx.drawImage(
          pageSprite,
          -Math.floor(pageSprite.width / 2),
          -Math.floor(pageSprite.height / 2)
        );
      } else if (pr.kind === 'turret_shot') {
        ctx.rotate(pr.angle);
        ctx.fillStyle = 'rgba(52, 211, 153, 0.35)';
        ctx.fillRect(-9, -3, 16, 6);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(-6, -2, 12, 4);
        ctx.fillStyle = '#d1fae5';
        ctx.fillRect(-1, -1, 7, 2);
      } else if (pr.kind === 'reflected_orb') {
        ctx.fillStyle = 'rgba(45, 212, 191, 0.38)';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2dd4bf';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ccfbf1';
        ctx.beginPath();
        ctx.arc(0, 0, 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.rotate(pr.angle);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.fillRect(-10, -4, 18, 8);
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(-7, -2, 14, 4);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(-2, -1, 8, 2);
      }
      ctx.restore();
    }

    // 12. Enemy & Boss Projectiles
    const acidOrb = this.atlas.powers.acidOrb;
    for (const ep of this.enemyProjectiles) {
      if (!ep.active) continue;
      const sx = ep.x - cx;
      const sy = ep.y - cy;
      if (sx < -20 || sx > this.viewW + 20 || sy < -20 || sy > this.viewH + 20) continue;
      if (ep.color === '#84cc16') {
        ctx.drawImage(
          acidOrb,
          Math.floor(sx - acidOrb.width / 2),
          Math.floor(sy - acidOrb.height / 2)
        );
      } else {
        ctx.save();
        ctx.fillStyle = ep.color;
        ctx.beginPath();
        ctx.arc(sx, sy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 13. Particles
    for (const pt of this.particles) {
      if (!pt.active) continue;
      const sx = pt.x - cx;
      const sy = pt.y - cy;
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.floor(sx - pt.size / 2), Math.floor(sy - pt.size / 2), pt.size, pt.size);
      ctx.restore();
    }

    // 14. Floating Damage Numbers
    ctx.save();
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      if (!ft.active) continue;
      const sx = Math.floor(ft.x - cx);
      const sy = Math.floor(ft.y - cy);
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = '#070a0f';
      ctx.fillText(ft.text, sx + 1, sy + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sx, sy);
    }
    ctx.restore();

    // 14.5 Decadência dark-gray / black atmospheric mist veil
    if (this.status === 'PLAYING' && this.player.decayFogTimer > 0) {
      ctx.save();
      const fogAlpha = Math.min(0.24, 0.16 + 0.05 * Math.sin(this.worldTime * 3.5));
      ctx.fillStyle = `rgba(9, 13, 20, ${fogAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      for (let w = 0; w < 6; w++) {
        const wx = ((this.worldTime * (28 + w * 7) + w * 210) % (this.viewW + 240)) - 120;
        const wy = ((w * 137 + Math.sin(this.worldTime + w) * 35) % this.viewH);
        const fogGrad = ctx.createRadialGradient(wx, wy, 12, wx, wy, 130);
        fogGrad.addColorStop(0, w % 2 === 0 ? 'rgba(51, 65, 85, 0.22)' : 'rgba(100, 116, 139, 0.18)');
        fogGrad.addColorStop(1, 'rgba(9, 13, 20, 0)');
        ctx.fillStyle = fogGrad;
        ctx.beginPath();
        ctx.arc(wx, wy, 130, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 15. Subtle atmospheric edge vignette + Boss Arena Shift Overlay
    const grad = ctx.createRadialGradient(
      this.viewW / 2,
      this.viewH / 2,
      Math.min(this.viewW, this.viewH) * 0.34,
      this.viewW / 2,
      this.viewH / 2,
      Math.max(this.viewW, this.viewH) * 0.72
    );
    const shifting = Boolean(this.activeBoss && this.activeBoss.arenaShiftTimer > 0);
    grad.addColorStop(0, shifting ? 'rgba(15, 23, 42, 0.12)' : 'rgba(7, 11, 16, 0)');
    grad.addColorStop(1, shifting ? 'rgba(7, 11, 16, 0.78)' : 'rgba(7, 11, 16, 0.52)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.viewW, this.viewH);
  }

  private renderPlayer(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
    const p = this.player;
    const sx = Math.floor(p.x - cx);
    const sy = Math.floor(p.y - cy);

    ctx.fillStyle = 'rgba(5, 8, 14, 0.5)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 14, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const elemColor = ELEMENT_CATALOG[p.element].color;
    ctx.save();
    ctx.strokeStyle = elemColor;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 13, 14, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (p.ecoDolorTimer > 0) {
      const chaoticPalette = ['#ec4899', '#a855f7', '#22c55e', '#22d3ee'];
      ctx.save();
      for (let seg = 0; seg < 4; seg++) {
        const a0 = this.worldTime * 5 + (seg * Math.PI) / 2;
        ctx.strokeStyle = chaoticPalette[seg];
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(sx, sy, 21, a0, a0 + Math.PI * 0.42);
        ctx.stroke();
      }
      ctx.restore();
    }

    const variant = this.atlas.player;
    const isMoving = Math.hypot(p.vx, p.vy) > 15;
    let sprite = isMoving ? variant.walk[p.walkFrame] : variant.idle;

    if (p.hitFlashTimer > 0) {
      sprite = variant.flash;
    }

    if (p.mortalSpeedTimer > 0 && isMoving) {
      const mag = Math.max(1, Math.hypot(p.vx, p.vy));
      const nx = p.vx / mag;
      const ny = p.vy / mag;
      for (let g = 1; g <= 2; g++) {
        ctx.save();
        ctx.globalAlpha = 0.34 / g;
        ctx.translate(Math.floor(sx - nx * g * 12), Math.floor(sy - ny * g * 12));
        if (p.facing === -1) ctx.scale(-1, 1);
        ctx.drawImage(sprite, -Math.floor(sprite.width / 2), -Math.floor(sprite.height / 2));
        ctx.restore();
      }
    }

    ctx.save();
    if (p.invulnTimer > 0 && Math.floor(this.worldTime * 20) % 2 === 0 && p.hitFlashTimer <= 0) {
      ctx.globalAlpha = 0.55;
    }
    ctx.translate(sx, sy);
    if (p.facing === -1) {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(sprite, -Math.floor(sprite.width / 2), -Math.floor(sprite.height / 2));
    ctx.restore();

    const barW = 36;
    const barH = 5;
    const bx = sx - barW / 2;
    const by = sy + 20;
    const hpRatio = Math.max(0, Math.min(1, p.hp / p.maxHp));

    ctx.fillStyle = '#090d14';
    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(bx, by, barW, barH);
    ctx.fillStyle = hpRatio > 0.35 ? '#10b981' : '#ef4444';
    ctx.fillRect(bx, by, Math.round(barW * hpRatio), barH);
  }

  private renderEnemy(ctx: CanvasRenderingContext2D, e: Enemy, cx: number, cy: number) {
    const sx = Math.floor(e.x - cx);
    const sy = Math.floor(e.y - cy);

    if (e.kind === 'protector') {
      ctx.save();
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(sx, sy, 140, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (e.protectedTimer && e.protectedTimer > 0 && e.kind !== 'protector') {
      ctx.save();
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy + 2, e.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (e.isElite || e.isRareEventTarget) {
      ctx.save();
      ctx.strokeStyle = e.isRareEventTarget ? 'rgba(250, 204, 21, 0.92)' : 'rgba(245, 158, 11, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -this.worldTime * 28;
      ctx.beginPath();
      ctx.arc(sx, sy + 2, e.radius + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (e.aiState === 'windup' || e.aiState === 'fusing') {
      ctx.save();
      ctx.strokeStyle =
        e.aiState === 'fusing'
          ? 'rgba(249, 115, 22, 0.92)'
          : e.kind === 'summoner' || e.kind === 'arauto_do_medo'
            ? 'rgba(248, 250, 252, 0.78)'
            : e.kind === 'spitter'
              ? 'rgba(132, 204, 22, 0.75)'
              : 'rgba(245, 158, 11, 0.85)';
      ctx.lineWidth = e.aiState === 'fusing' ? 2.5 : 2;
      ctx.beginPath();
      ctx.arc(sx, sy + 2, e.radius + (e.aiState === 'fusing' ? 12 : 7), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle elemental ring below enemy for at-a-glance elemental readability
    const elemColor = ELEMENT_CATALOG[e.element].color;
    ctx.save();
    ctx.fillStyle = 'rgba(5, 8, 14, 0.45)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + e.radius - 1, e.radius * 0.9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = elemColor;
    ctx.globalAlpha = e.isElite ? 0.68 : 0.42;
    ctx.lineWidth = e.isElite ? 1.8 : 1.2;
    ctx.beginPath();
    ctx.ellipse(sx, sy + e.radius - 1, e.radius * 0.96, 5.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if ((e.mindControlledTimer ?? 0) > 0) {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy + e.radius + 1, e.radius * 1.12, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    let frameIdx = Math.floor(e.animTimer * 5) % 2;
    if (e.kind === 'leaper') {
      frameIdx = e.aiState === 'leaping' || e.aiState === 'windup' ? 1 : 0;
    }

    const bank = this.atlas.enemies[e.kind];
    const sprite = e.hitFlash > 0 ? bank.flash[frameIdx] : bank.frames[frameIdx];

    const hoverY =
      e.kind === 'drone' ||
      e.kind === 'wraith' ||
      e.kind === 'centelha_caotica' ||
      e.kind === 'escriba_dourado' ||
      e.kind === 'protector'
        ? Math.round(Math.sin(e.animTimer * 5 + e.phaseOffset) * 3)
        : 0;

    ctx.save();
    if (e.kind === 'wraith') {
      ctx.globalAlpha = 0.84;
    }
    ctx.translate(sx, sy + hoverY);
    if (e.facing === -1) {
      ctx.scale(-1, 1);
    }
    if (e.scale !== 1) {
      ctx.scale(e.scale, e.scale);
    }
    ctx.drawImage(sprite, -Math.floor(sprite.width / 2), -Math.floor(sprite.height / 2));
    ctx.restore();

    if ((e.mindControlledTimer ?? 0) > 0) {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(
        sx,
        Math.floor(sy - Math.floor((sprite.height * e.scale) / 2) - 10 + hoverY),
        9,
        3.5,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.restore();
    }

    if (e.rootedTimer > 0) {
      const shackle = this.atlas.powers.darkShackle;
      ctx.drawImage(
        shackle,
        Math.floor(sx - shackle.width / 2),
        Math.floor(sy + e.radius - shackle.height / 2)
      );
    }

    if (e.markedTimer > 0) {
      const mark = this.atlas.powers.ruinMark;
      ctx.drawImage(
        mark,
        Math.floor(sx - mark.width / 2),
        Math.floor(sy - Math.floor((sprite.height * e.scale) / 2) - 18 + hoverY)
      );
    }

    if (e.vitalRuptureTimer > 0) {
      const vr = this.atlas.powers.vitalRupture;
      ctx.drawImage(
        vr,
        Math.floor(sx - vr.width / 2 + (e.markedTimer > 0 ? 12 : 0)),
        Math.floor(sy - Math.floor((sprite.height * e.scale) / 2) - 18 + hoverY)
      );
    }

    // Crisp status indicators (burn / shock / vulnerable / confused)
    const statusY = Math.floor(sy - Math.floor((sprite.height * e.scale) / 2) - 13 + hoverY);
    let statusOffsetX = -10;
    if (e.burnTimer > 0) {
      ctx.fillStyle = '#f97316';
      ctx.fillRect(sx + statusOffsetX, statusY, 4, 4);
      statusOffsetX += 6;
    }
    if (e.shockTimer > 0) {
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(sx + statusOffsetX, statusY, 4, 4);
      statusOffsetX += 6;
    }
    if (e.vulnerableTimer > 0) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(sx + statusOffsetX, statusY, 4, 4);
      statusOffsetX += 6;
    }
    if (e.confusedTimer > 0) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(sx + statusOffsetX, statusY, 4, 4);
    }

    if (e.eliteShield && e.eliteShield > 0 && e.maxEliteShield) {
      const barW = 34;
      const bx = sx - barW / 2;
      const by = sy - Math.floor((sprite.height * e.scale) / 2) - 11 + hoverY;
      ctx.fillStyle = '#090d14';
      ctx.fillRect(bx - 1, by - 1, barW + 2, 5);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx, by, Math.round(barW * Math.max(0, e.eliteShield / e.maxEliteShield)), 3);
    }

    if (e.hp < e.maxHp || e.isElite) {
      const barW = e.isElite || e.kind === 'abyssal' || e.kind === 'brute' || e.kind === 'devourer' ? 38 : 24;
      const barH = 3;
      const bx = sx - barW / 2;
      const by = sy - Math.floor((sprite.height * e.scale) / 2) - 6 + hoverY;
      ctx.fillStyle = '#090d14';
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
      ctx.fillStyle = e.isElite ? '#f59e0b' : '#ef4444';
      ctx.fillRect(bx, by, Math.round(barW * Math.max(0, e.hp / e.maxHp)), barH);
    }
  }

  private renderBoss(
    ctx: CanvasRenderingContext2D,
    b: BossRuntimeState,
    cx: number,
    cy: number
  ) {
    const sx = Math.floor(b.x - cx);
    const sy = Math.floor(b.y - cy);
    const leapLift = b.isLeaping
      ? Math.sin((b.leapElapsed / Math.max(0.1, b.leapDuration)) * Math.PI) * 34
      : 0;

    // Boss ground aura (intensifies across Phase 1 -> 2 -> 3) + Elemental crest ring
    const bossElemColor = ELEMENT_CATALOG[getBossElement(b.id)].color;
    ctx.save();
    ctx.strokeStyle = b.auraColor;
    ctx.globalAlpha = b.phase === 3 ? 0.85 : b.phase === 2 ? 0.64 : 0.42;
    ctx.lineWidth = b.phase === 3 ? 3 : 2.5;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -this.worldTime * (b.phase === 3 ? 64 : 38);
    ctx.beginPath();
    ctx.arc(sx, sy + 6, b.radius + 10, 0, Math.PI * 2);
    ctx.stroke();

    // Elemental indicator ring
    ctx.setLineDash([]);
    ctx.strokeStyle = bossElemColor;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(sx, sy + 6, b.radius + 14, 0, Math.PI * 2);
    ctx.stroke();

    if (b.phase >= 2) {
      ctx.setLineDash([4, 5]);
      ctx.lineDashOffset = this.worldTime * 48;
      ctx.strokeStyle = b.auraColor;
      ctx.globalAlpha = b.phase === 3 ? 0.58 : 0.34;
      ctx.beginPath();
      ctx.arc(sx, sy + 6, b.radius + 19, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Distinct per-boss silhouette embellishments behind sprite
    ctx.save();
    const bobY = sy - leapLift + Math.sin(this.worldTime * 3.4) * 2;
    if (b.id === 'void_sovereign') {
      // Fractured void wings
      ctx.fillStyle = b.phase >= 2 ? 'rgba(244, 63, 94, 0.38)' : 'rgba(248, 250, 252, 0.28)';
      const flap = Math.sin(this.worldTime * 4.5) * 6;
      ctx.beginPath();
      ctx.moveTo(sx - 10, bobY - 4);
      ctx.lineTo(sx - b.radius - 18, bobY - 22 + flap);
      ctx.lineTo(sx - b.radius - 8, bobY + 12);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx + 10, bobY - 4);
      ctx.lineTo(sx + b.radius + 18, bobY - 22 + flap);
      ctx.lineTo(sx + b.radius + 8, bobY + 12);
      ctx.closePath();
      ctx.fill();
    } else if (b.id === 'rift_architect') {
      // Rotating geometric hyper-prism diamond frame
      ctx.translate(sx, bobY);
      ctx.rotate(this.worldTime * (b.phase === 3 ? 1.5 : 0.85));
      ctx.strokeStyle = b.phase === 3 ? '#f43f5e' : '#38bdf8';
      ctx.lineWidth = 2;
      const rPrism = b.radius + 14;
      ctx.strokeRect(-rPrism, -rPrism, rPrism * 2, rPrism * 2);
      ctx.restore();
      ctx.save();
    } else if (b.id === 'corrupted_matriarch') {
      // Toxic pulsing spore pods orbiting flanks
      for (let i = 0; i < 3 + b.phase; i++) {
        const ang = this.worldTime * 1.4 + (i / (3 + b.phase)) * Math.PI * 2;
        const px = sx + Math.cos(ang) * (b.radius + 12);
        const py = bobY + Math.sin(ang) * (b.radius * 0.65);
        ctx.fillStyle = '#a3e635';
        ctx.fillRect(Math.floor(px - 3), Math.floor(py - 3), 6, 6);
      }
    } else if (b.id === 'pyre_colossus') {
      // Tectonic shoulder magma glow
      ctx.fillStyle = b.phase === 3 ? 'rgba(239, 68, 68, 0.35)' : 'rgba(249, 115, 22, 0.28)';
      ctx.beginPath();
      ctx.arc(sx, bobY, b.radius + 8 + Math.sin(this.worldTime * 6) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = 'rgba(5, 8, 14, 0.58)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + b.radius + 2, b.radius * 1.05, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dash afterimage trail
    if (b.dashTimer > 0) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      const bankDash = this.atlas.bosses[b.id];
      const spDash = bankDash.frames[0];
      ctx.drawImage(
        spDash,
        Math.floor(sx - b.dashDirX * 22 - spDash.width / 2),
        Math.floor(sy - leapLift - b.dashDirY * 22 - spDash.height / 2)
      );
      ctx.restore();
    }

    const frameIdx = Math.floor(b.animTimer * (3.5 + b.phase)) % 2;
    const bank = this.atlas.bosses[b.id];
    const sprite = b.hitFlash > 0 ? bank.flash[frameIdx] : bank.frames[frameIdx];

    ctx.save();
    ctx.translate(sx, sy - leapLift);
    if (b.facing === -1) {
      ctx.scale(-1, 1);
    }
    if (b.scale !== 1) {
      ctx.scale(b.scale, b.scale);
    }
    if (b.phaseInvulnTimer > 0 && Math.floor(this.worldTime * 18) % 2 === 0) {
      ctx.globalAlpha = 0.72;
    }
    if (b.aiState === 'windup') {
      ctx.shadowColor = b.auraColor;
      ctx.shadowBlur = 12;
    }
    ctx.drawImage(sprite, -Math.floor(sprite.width / 2), -Math.floor(sprite.height / 2));
    ctx.restore();

    // Vulnerable recovery break-ring (+25% damage window)
    if (b.vulnerableTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(sx, sy - leapLift, b.radius + 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Phase 3 orbiting dark runes / sparks
    if (b.phase === 3) {
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const ang = this.worldTime * 2.8 + (i / 4) * Math.PI * 2;
        const rx = sx + Math.cos(ang) * (b.radius + 14);
        const ry = sy - leapLift + Math.sin(ang) * (b.radius * 0.72);
        ctx.fillStyle = b.auraColor;
        ctx.fillRect(Math.floor(rx - 3), Math.floor(ry - 3), 6, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.floor(rx - 1), Math.floor(ry - 1), 2, 2);
      }
      ctx.restore();
    }

    // Active Boss Shield ring
    if (b.shield > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sx, sy - leapLift, b.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (b.markedTimer > 0) {
      const mark = this.atlas.powers.ruinMark;
      ctx.drawImage(
        mark,
        Math.floor(sx - mark.width / 2),
        Math.floor(sy - leapLift - Math.floor((sprite.height * b.scale) / 2) - 18)
      );
    }

    if (b.vitalRuptureTimer > 0) {
      const vr = this.atlas.powers.vitalRupture;
      ctx.drawImage(
        vr,
        Math.floor(sx - vr.width / 2 + (b.markedTimer > 0 ? 14 : 0)),
        Math.floor(sy - leapLift - Math.floor((sprite.height * b.scale) / 2) - 18)
      );
    }
  }
}
