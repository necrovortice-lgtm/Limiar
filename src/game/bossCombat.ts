import type { BossCatalogEntry } from './bosses';
import { DIFFICULTY_CATALOG } from './difficulty';
import type { BossAttackDef, DifficultyId } from './progressionTypes';

export interface ScaledBossStats {
  maxHp: number;
  damage: number;
  speed: number;
  armor: number;
  resistance: number;
}

export interface EndlessBossScaleOptions {
  hpMult: number;
  damageMult: number;
  speedMult: number;
  armorBonus: number;
}

/**
 * Computes difficulty-, region-, player-level-, endless-escalation-, and party-size-scaled boss stats.
 * partySize defaults to 1 and cleanly supports future multiplayer scaling.
 */
export function computeBossScaledStats(
  def: BossCatalogEntry,
  regionDifficultyMult: number,
  difficultyId: DifficultyId,
  playerLevel: number,
  partySize = 1,
  endlessScale?: EndlessBossScaleOptions
): ScaledBossStats {
  const diff = DIFFICULTY_CATALOG[difficultyId] ?? DIFFICULTY_CATALOG.normal;
  const levelFactor = 1 + Math.max(0, playerLevel - 1) * 0.085;
  const partyHpFactor = 1 + Math.max(0, partySize - 1) * 0.72;
  const partyDmgFactor = 1 + Math.max(0, partySize - 1) * 0.15;

  const eHp = endlessScale?.hpMult ?? 1;
  const eDmg = endlessScale?.damageMult ?? 1;
  const eSpd = endlessScale?.speedMult ?? 1;
  const eArm = endlessScale?.armorBonus ?? 0;

  return {
    maxHp: Math.round(
      def.maxHp *
        (0.9 + 0.1 * regionDifficultyMult) *
        diff.bossHpMult *
        levelFactor *
        partyHpFactor *
        eHp
    ),
    damage: Math.round(
      def.damage *
        (0.9 + 0.1 * regionDifficultyMult) *
        diff.bossDamageMult *
        partyDmgFactor *
        eDmg
    ),
    speed: Math.round(def.speed * diff.bossSpeedMult * eSpd),
    armor: Math.round(
      def.baseArmor + (difficultyId === 'normal' ? 0 : diff.bossResistanceBonus * 18) + eArm
    ),
    resistance: Math.min(0.48, def.baseResistance + diff.bossResistanceBonus),
  };
}

export interface BossDamageInput {
  rawAmount: number;
  isMarked: boolean;
  markTier: number;
  bossArmor: number;
  bossResistance: number;
  phaseArmorBonus: number;
  phaseResistanceBonus: number;
  maxHp: number;
  currentHp: number;
  currentShield: number;
  phase: 1 | 2 | 3;
  phaseInvulnTimer: number;
  burstWindowDmg: number;
  isVulnerable?: boolean;
}

export interface BossDamageOutput {
  appliedTotal: number;
  shieldAbsorbed: number;
  hpDamage: number;
  nextShield: number;
  nextHp: number;
  nextBurstWindowDmg: number;
  crossedPhaseTo: 2 | 3 | null;
}

/**
 * Mitigates boss damage using armor, resistance, per-hit anti-one-shot cap,
 * burst dampening, vulnerability window bonus, shield absorption, and phase-boundary clamping
 * so phases cannot be skipped by extreme burst builds.
 */
export function computeBossDamageTaken(input: BossDamageInput): BossDamageOutput {
  if (input.currentHp <= 0 || input.phaseInvulnTimer > 0) {
    return {
      appliedTotal: 0,
      shieldAbsorbed: 0,
      hpDamage: 0,
      nextShield: input.currentShield,
      nextHp: input.currentHp,
      nextBurstWindowDmg: input.burstWindowDmg,
      crossedPhaseTo: null,
    };
  }

  let dmg = Math.max(1, input.rawAmount);
  if (input.isMarked) {
    dmg *= 1.4 + input.markTier * 0.14;
  }
  if (input.isVulnerable) {
    dmg *= 1.25;
  }

  const effectiveArmor = Math.max(0, input.bossArmor + input.phaseArmorBonus);
  const armorFactor = 100 / (100 + effectiveArmor * 4.5);
  const effectiveResist = Math.min(
    0.65,
    Math.max(0, input.bossResistance + input.phaseResistanceBonus)
  );
  dmg = dmg * armorFactor * (1 - effectiveResist);

  // Per-hit cap: no single hit can deal more than 7.5% of maxHp
  const perHitCap = Math.max(12, input.maxHp * 0.075);
  dmg = Math.min(dmg, perHitCap);

  // Short-window burst dampening to keep 3-phase fights tense and fair
  const burstThreshold = input.maxHp * 0.14;
  if (input.burstWindowDmg > burstThreshold) {
    dmg *= 0.35;
  }

  const finalAmount = Math.max(1, Math.round(dmg));
  let shieldAbsorbed = 0;
  let hpDmg = finalAmount;
  let nextShield = input.currentShield;

  if (nextShield > 0) {
    shieldAbsorbed = Math.min(nextShield, hpDmg);
    nextShield -= shieldAbsorbed;
    hpDmg -= shieldAbsorbed;
  }

  let nextHp = Math.max(0, input.currentHp - hpDmg);
  let crossedPhaseTo: 2 | 3 | null = null;

  // Clamp phase boundaries so burst never skips Phase 2 or kills straight from Phase 1
  if (input.phase === 1) {
    const p2Threshold = Math.floor(input.maxHp * 0.7);
    if (nextHp <= p2Threshold) {
      nextHp = p2Threshold;
      hpDmg = Math.max(0, input.currentHp - nextHp);
      crossedPhaseTo = 2;
    }
  } else if (input.phase === 2) {
    const p3Threshold = Math.floor(input.maxHp * 0.35);
    if (nextHp <= p3Threshold) {
      nextHp = p3Threshold;
      hpDmg = Math.max(0, input.currentHp - nextHp);
      crossedPhaseTo = 3;
    }
  }

  return {
    appliedTotal: shieldAbsorbed + hpDmg,
    shieldAbsorbed,
    hpDamage: hpDmg,
    nextShield,
    nextHp,
    nextBurstWindowDmg: input.burstWindowDmg + finalAmount,
    crossedPhaseTo,
  };
}

/**
 * Selects a fair, phase-appropriate attack without endlessly repeating the same skill.
 */
export function pickNextBossAttack(
  attacks: BossAttackDef[],
  phase: 1 | 2 | 3,
  distToPlayer: number,
  cooldowns: Record<string, number>,
  lastAttackId: string | null
): BossAttackDef | null {
  const phaseEligible = attacks.filter((a) => a.phases.includes(phase));
  if (phaseEligible.length === 0) return null;

  const ready = phaseEligible.filter((a) => (cooldowns[a.id] ?? 0) <= 0);
  const pool = ready.length > 0 ? ready : phaseEligible;

  const inRange = pool.filter(
    (a) => distToPlayer >= a.minRange && distToPlayer <= a.maxRange
  );
  const candidates = inRange.length > 0 ? inRange : pool;

  const nonRepeat =
    candidates.length > 1 && lastAttackId
      ? candidates.filter((a) => a.id !== lastAttackId)
      : candidates;

  return nonRepeat[Math.floor(Math.random() * nonRepeat.length)] ?? null;
}
