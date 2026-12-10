export type MinigameId =
  | 'short_survival'
  | 'training_dummies'
  | 'precision_orbs'
  | 'obstacle_dash';

export interface MinigameDef {
  id: MinigameId;
  name: string;
  description: string;
  objectiveLabel: string;
  duration: number;
  targetScore: number;
  firstClearReward: number;
  repeatReward: number;
  accentColor: string;
}

export const MINIGAME_CATALOG: MinigameDef[] = [
  {
    id: 'short_survival',
    name: 'Sobrevivência Relâmpago',
    description: 'Resista a ondas rápidas de criaturas dentro do Santuário sem cair.',
    objectiveLabel: 'Sobreviva até zerar o cronômetro',
    duration: 25,
    targetScore: 25,
    firstClearReward: 18,
    repeatReward: 6,
    accentColor: '#ef4444',
  },
  {
    id: 'training_dummies',
    name: 'Campo de Treino',
    description: 'Destrua alvos arcanos com suas armas equipadas antes que o tempo acabe.',
    objectiveLabel: 'Alvos destruídos',
    duration: 24,
    targetScore: 10,
    firstClearReward: 16,
    repeatReward: 5,
    accentColor: '#f97316',
  },
  {
    id: 'precision_orbs',
    name: 'Desafio de Precisão',
    description: 'Colete orbes de ressonância instáveis que surgem pelo pátio.',
    objectiveLabel: 'Orbes coletados',
    duration: 22,
    targetScore: 12,
    firstClearReward: 16,
    repeatReward: 5,
    accentColor: '#22d3ee',
  },
  {
    id: 'obstacle_dash',
    name: 'Corrida de Obstáculos',
    description: 'Desvie dos pulsos arcanos e atravesse portais de velocidade em sequência.',
    objectiveLabel: 'Portais atravessados',
    duration: 24,
    targetScore: 8,
    firstClearReward: 18,
    repeatReward: 6,
    accentColor: '#a855f7',
  },
];

export function getMinigameDef(id: MinigameId): MinigameDef {
  return MINIGAME_CATALOG.find((m) => m.id === id) ?? MINIGAME_CATALOG[0];
}
