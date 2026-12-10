import {
  getAscensionForPower,
  getAscensionForWeapon,
  isAscensionEligible,
} from './ascensions';
import {
  computePowerAffinityBonus,
  computeWeaponAffinityBonus,
  getPowerCircleAtLevel,
  type SelectableElementId,
} from './elements';
import {
  ALL_POWER_IDS,
  POWER_CATALOG,
  computePowerStatsAtLevel,
  computeProgressiveMedoBonus,
  createPowerInstance,
} from './powers';
import type {
  InRunWeaponModState,
  InRunWeaponState,
  WeaponId,
} from './progressionTypes';
import { SYNERGY_REGISTRY, getUnlockedSynergyCandidates } from './synergies';
import type {
  PassiveUpgradeId,
  PlayerState,
  PowerId,
  PowerInstanceState,
  UpgradeId,
  UpgradeOption,
} from './types';
import { ALL_WEAPON_IDS, WEAPON_CATALOG } from './weapons';

export const MAX_IN_RUN_WEAPONS = 6;
export const MAX_IN_RUN_POWERS = 6;
export const MAX_ITEM_EVOLUTION_LEVEL = 6;

export interface PassiveUpgradeDef {
  id: PassiveUpgradeId;
  title: string;
  description: string;
  effectText: string;
  maxLevel: number;
  accentColor: string;
}

export const PASSIVE_UPGRADE_CATALOG: Record<PassiveUpgradeId, PassiveUpgradeDef> = {
  p_damage: {
    id: 'p_damage',
    title: 'Força Sombria',
    description: 'Amplia o dano global de todas as armas e poderes nesta expedição.',
    effectText: '+12% Dano global por nível',
    maxLevel: 5,
    accentColor: '#f59e0b',
  },
  p_attack_speed: {
    id: 'p_attack_speed',
    title: 'Cadência Frenética',
    description: 'Acelera a velocidade de ataque de todas as armas ativas.',
    effectText: '+10% Velocidade de ataque por nível',
    maxLevel: 5,
    accentColor: '#38bdf8',
  },
  p_move_speed: {
    id: 'p_move_speed',
    title: 'Passos Velozes',
    description: 'Aumenta a velocidade de movimentação da Sentinela na arena.',
    effectText: '+8% Velocidade de movimento por nível',
    maxLevel: 5,
    accentColor: '#34d399',
  },
  p_max_hp: {
    id: 'p_max_hp',
    title: 'Vigor Imortal',
    description: 'Aumenta a Vida máxima e restaura 25 pontos de Vida imediatamente.',
    effectText: '+25 Vida Máx. + cura imediata',
    maxLevel: 5,
    accentColor: '#10b981',
  },
  p_regen: {
    id: 'p_regen',
    title: 'Regeneração Vital',
    description: 'Restaura Vida continuamente segundo a segundo durante a expedição.',
    effectText: '+1.2 Vida/s por nível',
    maxLevel: 5,
    accentColor: '#fb7185',
  },
  p_crit_chance: {
    id: 'p_crit_chance',
    title: 'Foco Letal',
    description: 'Aumenta a chance de acertos críticos em armas e habilidades.',
    effectText: '+6% Chance crítica por nível',
    maxLevel: 5,
    accentColor: '#fbbf24',
  },
  p_crit_damage: {
    id: 'p_crit_damage',
    title: 'Golpe Devastador',
    description: 'Amplifica o multiplicador de dano causado por acertos críticos.',
    effectText: '+25% Dano crítico por nível',
    maxLevel: 5,
    accentColor: '#f97316',
  },
  p_magnet: {
    id: 'p_magnet',
    title: 'Campo Magnético',
    description: 'Expande o alcance de atração de pedras de experiência e orbes.',
    effectText: '+24% Alcance de coleta por nível',
    maxLevel: 5,
    accentColor: '#a78bfa',
  },
  p_cooldown: {
    id: 'p_cooldown',
    title: 'Fluxo Acelerado',
    description: 'Reduz o tempo de recarga dos poderes sobrenaturais e da habilidade ativa.',
    effectText: '-7% Recarga de poderes por nível',
    maxLevel: 5,
    accentColor: '#22d3ee',
  },
  p_duration: {
    id: 'p_duration',
    title: 'Persistência Arcana',
    description: 'Prolonga a duração de zonas, barreiras, invocações e efeitos de estado.',
    effectText: '+14% Duração dos efeitos por nível',
    maxLevel: 5,
    accentColor: '#c084fc',
  },
  p_armor: {
    id: 'p_armor',
    title: 'Resistência a Danos',
    description: 'Reduz o dano recebido de inimigos, projéteis e perigos da arena.',
    effectText: '+2.5 Armadura e redução de dano por nível',
    maxLevel: 5,
    accentColor: '#94a3b8',
  },
};

export const ALL_PASSIVE_UPGRADE_IDS: PassiveUpgradeId[] = Object.keys(
  PASSIVE_UPGRADE_CATALOG
) as PassiveUpgradeId[];

export interface UpgradeDraftContext {
  playerLevel: number;
  playerElement: SelectableElementId;
  appliedPassives: Partial<Record<string, number>>;
  inRunWeapons: InRunWeaponState[];
  unlockedWeapons: WeaponId[];
  activePowers: Partial<Record<PowerId, PowerInstanceState>>;
  unlockedPowers: PowerId[];
  activeSynergies: string[];
  previousOptionIds?: UpgradeId[];
}

interface WeightedCandidate {
  weight: number;
  option: UpgradeOption;
}

function buildWeaponAcquireOption(
  id: WeaponId,
  playerElement: SelectableElementId
): UpgradeOption {
  const def = WEAPON_CATALOG[id];
  const aff = computeWeaponAffinityBonus(id, def.element, playerElement, 1, false);
  return {
    id: `weapon_acquire:${id}`,
    title: def.name,
    description: def.description,
    effectText: def.levelSteps[0],
    category: 'Arma',
    maxLevel: MAX_ITEM_EVOLUTION_LEVEL,
    currentLevel: 0,
    nextLevel: 1,
    accentColor: def.accentColor,
    element: def.element,
    circleTier: 1,
    nextCircleTier: 1,
    weaponId: id,
    hasAffinity: aff.hasAffinity,
    affinityText: aff.hasAffinity ? aff.summaryText : undefined,
  };
}

function buildWeaponLevelOption(
  w: InRunWeaponState,
  playerElement: SelectableElementId
): UpgradeOption {
  const def = WEAPON_CATALOG[w.id];
  const nextLv = Math.min(MAX_ITEM_EVOLUTION_LEVEL, w.level + 1);
  const curCircle = getPowerCircleAtLevel(w.level, false);
  const nextCircle = getPowerCircleAtLevel(nextLv, false);
  const stepText = def.levelSteps[nextLv - 1] ?? def.specialText;
  const aff = computeWeaponAffinityBonus(w.id, def.element, playerElement, nextLv, false);
  return {
    id: `weapon_level:${w.id}`,
    title: def.name,
    description: def.description,
    effectText: stepText,
    category: 'Evolução de Arma',
    maxLevel: MAX_ITEM_EVOLUTION_LEVEL,
    currentLevel: w.level,
    nextLevel: nextLv,
    accentColor: def.accentColor,
    element: def.element,
    circleTier: curCircle,
    nextCircleTier: nextCircle,
    isMaxEvolution: nextLv >= MAX_ITEM_EVOLUTION_LEVEL,
    weaponId: w.id,
    hasAffinity: aff.hasAffinity,
    affinityText: aff.hasAffinity ? aff.summaryText : undefined,
  };
}

function buildWeaponAscensionOption(
  w: InRunWeaponState,
  playerElement: SelectableElementId
): UpgradeOption | null {
  const asc = getAscensionForWeapon(w.id);
  if (!asc) return null;
  const def = WEAPON_CATALOG[w.id];
  const aff = computeWeaponAffinityBonus(w.id, def.element, playerElement, w.level, true);
  return {
    id: `weapon_ascend:${w.id}`,
    title: asc.ascendedName,
    description: asc.description,
    effectText: asc.transformationSummary,
    category: 'Ascensão Suprema',
    maxLevel: MAX_ITEM_EVOLUTION_LEVEL,
    currentLevel: w.level,
    nextLevel: w.level,
    isAscension: true,
    isMaxEvolution: true,
    accentColor: asc.accentColor,
    element: def.element,
    circleTier: 4,
    nextCircleTier: 4,
    weaponId: w.id,
    hasAffinity: aff.hasAffinity,
    affinityText: aff.hasAffinity ? aff.summaryText : undefined,
  };
}

function buildPowerUnlockOption(
  id: PowerId,
  playerElement: SelectableElementId
): UpgradeOption {
  const def = POWER_CATALOG[id];
  const initialCircle = getPowerCircleAtLevel(1, false);
  const aff = computePowerAffinityBonus(id, def.element, playerElement, 1, false);
  return {
    id: `${id}:unlock`,
    title: def.name,
    description: def.shortDesc,
    effectText: def.levelSteps[0],
    category: 'Poder',
    maxLevel: MAX_ITEM_EVOLUTION_LEVEL,
    currentLevel: 0,
    nextLevel: 1,
    accentColor: def.accentColor,
    element: def.element,
    circleTier: initialCircle,
    nextCircleTier: initialCircle,
    isMaxEvolution: false,
    powerId: id,
    powerCategory: def.category,
    hasAffinity: aff.hasAffinity,
    affinityText: aff.hasAffinity
      ? aff.summaryText
      : def.element === 'medo'
        ? 'Medo Progressivo · +10 de dano e maior eficácia a cada ativação'
        : undefined,
  };
}

function buildPowerLevelOption(
  pw: PowerInstanceState,
  playerElement: SelectableElementId
): UpgradeOption {
  const def = POWER_CATALOG[pw.id];
  const nextLv = Math.min(MAX_ITEM_EVOLUTION_LEVEL, pw.level + 1);
  const curCircle = getPowerCircleAtLevel(pw.level, false);
  const nextCircle = getPowerCircleAtLevel(nextLv, false);
  const stepText = def.levelSteps[nextLv - 1] ?? def.shortDesc;
  const aff = computePowerAffinityBonus(pw.id, def.element, playerElement, nextLv, false);
  const curMedoBonus = pw.progressiveDamageBonus ?? 0;
  return {
    id: `power_level:${pw.id}`,
    title: def.name,
    description: def.shortDesc,
    effectText: stepText,
    category: 'Poder',
    maxLevel: MAX_ITEM_EVOLUTION_LEVEL,
    currentLevel: pw.level,
    nextLevel: nextLv,
    accentColor: def.accentColor,
    element: def.element,
    circleTier: curCircle,
    nextCircleTier: nextCircle,
    isMaxEvolution: nextLv >= MAX_ITEM_EVOLUTION_LEVEL,
    powerId: pw.id,
    powerCategory: def.category,
    hasAffinity: aff.hasAffinity,
    affinityText: aff.hasAffinity
      ? aff.summaryText
      : def.element === 'medo'
        ? `Medo Progressivo · +10 dano/ativação${curMedoBonus > 0 ? ` (Atual: +${curMedoBonus} dano)` : ''}`
        : undefined,
  };
}

function buildPowerAscensionOption(
  pw: PowerInstanceState,
  playerElement: SelectableElementId
): UpgradeOption | null {
  const asc = getAscensionForPower(pw.id);
  if (!asc) return null;
  const pDef = POWER_CATALOG[pw.id];
  const aff = computePowerAffinityBonus(pw.id, pDef.element, playerElement, pw.level, true);
  const curMedoBonus = pw.progressiveDamageBonus ?? 0;
  return {
    id: `power_ascend:${pw.id}`,
    title: asc.ascendedName,
    description: asc.description,
    effectText: asc.transformationSummary,
    category: 'Ascensão Suprema',
    maxLevel: MAX_ITEM_EVOLUTION_LEVEL,
    currentLevel: pw.level,
    nextLevel: pw.level,
    isAscension: true,
    isMaxEvolution: true,
    accentColor: asc.accentColor,
    element: pDef.element,
    circleTier: 4,
    nextCircleTier: 4,
    powerId: pw.id,
    powerCategory: pDef.category,
    hasAffinity: aff.hasAffinity,
    affinityText: aff.hasAffinity
      ? aff.summaryText
      : pDef.element === 'medo'
        ? `Medo Progressivo Supremo · +10 dano/ativação${curMedoBonus > 0 ? ` (Atual: +${curMedoBonus} dano)` : ''}`
        : undefined,
  };
}

export function buildAllEligibleCandidates(
  ctx: UpgradeDraftContext
): WeightedCandidate[] {
  const pool: WeightedCandidate[] = [];
  const passiveCount = ALL_PASSIVE_UPGRADE_IDS.reduce(
    (sum, pid) => sum + (ctx.appliedPassives[pid] ?? 0),
    0
  );

  // 1. Supreme Ascensions (highest priority when eligible)
  for (const w of ctx.inRunWeapons) {
    const asc = getAscensionForWeapon(w.id);
    if (
      asc &&
      isAscensionEligible(
        asc,
        w.level,
        w.ascended,
        ctx.playerLevel,
        ctx.inRunWeapons,
        ctx.activePowers,
        passiveCount
      )
    ) {
      const opt = buildWeaponAscensionOption(w, ctx.playerElement);
      if (opt) pool.push({ weight: 95, option: opt });
    }
  }

  for (const pw of Object.values(ctx.activePowers)) {
    if (!pw) continue;
    const asc = getAscensionForPower(pw.id);
    if (
      asc &&
      isAscensionEligible(
        asc,
        pw.level,
        pw.ascended,
        ctx.playerLevel,
        ctx.inRunWeapons,
        ctx.activePowers,
        passiveCount
      )
    ) {
      const opt = buildPowerAscensionOption(pw, ctx.playerElement);
      if (opt) pool.push({ weight: 95, option: opt });
    }
  }

  // 2. Weapon + Power Synergies
  const synergies = getUnlockedSynergyCandidates(
    ctx.inRunWeapons,
    ctx.activePowers,
    ctx.activeSynergies
  );
  for (const syn of synergies) {
    const synElement =
      syn.element ??
      POWER_CATALOG[syn.requiredPower]?.element ??
      (syn.requiredWeapon ? WEAPON_CATALOG[syn.requiredWeapon]?.element : undefined);
    const synPw = ctx.activePowers[syn.requiredPower];
    const synCircle = synPw
      ? synPw.circleTier ?? getPowerCircleAtLevel(synPw.level, synPw.ascended)
      : getPowerCircleAtLevel(1, false);
    const synAff = synElement === ctx.playerElement;
    pool.push({
      weight: 56,
      option: {
        id: `synergy:${syn.id}`,
        title: syn.name,
        description: syn.description,
        effectText: syn.specialBehaviorText ?? syn.description,
        category: 'Sinergia',
        maxLevel: 1,
        currentLevel: 0,
        nextLevel: 1,
        accentColor: syn.accentColor,
        element: synElement,
        circleTier: synCircle,
        synergyId: syn.id,
        weaponId: syn.requiredWeapon,
        powerId: syn.requiredPower,
        hasAffinity: synAff,
        affinityText: synAff ? 'Sinergia em ressonância com seu elemento' : undefined,
      },
    });
  }

  // 3. Level up owned In-Run Weapons (1/6 -> 6/6)
  for (const w of ctx.inRunWeapons) {
    if (w.level < MAX_ITEM_EVOLUTION_LEVEL) {
      const opt = buildWeaponLevelOption(w, ctx.playerElement);
      pool.push({
        weight: Math.round((28 + w.level * 2) * (opt.hasAffinity ? 1.12 : 1)),
        option: opt,
      });
    }
  }

  // 4. Acquire new unlocked weapon if under max in-run slots
  const ownedWeaponSet = new Set(ctx.inRunWeapons.map((w) => w.id));
  if (ctx.inRunWeapons.length < MAX_IN_RUN_WEAPONS) {
    const candidateWeapons = ctx.unlockedWeapons.filter(
      (id) => !ownedWeaponSet.has(id) && id in WEAPON_CATALOG
    );
    for (const wid of candidateWeapons) {
      const opt = buildWeaponAcquireOption(wid, ctx.playerElement);
      const baseWeight = ctx.inRunWeapons.length < 3 ? 20 : 12;
      pool.push({
        weight: Math.round(baseWeight * (opt.hasAffinity ? 1.15 : 1)),
        option: opt,
      });
    }
  }

  // 5. Level up owned Powers (1/6 -> 6/6)
  const ownedPowerIds = Object.keys(ctx.activePowers) as PowerId[];
  for (const pid of ownedPowerIds) {
    const pw = ctx.activePowers[pid];
    if (!pw) continue;
    if (pw.level < MAX_ITEM_EVOLUTION_LEVEL) {
      const opt = buildPowerLevelOption(pw, ctx.playerElement);
      pool.push({
        weight: Math.round((26 + pw.level * 2) * (opt.hasAffinity ? 1.12 : 1)),
        option: opt,
      });
    }
  }

  // 6. Unlock new unlocked Powers if under max slots
  if (ownedPowerIds.length < MAX_IN_RUN_POWERS) {
    const allowedPowers =
      ctx.unlockedPowers.length > 0 ? ctx.unlockedPowers : ALL_POWER_IDS;
    for (const pid of allowedPowers) {
      if (!ctx.activePowers[pid] && pid in POWER_CATALOG) {
        const opt = buildPowerUnlockOption(pid, ctx.playerElement);
        const baseWeight = ownedPowerIds.length < 3 ? 24 : 14;
        pool.push({
          weight: Math.round(baseWeight * (opt.hasAffinity ? 1.15 : 1)),
          option: opt,
        });
      }
    }
  }

  // 7. 10 In-Run Passive Upgrades
  for (const pid of ALL_PASSIVE_UPGRADE_IDS) {
    const def = PASSIVE_UPGRADE_CATALOG[pid];
    const cur = ctx.appliedPassives[pid] ?? 0;
    if (cur < def.maxLevel) {
      pool.push({
        weight: 10,
        option: {
          id: pid,
          title: def.title,
          description: def.description,
          effectText: def.effectText,
          category: 'Passiva',
          maxLevel: def.maxLevel,
          currentLevel: cur,
          nextLevel: cur + 1,
          accentColor: def.accentColor,
        },
      });
    }
  }

  return pool;
}

function pickWeighted(candidates: WeightedCandidate[]): WeightedCandidate {
  const totalWeight = candidates.reduce((acc, c) => acc + Math.max(1, c.weight), 0);
  let roll = Math.random() * totalWeight;
  for (const c of candidates) {
    roll -= Math.max(1, c.weight);
    if (roll <= 0) return c;
  }
  return candidates[candidates.length - 1];
}

export function rollUpgradeChoices(
  ctx: UpgradeDraftContext,
  count = 3
): UpgradeOption[] {
  const allCandidates = buildAllEligibleCandidates(ctx);
  if (allCandidates.length === 0) return [];

  // When rerolling, avoid repeating the exact previous set if enough alternatives exist
  const prevSet = new Set(ctx.previousOptionIds ?? []);
  const freshPool =
    prevSet.size > 0
      ? allCandidates.filter((c) => !prevSet.has(c.option.id))
      : allCandidates;

  const primaryPool =
    freshPool.length >= Math.min(count, allCandidates.length)
      ? [...freshPool]
      : [...allCandidates];

  const chosen: UpgradeOption[] = [];
  const chosenIds = new Set<UpgradeId>();

  // First pass: encourage category diversity if possible (e.g. weapon/power/passive)
  const poolCopy = [...primaryPool];
  while (chosen.length < count && poolCopy.length > 0) {
    const pick = pickWeighted(poolCopy);
    const idx = poolCopy.indexOf(pick);
    if (idx !== -1) poolCopy.splice(idx, 1);

    if (!chosenIds.has(pick.option.id)) {
      chosenIds.add(pick.option.id);
      chosen.push(pick.option);
    }
  }

  // Fallback fill from full pool if primaryPool ran out during a reroll
  if (chosen.length < count) {
    const remaining = allCandidates.filter((c) => !chosenIds.has(c.option.id));
    while (chosen.length < count && remaining.length > 0) {
      const pick = pickWeighted(remaining);
      const idx = remaining.indexOf(pick);
      if (idx !== -1) remaining.splice(idx, 1);
      chosenIds.add(pick.option.id);
      chosen.push(pick.option);
    }
  }

  return chosen;
}

export function getAllWeaponCatalogIds(): WeaponId[] {
  return ALL_WEAPON_IDS;
}

export function recalculateActivePowerStats(
  activePowers: Partial<Record<PowerId, PowerInstanceState>>,
  powerBaseLevels: Partial<Record<PowerId, number>>,
  cooldownReduction: number,
  effectDurationMult: number,
  playerElement: SelectableElementId = 'energia'
): void {
  const cdFactor = Math.max(0.45, 1 - cooldownReduction);
  for (const pid of Object.keys(activePowers) as PowerId[]) {
    const inst = activePowers[pid];
    if (!inst) continue;
    const baseLv = powerBaseLevels[pid] ?? 1;
    const computed = computePowerStatsAtLevel(
      pid,
      inst.level,
      baseLv,
      inst.ascended
    );
    const aff = computePowerAffinityBonus(
      pid,
      POWER_CATALOG[pid].element,
      playerElement,
      inst.level,
      inst.ascended
    );
    const medoProg =
      POWER_CATALOG[pid].element === 'medo'
        ? computeProgressiveMedoBonus(inst.activationCount ?? 0)
        : null;
    inst.circleTier = computed.circleTier;
    inst.progressiveDamageBonus = medoProg ? medoProg.damageBonus : 0;
    inst.damage =
      Math.round(computed.damage * aff.damageMult) + (medoProg ? medoProg.damageBonus : 0);
    inst.maxCooldown = Math.max(
      0.26,
      Number(
        (
          computed.maxCooldown *
          cdFactor *
          aff.cooldownMult *
          (medoProg ? medoProg.cooldownMult : 1)
        ).toFixed(2)
      )
    );
    inst.range = Math.round(
      computed.range * aff.rangeMult * (medoProg ? medoProg.rangeMult : 1)
    );
    inst.count = computed.count;
    inst.duration = Number(
      (
        computed.duration *
        effectDurationMult *
        aff.durationMult *
        (medoProg ? medoProg.durationMult : 1)
      ).toFixed(2)
    );
    inst.specialTier = computed.specialTier;
  }
}

export function applyInRunUpgrade(
  id: UpgradeId,
  player: PlayerState,
  appliedPassives: Partial<Record<string, number>>,
  inRunWeapons: InRunWeaponState[],
  activePowers: Partial<Record<PowerId, PowerInstanceState>>,
  powerBaseLevels: Partial<Record<PowerId, number>>,
  weaponMods: InRunWeaponModState
): { ascendedTitle?: string; acquiredWeapon?: WeaponId; acquiredPower?: PowerId } {
  const result: {
    ascendedTitle?: string;
    acquiredWeapon?: WeaponId;
    acquiredPower?: PowerId;
  } = {};

  if (id.startsWith('weapon_acquire:')) {
    const wid = id.replace('weapon_acquire:', '') as WeaponId;
    if (
      wid in WEAPON_CATALOG &&
      inRunWeapons.length < MAX_IN_RUN_WEAPONS &&
      !inRunWeapons.some((w) => w.id === wid)
    ) {
      inRunWeapons.push({
        id: wid,
        level: 1,
        ascended: false,
        cooldownTimer: 0.15,
      });
      if (!player.equippedWeapons.includes(wid)) {
        player.equippedWeapons.push(wid);
      }
      result.acquiredWeapon = wid;
    }
    return result;
  }

  if (id.startsWith('weapon_level:')) {
    const wid = id.replace('weapon_level:', '') as WeaponId;
    const target = inRunWeapons.find((w) => w.id === wid);
    if (target && target.level < MAX_ITEM_EVOLUTION_LEVEL) {
      target.level += 1;
    }
    return result;
  }

  if (id.startsWith('weapon_ascend:')) {
    const wid = id.replace('weapon_ascend:', '') as WeaponId;
    const target = inRunWeapons.find((w) => w.id === wid);
    if (target && target.level >= MAX_ITEM_EVOLUTION_LEVEL && !target.ascended) {
      target.ascended = true;
      const asc = getAscensionForWeapon(wid);
      result.ascendedTitle = asc?.ascendedName;
    }
    return result;
  }

  if (id.endsWith(':unlock')) {
    const pid = id.replace(':unlock', '') as PowerId;
    if (pid in POWER_CATALOG && !activePowers[pid]) {
      const baseLv = powerBaseLevels[pid] ?? 1;
      activePowers[pid] = createPowerInstance(pid, baseLv, 1, false);
      recalculateActivePowerStats(
        activePowers,
        powerBaseLevels,
        player.cooldownReduction,
        player.effectDurationMult,
        player.element
      );
      result.acquiredPower = pid;
    }
    return result;
  }

  if (id.startsWith('power_level:')) {
    const pid = id.replace('power_level:', '') as PowerId;
    const pw = activePowers[pid];
    if (pw && pw.level < MAX_ITEM_EVOLUTION_LEVEL) {
      pw.level += 1;
      recalculateActivePowerStats(
        activePowers,
        powerBaseLevels,
        player.cooldownReduction,
        player.effectDurationMult,
        player.element
      );
    }
    return result;
  }

  if (id.startsWith('power_ascend:')) {
    const pid = id.replace('power_ascend:', '') as PowerId;
    const pw = activePowers[pid];
    if (pw && pw.level >= MAX_ITEM_EVOLUTION_LEVEL && !pw.ascended) {
      pw.ascended = true;
      recalculateActivePowerStats(
        activePowers,
        powerBaseLevels,
        player.cooldownReduction,
        player.effectDurationMult,
        player.element
      );
      const asc = getAscensionForPower(pid);
      result.ascendedTitle = asc?.ascendedName;
    }
    return result;
  }

  if (id.startsWith('synergy:')) {
    const synId = id.replace('synergy:', '');
    const syn = SYNERGY_REGISTRY.find((s) => s.id === synId);
    if (syn && !weaponMods.activeSynergies.includes(synId)) {
      weaponMods.activeSynergies.push(synId);
      weaponMods.damageMult *= syn.bonusDamageMult;
      weaponMods.speedMult *= syn.bonusSpeedMult;
      weaponMods.bonusProjectiles += syn.bonusProjectiles;
      weaponMods.bonusRicochet += syn.bonusRicochet;
      if (syn.appliesBleed) weaponMods.enableBleed = true;
      if (syn.appliesSlow) weaponMods.enableSlow = true;
      if (syn.enableHoming) weaponMods.enableHoming = true;
    }
    return result;
  }

  appliedPassives[id] = (appliedPassives[id] ?? 0) + 1;
  switch (id) {
    case 'p_damage':
      player.globalDamageMult += 0.12;
      break;
    case 'p_attack_speed':
      player.attackSpeedMult += 0.1;
      break;
    case 'p_move_speed':
      player.speed = Math.round(player.speed * 1.08);
      break;
    case 'p_max_hp':
      player.maxHp += 25;
      player.hp = Math.min(player.maxHp, player.hp + 25);
      break;
    case 'p_regen':
      player.regen += 1.2;
      break;
    case 'p_crit_chance':
      player.critChance = Math.min(0.85, player.critChance + 0.06);
      break;
    case 'p_crit_damage':
      player.critDamage += 0.25;
      break;
    case 'p_magnet':
      player.magnetRadius = Math.round(player.magnetRadius * 1.24);
      break;
    case 'p_cooldown':
      player.cooldownReduction = Math.min(0.45, player.cooldownReduction + 0.07);
      player.skillMaxCooldown = Math.max(
        2.5,
        Number((player.skillMaxCooldown * 0.93).toFixed(2))
      );
      recalculateActivePowerStats(
        activePowers,
        powerBaseLevels,
        player.cooldownReduction,
        player.effectDurationMult,
        player.element
      );
      break;
    case 'p_duration':
      player.effectDurationMult += 0.14;
      recalculateActivePowerStats(
        activePowers,
        powerBaseLevels,
        player.cooldownReduction,
        player.effectDurationMult,
        player.element
      );
      break;
    case 'p_armor':
      player.armor += 2.5;
      break;
  }

  return result;
}
