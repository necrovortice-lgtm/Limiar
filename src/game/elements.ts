export type ElementId =
  | 'conhecimento'
  | 'energia'
  | 'morte'
  | 'sangue'
  | 'medo';

export type SelectableElementId = 'sangue' | 'morte' | 'conhecimento' | 'energia';

export const SELECTABLE_ELEMENT_IDS: SelectableElementId[] = [
  'sangue',
  'morte',
  'conhecimento',
  'energia',
];

export function isSelectableElement(value: unknown): value is SelectableElementId {
  return (
    value === 'sangue' ||
    value === 'morte' ||
    value === 'conhecimento' ||
    value === 'energia'
  );
}

export type CircleTier = 1 | 2 | 3 | 4;

export function getPowerCircleAtLevel(level: number, ascended = false): CircleTier {
  if (ascended || level >= 6) return 4;
  if (level >= 4) return 3;
  if (level >= 2) return 2;
  return 1;
}

export const getCircleTierForLevel = getPowerCircleAtLevel;

export type CombatStatusId =
  | 'bleed'
  | 'burn'
  | 'shock'
  | 'slow'
  | 'vulnerable'
  | 'confused'
  | 'regen'
  | 'shield';

export interface ElementDef {
  id: ElementId;
  name: string;
  shortName: string;
  color: string;
  glowColor: string;
  strongAgainst: ElementId | null;
  weakAgainst: ElementId | null;
  tagline: string;
  description: string;
  effectHint: string;
}

export const ALL_ELEMENT_IDS: ElementId[] = [
  'conhecimento',
  'energia',
  'morte',
  'sangue',
  'medo',
];

/**
 * Ciclo Elemental do Limiar:
 * Sangue > Conhecimento > Energia > Morte > Sangue
 * Medo é neutro contra todos os demais elementos.
 */
export const ELEMENT_CATALOG: Record<ElementId, ElementDef> = {
  conhecimento: {
    id: 'conhecimento',
    name: 'Conhecimento',
    shortName: 'Conhec.',
    color: '#fbbf24',
    glowColor: 'rgba(251, 191, 36, 0.32)',
    strongAgainst: 'energia',
    weakAgainst: 'sangue',
    tagline: 'Saber, Ilusão e Selos Dourados',
    description:
      'Elemento da razão proibida, sigilos dourados e ilusões capazes de reescrever percepções e lâminas.',
    effectHint:
      'Forte contra Energia · Fraco contra Sangue · Aplica Confusão e amplifica armas amaldiçoadas.',
  },
  energia: {
    id: 'energia',
    name: 'Energia',
    shortName: 'Energia',
    color: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.34)',
    strongAgainst: 'morte',
    weakAgainst: 'conhecimento',
    tagline: 'Caos, Descargas e Probabilidade',
    description:
      'Fluxo imprevisível de arcos voltaicos, sorte manipulada e explosões cinéticas instantâneas.',
    effectHint:
      'Forte contra Morte · Fraco contra Conhecimento · Aplica Choque Elétrico e críticos em cadeia.',
  },
  morte: {
    id: 'morte',
    name: 'Morte',
    shortName: 'Morte',
    color: '#94a3b8',
    glowColor: 'rgba(148, 163, 184, 0.3)',
    strongAgainst: 'sangue',
    weakAgainst: 'energia',
    tagline: 'Entropia, Cinza e Desaceleração',
    description:
      'Espiral inexorável que drena ímpeto, desacelera projéteis e corrói a vitalidade inimiga.',
    effectHint:
      'Forte contra Sangue · Fraco contra Energia · Aplica Lentidão intensa e ruptura temporal.',
  },
  sangue: {
    id: 'sangue',
    name: 'Sangue',
    shortName: 'Sangue',
    color: '#ef4444',
    glowColor: 'rgba(239, 68, 68, 0.34)',
    strongAgainst: 'conhecimento',
    weakAgainst: 'morte',
    tagline: 'Carne, Vitalidade, Fúria e Proteção',
    description:
      'Força visceral que fecha feridas, ergue carapaças carmesim e incendeia o solo com sacrifício.',
    effectHint:
      'Forte contra Conhecimento · Fraco contra Morte · Aplica Sangramento, Queimadura, Regeneração e Proteção.',
  },
  medo: {
    id: 'medo',
    name: 'Medo',
    shortName: 'Medo',
    color: '#f8fafc',
    glowColor: 'rgba(248, 250, 252, 0.38)',
    strongAgainst: null,
    weakAgainst: null,
    tagline: 'O Véu Primordial e a Ressonância',
    description:
      'Substância impossível que sustenta o próprio Limiar. Neutro perante os demais, mas amplia todo poder paranormal.',
    effectHint:
      'Neutro contra todos os elementos · Poderes de Medo são progressivos (+10 de dano e maior eficácia a cada ativação na partida).',
  },
};

export type ElementalRelation = 'advantage' | 'disadvantage' | 'neutral';

export function computeElementalMultiplier(
  attacker?: ElementId | null,
  defender?: ElementId | null
): { mult: number; relation: ElementalRelation } {
  if (!attacker || !defender || attacker === 'medo' || defender === 'medo') {
    return { mult: 1.0, relation: 'neutral' };
  }
  const atkDef = ELEMENT_CATALOG[attacker];
  if (atkDef.strongAgainst === defender) {
    return { mult: 1.32, relation: 'advantage' };
  }
  if (atkDef.weakAgainst === defender) {
    return { mult: 0.82, relation: 'disadvantage' };
  }
  return { mult: 1.0, relation: 'neutral' };
}

export function getAffinityScale(level: number, ascended = false): number {
  return getPowerAffinityScale(level, ascended);
}

/**
 * Armas e Poderes aproveitam a afinidade elemental conforme evoluem de Círculo (1º ao 4º Círculo):
 * - 1º Círculo (Nv 1): 8%
 * - 2º Círculo (Nv 2–3): 14% / 17%
 * - 3º Círculo (Nv 4–5): 24% / 28%
 * - 4º Círculo (Nv 6 / Ascensão Suprema): 36% / 44%
 */
export function getPowerAffinityScale(level: number, ascended = false): number {
  if (ascended) return 0.44;
  const lv = Math.max(1, Math.min(6, Math.floor(level)));
  const circle = getPowerCircleAtLevel(lv, false);
  if (circle === 4) return 0.36;
  if (circle === 3) return lv >= 5 ? 0.28 : 0.24;
  if (circle === 2) return lv >= 3 ? 0.17 : 0.14;
  return 0.08;
}

export interface WeaponAffinityBonus {
  hasAffinity: boolean;
  scale: number;
  damageMult: number;
  cooldownMult: number;
  rangeMult: number;
  critBonus: number;
  summaryText: string;
}

const PRECISION_CRIT_WEAPON_IDS = new Set([
  'pulse_emitter',
  'runic_revolver',
  'rupture_bow',
  'auto_turret',
  'arco_composto',
  'besta',
  'revolver_tatico',
  'fuzil_precisao',
  'homing_lancet',
  'wandering_grimoire',
]);

export function computeWeaponAffinityBonus(
  weaponId: string,
  weaponElement: ElementId,
  playerElement: SelectableElementId,
  level: number,
  ascended = false
): WeaponAffinityBonus {
  if (weaponElement !== playerElement) {
    return {
      hasAffinity: false,
      scale: 0,
      damageMult: 1,
      cooldownMult: 1,
      rangeMult: 1,
      critBonus: 0,
      summaryText: '',
    };
  }

  const scale = getAffinityScale(level, ascended);
  const pct = Math.round(scale * 100);
  const isPrecision = PRECISION_CRIT_WEAPON_IDS.has(weaponId);

  if (isPrecision) {
    const critBonus = Number((scale * 0.36).toFixed(3));
    const cooldownMult = Number((1 - scale * 0.34).toFixed(3));
    const critPct = Math.round(critBonus * 100);
    const cdPct = Math.round((1 - cooldownMult) * 100);
    return {
      hasAffinity: true,
      scale,
      damageMult: Number((1 + scale).toFixed(3)),
      cooldownMult,
      rangeMult: 1,
      critBonus,
      summaryText: `Afinidade: +${pct}% Dano · +${critPct}% Crítico · -${cdPct}% Recarga`,
    };
  }

  const rangeMult = Number((1 + scale * 0.45).toFixed(3));
  const cooldownMult = Number((1 - scale * 0.3).toFixed(3));
  const rangePct = Math.round((rangeMult - 1) * 100);
  const cdPct = Math.round((1 - cooldownMult) * 100);
  return {
    hasAffinity: true,
    scale,
    damageMult: Number((1 + scale).toFixed(3)),
    cooldownMult,
    rangeMult,
    critBonus: 0,
    summaryText: `Afinidade: +${pct}% Dano · +${rangePct}% Alcance · -${cdPct}% Recarga`,
  };
}

export interface PowerAffinityBonus {
  hasAffinity: boolean;
  scale: number;
  damageMult: number;
  cooldownMult: number;
  rangeMult: number;
  durationMult: number;
  healMult: number;
  shieldMult: number;
  damageReductionBonus: number;
  critBonus: number;
  dodgeBonus: number;
  buffPowerMult: number;
  controlIntensityMult: number;
  summaryText: string;
}

export function computePowerAffinityBonus(
  powerId: string,
  powerElement: ElementId,
  playerElement: SelectableElementId,
  level: number,
  ascended = false
): PowerAffinityBonus {
  if (powerElement !== playerElement) {
    return {
      hasAffinity: false,
      scale: 0,
      damageMult: 1,
      cooldownMult: 1,
      rangeMult: 1,
      durationMult: 1,
      healMult: 1,
      shieldMult: 1,
      damageReductionBonus: 0,
      critBonus: 0,
      dodgeBonus: 0,
      buffPowerMult: 1,
      controlIntensityMult: 1,
      summaryText: '',
    };
  }

  const scale = getPowerAffinityScale(level, ascended);
  const pct = Math.round(scale * 100);
  const halfPct = Math.round(scale * 50);

  if (powerId === 'cicatrizacao') {
    return {
      hasAffinity: true,
      scale,
      damageMult: Number((1 + scale).toFixed(3)),
      cooldownMult: Number((1 - scale * 0.32).toFixed(3)),
      rangeMult: 1,
      durationMult: Number((1 + scale * 0.5).toFixed(3)),
      healMult: Number((1 + scale).toFixed(3)),
      shieldMult: 1,
      damageReductionBonus: 0,
      critBonus: 0,
      dodgeBonus: 0,
      buffPowerMult: 1,
      controlIntensityMult: 1,
      summaryText: `Afinidade: +${pct}% Cura/Regen · +${halfPct}% Duração`,
    };
  }

  if (powerId === 'life_drain') {
    return {
      hasAffinity: true,
      scale,
      damageMult: Number((1 + scale).toFixed(3)),
      cooldownMult: Number((1 - scale * 0.3).toFixed(3)),
      rangeMult: Number((1 + scale * 0.4).toFixed(3)),
      durationMult: 1,
      healMult: Number((1 + scale).toFixed(3)),
      shieldMult: 1,
      damageReductionBonus: 0,
      critBonus: 0,
      dodgeBonus: 0,
      buffPowerMult: 1,
      controlIntensityMult: 1,
      summaryText: `Afinidade: +${pct}% Dano e Dreno · +${Math.round(scale * 40)}% Alcance`,
    };
  }

  if (powerId === 'armadura_de_sangue') {
    const drBonus = Number((scale * 0.24).toFixed(3));
    return {
      hasAffinity: true,
      scale,
      damageMult: Number((1 + scale).toFixed(3)),
      cooldownMult: Number((1 - scale * 0.3).toFixed(3)),
      rangeMult: 1,
      durationMult: Number((1 + scale * 0.45).toFixed(3)),
      healMult: 1,
      shieldMult: Number((1 + scale).toFixed(3)),
      damageReductionBonus: drBonus,
      critBonus: 0,
      dodgeBonus: 0,
      buffPowerMult: 1,
      controlIntensityMult: 1,
      summaryText: `Afinidade: +${pct}% Escudo/Espinhos · +${Math.round(drBonus * 100)}% Redução`,
    };
  }

  if (powerId === 'abyssal_reflection') {
    return {
      hasAffinity: true,
      scale,
      damageMult: Number((1 + scale).toFixed(3)),
      cooldownMult: Number((1 - scale * 0.3).toFixed(3)),
      rangeMult: Number((1 + scale * 0.4).toFixed(3)),
      durationMult: Number((1 + scale * 0.5).toFixed(3)),
      healMult: 1,
      shieldMult: 1,
      damageReductionBonus: 0,
      critBonus: 0,
      dodgeBonus: 0,
      buffPowerMult: 1,
      controlIntensityMult: 1,
      summaryText: `Afinidade: +${pct}% Dano Refletido · +${halfPct}% Duração`,
    };
  }

  if (powerId === 'amaldicoar_arma') {
    return {
      hasAffinity: true,
      scale,
      damageMult: Number((1 + scale).toFixed(3)),
      cooldownMult: Number((1 - scale * 0.28).toFixed(3)),
      rangeMult: 1,
      durationMult: Number((1 + scale * 0.5).toFixed(3)),
      healMult: 1,
      shieldMult: 1,
      damageReductionBonus: 0,
      critBonus: 0,
      dodgeBonus: 0,
      buffPowerMult: Number((1 + scale).toFixed(3)),
      controlIntensityMult: 1,
      summaryText: `Afinidade: +${pct}% Bônus de Lâmina · +${halfPct}% Duração`,
    };
  }

  if (powerId === 'coincidencia_forcada') {
    const critB = Number((scale * 0.36).toFixed(3));
    const dodgeB = Number((scale * 0.24).toFixed(3));
    return {
      hasAffinity: true,
      scale,
      damageMult: Number((1 + scale).toFixed(3)),
      cooldownMult: Number((1 - scale * 0.3).toFixed(3)),
      rangeMult: 1,
      durationMult: Number((1 + scale * 0.45).toFixed(3)),
      healMult: 1,
      shieldMult: 1,
      damageReductionBonus: 0,
      critBonus: critB,
      dodgeBonus: dodgeB,
      buffPowerMult: 1,
      controlIntensityMult: 1,
      summaryText: `Afinidade: +${Math.round(critB * 100)}% Crítico · +${Math.round(dodgeB * 100)}% Esquiva · +${pct}% Dano`,
    };
  }

  if (
    powerId === 'desacelerar_impacto' ||
    powerId === 'time_dilation' ||
    powerId === 'gravity_field' ||
    powerId === 'dark_chains'
  ) {
    const rangePct = Math.round(scale * 42);
    return {
      hasAffinity: true,
      scale,
      damageMult: Number((1 + scale).toFixed(3)),
      cooldownMult: Number((1 - scale * 0.32).toFixed(3)),
      rangeMult: Number((1 + scale * 0.42).toFixed(3)),
      durationMult: Number((1 + scale * 0.5).toFixed(3)),
      healMult: 1,
      shieldMult: 1,
      damageReductionBonus: 0,
      critBonus: 0,
      dodgeBonus: 0,
      buffPowerMult: 1,
      controlIntensityMult: Number((1 + scale).toFixed(3)),
      summaryText: `Afinidade: +${pct}% Controle/Dano · +${rangePct}% Alcance · +${halfPct}% Duração`,
    };
  }

  const rangePct = Math.round(scale * 40);
  const cdPct = Math.round(scale * 34);
  return {
    hasAffinity: true,
    scale,
    damageMult: Number((1 + scale).toFixed(3)),
    cooldownMult: Number((1 - scale * 0.34).toFixed(3)),
    rangeMult: Number((1 + scale * 0.4).toFixed(3)),
    durationMult: Number((1 + scale * 0.35).toFixed(3)),
    healMult: 1,
    shieldMult: 1,
    damageReductionBonus: 0,
    critBonus: 0,
    dodgeBonus: 0,
    buffPowerMult: 1,
    controlIntensityMult: 1,
    summaryText: `Afinidade: +${pct}% Dano · +${rangePct}% Alcance · -${cdPct}% Recarga`,
  };
}

export const CIRCLE_LABELS: Record<CircleTier, string> = {
  1: '1º Círculo',
  2: '2º Círculo',
  3: '3º Círculo',
  4: '4º Círculo',
};

export const CIRCLE_COLORS: Record<CircleTier, string> = {
  1: '#94a3b8',
  2: '#38bdf8',
  3: '#c084fc',
  4: '#fbbf24',
};

export interface CombatStatusDef {
  id: CombatStatusId;
  name: string;
  target: 'Inimigo' | 'Sentinela';
  color: string;
  description: string;
}

export const COMBAT_STATUS_CATALOG: CombatStatusDef[] = [
  {
    id: 'bleed',
    name: 'Sangramento',
    target: 'Inimigo',
    color: '#ef4444',
    description: 'Causa dano físico contínuo a cada pulso enquanto a ferida permanece aberta.',
  },
  {
    id: 'burn',
    name: 'Queimadura',
    target: 'Inimigo',
    color: '#f97316',
    description: 'Chamas acumulativas que consomem alvos em intervalos rápidos.',
  },
  {
    id: 'shock',
    name: 'Choque Elétrico',
    target: 'Inimigo',
    color: '#38bdf8',
    description: 'Descarga instável que causa dano contínuo e salta em pequenos arcos para inimigos vizinhos.',
  },
  {
    id: 'slow',
    name: 'Lentidão',
    target: 'Inimigo',
    color: '#60a5fa',
    description: 'Reduz a velocidade de deslocamento dos inimigos e desacelera projéteis em campos de entropia.',
  },
  {
    id: 'vulnerable',
    name: 'Vulnerabilidade',
    target: 'Inimigo',
    color: '#f8fafc',
    description: 'Amplia todo o dano recebido pelo inimigo afetado (+25% base).',
  },
  {
    id: 'confused',
    name: 'Confusão',
    target: 'Inimigo',
    color: '#fbbf24',
    description: 'Desorienta a criatura, fazendo-a desviar de rota ou atacar ilusões próximas.',
  },
  {
    id: 'regen',
    name: 'Regeneração',
    target: 'Sentinela',
    color: '#4ade80',
    description: 'Recupera Vida continuamente durante o combate.',
  },
  {
    id: 'shield',
    name: 'Proteção',
    target: 'Sentinela',
    color: '#f43f5e',
    description: 'Escudo carmesim que absorve golpes, reduz dano recebido e fere atacantes próximos.',
  },
];
