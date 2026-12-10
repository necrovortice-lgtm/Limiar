import type { PermanentStatDef, PermanentStatId } from './progressionTypes';

export const PERMANENT_STATS_CATALOG: Record<PermanentStatId, PermanentStatDef> = {
  max_hp: {
    id: 'max_hp',
    name: 'Vitalidade Ancestral',
    description: 'Aumenta permanentemente a Vida máxima inicial.',
    unitLabel: '+12 Vida',
    perLevelBonus: 12,
    maxLevel: 8,
    baseCost: 15,
    costMult: 1.45,
    accentColor: '#10b981',
  },
  global_damage: {
    id: 'global_damage',
    name: 'Potência Sombria',
    description: 'Aumenta o dano de todas as armas e poderes.',
    unitLabel: '+6% Dano',
    perLevelBonus: 0.06,
    maxLevel: 8,
    baseCost: 20,
    costMult: 1.5,
    accentColor: '#f59e0b',
  },
  move_speed: {
    id: 'move_speed',
    name: 'Passos Espectrais',
    description: 'Aumenta a velocidade de movimentação na arena.',
    unitLabel: '+4% Velocidade',
    perLevelBonus: 0.04,
    maxLevel: 6,
    baseCost: 18,
    costMult: 1.5,
    accentColor: '#34d399',
  },
  armor: {
    id: 'armor',
    name: 'Placa Abissal',
    description: 'Reduz o dano sofrido a cada ataque inimigo.',
    unitLabel: '-1.5 Dano',
    perLevelBonus: 1.5,
    maxLevel: 6,
    baseCost: 22,
    costMult: 1.55,
    accentColor: '#94a3b8',
  },
  regen: {
    id: 'regen',
    name: 'Fôlego Imortal',
    description: 'Regenera Vida continuamente durante a partida.',
    unitLabel: '+0.4 Vida/s',
    perLevelBonus: 0.4,
    maxLevel: 6,
    baseCost: 24,
    costMult: 1.55,
    accentColor: '#fb7185',
  },
  crit_chance: {
    id: 'crit_chance',
    name: 'Olhar Letal',
    description: 'Aumenta a chance de golpes críticos (1.75x dano).',
    unitLabel: '+3.5% Crítico',
    perLevelBonus: 0.035,
    maxLevel: 6,
    baseCost: 22,
    costMult: 1.5,
    accentColor: '#fbbf24',
  },
  attack_speed: {
    id: 'attack_speed',
    name: 'Ritmo Arcano',
    description: 'Acelera os disparos das armas equipadas.',
    unitLabel: '+5% Cadência',
    perLevelBonus: 0.05,
    maxLevel: 6,
    baseCost: 25,
    costMult: 1.55,
    accentColor: '#38bdf8',
  },
  xp_magnet: {
    id: 'xp_magnet',
    name: 'Atração Etérea',
    description: 'Amplia o alcance de coleta das pedras de experiência.',
    unitLabel: '+12% Alcance',
    perLevelBonus: 0.12,
    maxLevel: 6,
    baseCost: 14,
    costMult: 1.4,
    accentColor: '#a78bfa',
  },
};

export const ALL_PERMANENT_STAT_IDS: PermanentStatId[] = Object.keys(
  PERMANENT_STATS_CATALOG
) as PermanentStatId[];

export function getPermanentStatCost(
  def: PermanentStatDef,
  currentLevel: number
): number {
  return Math.round(def.baseCost * Math.pow(def.costMult, currentLevel));
}

export interface PlayerMetaStats {
  maxHp: number;
  globalDamageMult: number;
  moveSpeed: number;
  armor: number;
  regen: number;
  critChance: number;
  critDamage: number;
  attackSpeedMult: number;
  magnetRadius: number;
}

export function computePlayerMetaStats(
  statUpgrades: Partial<Record<PermanentStatId, number>>
): PlayerMetaStats {
  const lv = (id: PermanentStatId) => statUpgrades[id] ?? 0;
  return {
    maxHp: 100 + lv('max_hp') * 12,
    globalDamageMult: 1 + lv('global_damage') * 0.06,
    moveSpeed: Math.round(170 * (1 + lv('move_speed') * 0.04)),
    armor: lv('armor') * 1.5,
    regen: lv('regen') * 0.4,
    critChance: lv('crit_chance') * 0.035,
    critDamage: 1.75,
    attackSpeedMult: 1 + lv('attack_speed') * 0.05,
    magnetRadius: Math.round(78 * (1 + lv('xp_magnet') * 0.12)),
  };
}
