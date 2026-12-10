import { ALL_BOSS_IDS, BOSS_CATALOG } from './bosses';
import type { BossId, RegionId } from './progressionTypes';
import type { EnemyKind } from './types';

export const ENDLESS_BOSS_INTERVAL_SECONDS = 120; // 2 minutes per recurring boss
export const ENDLESS_BOSS_WARNING_SECONDS = 15; // Clear 15s warning before boss spawns

export interface EndlessScalingSnapshot {
  stage: number; // 1-based minute stage (1 at 0..59s, 2 at 60..119s, etc.)
  minutesSurvived: number;
  enemyHpMult: number;
  enemyDamageMult: number;
  enemySpeedMult: number;
  spawnInterval: number;
  maxEnemies: number;
  batchCount: number;
  eliteChance: number;
  dualModifierChance: number;
  bossHpMult: number;
  bossDamageMult: number;
  bossSpeedMult: number;
  bossArmorBonus: number;
  stageTitle: string;
}

const STAGE_TITLES = [
  'Presságio Crescentes',
  'Maré do Crepúsculo',
  'Vigília Hostil',
  'Convergência Sombria',
  'Pressão Abissal',
  'Ruptura Contínua',
  'Domínio dos Guardiões',
  'Singularidade Eterna',
];

export function getEndlessStageTitle(stage: number): string {
  const idx = Math.max(0, Math.min(STAGE_TITLES.length - 1, stage - 1));
  return STAGE_TITLES[idx];
}

/**
 * Computes progressive, balanced scaling for Endless Mode.
 * - Grows steadily every minute without sudden unplayable spikes.
 * - Soft-caps damage and speed so movement & positioning stay decisive instead of instant one-shots.
 */
export function computeEndlessScaling(
  endlessElapsedSeconds: number,
  endlessBossesDefeated: number
): EndlessScalingSnapshot {
  const safeSeconds = Math.max(0, endlessElapsedSeconds);
  const minutesSurvived = Math.floor(safeSeconds / 60);
  const stage = minutesSurvived + 1;

  // Smooth HP escalation: keeps pace with ascended & synergy builds
  const enemyHpMult =
    1 +
    minutesSurvived * 0.26 +
    Math.pow(minutesSurvived, 1.32) * 0.06 +
    endlessBossesDefeated * 0.16;

  // Bounded damage curve: threatening without artificial one-shots
  const linearDmg = minutesSurvived * 0.1 + endlessBossesDefeated * 0.08;
  const softDmg = minutesSurvived > 12 ? (minutesSurvived - 12) * 0.04 : 0;
  const enemyDamageMult = Math.min(3.8, 1 + linearDmg - softDmg);

  // Speed caps cleanly so kiting remains skill-based
  const enemySpeedMult = Math.min(1.38, 1 + minutesSurvived * 0.022);

  // Spawn pressure increases gradually with safe pooling caps
  const spawnInterval = Math.max(0.24, 0.72 - minutesSurvived * 0.032);
  const maxEnemies = Math.min(124, 48 + minutesSurvived * 5 + endlessBossesDefeated * 3);
  const batchCount = Math.min(5, 2 + Math.floor(minutesSurvived / 3));

  const eliteChance = Math.min(0.28, 0.12 + minutesSurvived * 0.012);
  const dualModifierChance = Math.min(0.7, 0.18 + minutesSurvived * 0.05);

  // Boss escalation per cycle & minute
  const bossHpMult = 1 + endlessBossesDefeated * 0.42 + minutesSurvived * 0.08;
  const bossDamageMult = Math.min(2.6, 1 + endlessBossesDefeated * 0.14 + minutesSurvived * 0.03);
  const bossSpeedMult = Math.min(1.26, 1 + endlessBossesDefeated * 0.04);
  const bossArmorBonus = Math.min(14, endlessBossesDefeated * 2);

  return {
    stage,
    minutesSurvived,
    enemyHpMult,
    enemyDamageMult,
    enemySpeedMult,
    spawnInterval,
    maxEnemies,
    batchCount,
    eliteChance,
    dualModifierChance,
    bossHpMult,
    bossDamageMult,
    bossSpeedMult,
    bossArmorBonus,
    stageTitle: getEndlessStageTitle(stage),
  };
}

/**
 * Picks region-aware + endless-stage-aware enemy combinations so waves evolve with distinct tactical roles
 * (e.g., Protectors shielding Bruisers/Automatons, Spitters & Summoners pressuring from range, Wraiths flanking).
 */
export function pickEndlessEnemyKind(
  stage: number,
  regionWeights: Partial<Record<EnemyKind, number>>
): EnemyKind {
  const weights: Partial<Record<EnemyKind, number>> = { ...regionWeights };

  // Progressively unlock tactical combinations across endless minutes
  if (stage >= 2) {
    weights.hunter = (weights.hunter ?? 4) + 3;
    weights.spitter = (weights.spitter ?? 4) + 3;
    weights.protector = (weights.protector ?? 2) + 2;
    weights.centelha_caotica = (weights.centelha_caotica ?? 4) + 3;
    weights.escriba_dourado = (weights.escriba_dourado ?? 4) + 3;
  }
  if (stage >= 3) {
    weights.bomber = (weights.bomber ?? 3) + 3;
    weights.wraith = (weights.wraith ?? 3) + 3;
    weights.automaton = (weights.automaton ?? 3) + 3;
    weights.espectro_cinzento = (weights.espectro_cinzento ?? 3) + 4;
    weights.fera_sanguinaria = (weights.fera_sanguinaria ?? 3) + 4;
  }
  if (stage >= 4) {
    weights.summoner = (weights.summoner ?? 2) + 3;
    weights.devourer = (weights.devourer ?? 2) + 3;
    weights.protector = (weights.protector ?? 4) + 3;
    weights.arauto_do_medo = (weights.arauto_do_medo ?? 2) + 5;
  }
  if (stage >= 6) {
    weights.brute = (weights.brute ?? 3) + 3;
    weights.parasite = (weights.parasite ?? 3) + 2;
    weights.arauto_do_medo = (weights.arauto_do_medo ?? 4) + 4;
  }

  const entries = Object.entries(weights) as Array<[EnemyKind, number | undefined]>;
  let total = 0;
  for (const [, w] of entries) {
    if (w && w > 0) total += w;
  }
  if (total <= 0) return 'crawler';

  let roll = Math.random() * total;
  for (const [kind, w] of entries) {
    if (!w || w <= 0) continue;
    roll -= w;
    if (roll <= 0) return kind;
  }
  return 'crawler';
}

/**
 * Selects the next recurring Boss in Endless Mode, rotating through the 6 unique bosses
 * rather than repeating the exact same fight endlessly, while prioritizing stronger guardians over time.
 */
export function pickNextEndlessBoss(
  regionBossId: BossId,
  lastBossId: BossId | null,
  endlessBossesDefeated: number
): BossId {
  // Ordered progression from Ruinas -> Fratura
  const ordered: BossId[] = [
    'harbinger_abyss',
    'corrupted_matriarch',
    'omega_sentinel',
    'void_sovereign',
    'pyre_colossus',
    'rift_architect',
  ].filter((id): id is BossId => id in BOSS_CATALOG);

  const pool = ordered.length > 0 ? ordered : ALL_BOSS_IDS;
  const startIndex = Math.max(0, pool.indexOf(regionBossId));
  // Step forward cleanly through all bosses; endlessBossesDefeated === 0 spawns the next guardian in rotation
  const idx = (startIndex + 1 + endlessBossesDefeated) % pool.length;
  let chosen = pool[idx];

  if (chosen === lastBossId && pool.length > 1) {
    chosen = pool[(idx + 1) % pool.length];
  }
  return chosen;
}

export function getEndlessCycleRoman(cycleNumber: number): string {
  const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  if (cycleNumber >= 1 && cycleNumber <= romans.length) {
    return romans[cycleNumber - 1];
  }
  return `${cycleNumber}`;
}

export function computeEndlessBossFragmentReward(
  baseBossFragments: number,
  endlessCycle: number,
  regionMultiplier: number,
  difficultyRewardMult: number
): number {
  const cycleBonus = 1 + Math.min(1.5, Math.max(0, endlessCycle - 1) * 0.22);
  return Math.max(
    18,
    Math.round(baseBossFragments * 0.75 * cycleBonus * regionMultiplier * difficultyRewardMult)
  );
}

export interface EndlessPersonalBestCheck {
  isNewBestTime: boolean;
  isNewBestBosses: boolean;
  isNewBestKills: boolean;
}

export function evaluateEndlessRecords(
  endlessElapsedTime: number,
  endlessBossesDefeated: number,
  kills: number,
  prevRecords: {
    endlessBestTime?: number;
    endlessBestBosses?: number;
    endlessBestKills?: number;
    endlessBestRegion?: RegionId;
  }
): EndlessPersonalBestCheck {
  const prevTime = prevRecords.endlessBestTime ?? 0;
  const prevBosses = prevRecords.endlessBestBosses ?? 0;
  const prevKills = prevRecords.endlessBestKills ?? 0;

  return {
    isNewBestTime: endlessElapsedTime > prevTime && endlessElapsedTime >= 5,
    isNewBestBosses: endlessBossesDefeated > prevBosses && endlessBossesDefeated > 0,
    isNewBestKills: kills > prevKills && kills > 0,
  };
}
