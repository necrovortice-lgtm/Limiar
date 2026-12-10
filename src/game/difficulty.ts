import type { DifficultyId } from './progressionTypes';

export interface DifficultyDef {
  id: DifficultyId;
  name: string;
  subtitle: string;
  description: string;
  accentColor: string;
  bossHpMult: number;
  bossDamageMult: number;
  bossSpeedMult: number;
  bossAttackFreqMult: number;
  bossResistanceBonus: number;
  enemyHpMult: number;
  enemyDamageMult: number;
  rewardMult: number;
  unlockBossCount: number;
}

export const DIFFICULTY_CATALOG: Record<DifficultyId, DifficultyDef> = {
  normal: {
    id: 'normal',
    name: 'Normal',
    subtitle: 'Ritmo Padrão',
    description: 'Experiência equilibrada para dominar padrões e desbloquear novas regiões.',
    accentColor: '#38bdf8',
    bossHpMult: 1.0,
    bossDamageMult: 1.0,
    bossSpeedMult: 1.0,
    bossAttackFreqMult: 1.0,
    bossResistanceBonus: 0,
    enemyHpMult: 1.0,
    enemyDamageMult: 1.0,
    rewardMult: 1.0,
    unlockBossCount: 0,
  },
  hard: {
    id: 'hard',
    name: 'Difícil',
    subtitle: 'Pressão Elevada',
    description: 'Chefes mais resistentes, ataques mais frequentes e recompensas ampliadas.',
    accentColor: '#f59e0b',
    bossHpMult: 1.45,
    bossDamageMult: 1.25,
    bossSpeedMult: 1.1,
    bossAttackFreqMult: 1.18,
    bossResistanceBonus: 0.08,
    enemyHpMult: 1.25,
    enemyDamageMult: 1.18,
    rewardMult: 1.35,
    unlockBossCount: 1,
  },
  nightmare: {
    id: 'nightmare',
    name: 'Pesadelo',
    subtitle: 'Fúria Abissal',
    description: 'Agressividade extrema, armadura reforçada e alto retorno em Fragmentos.',
    accentColor: '#f43f5e',
    bossHpMult: 2.05,
    bossDamageMult: 1.5,
    bossSpeedMult: 1.18,
    bossAttackFreqMult: 1.34,
    bossResistanceBonus: 0.14,
    enemyHpMult: 1.55,
    enemyDamageMult: 1.38,
    rewardMult: 1.75,
    unlockBossCount: 2,
  },
  abyss: {
    id: 'abyss',
    name: 'Abismo',
    subtitle: 'Provação Suprema',
    description: 'Combate implacável para builds evoluídas em busca da glória máxima.',
    accentColor: '#c084fc',
    bossHpMult: 2.8,
    bossDamageMult: 1.78,
    bossSpeedMult: 1.26,
    bossAttackFreqMult: 1.5,
    bossResistanceBonus: 0.2,
    enemyHpMult: 1.9,
    enemyDamageMult: 1.6,
    rewardMult: 2.3,
    unlockBossCount: 4,
  },
};

export const ALL_DIFFICULTY_IDS: DifficultyId[] = [
  'normal',
  'hard',
  'nightmare',
  'abyss',
];

export function getUnlockedDifficultiesForBossCount(defeatedCount: number): DifficultyId[] {
  return ALL_DIFFICULTY_IDS.filter(
    (id) => defeatedCount >= DIFFICULTY_CATALOG[id].unlockBossCount
  );
}
