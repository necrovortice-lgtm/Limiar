export type WorldEventKind =
  | 'meteor_shower'
  | 'special_horde'
  | 'rare_creature'
  | 'guarded_chest'
  | 'cursed_zone'
  | 'elite_surge'
  | 'survival_trial';

export interface WorldEventDef {
  id: WorldEventKind;
  name: string;
  bannerText: string;
  objectiveText: string;
  duration: number;
  accentColor: string;
  rewardFragments: number;
  rewardXp: number;
}

export const WORLD_EVENT_CATALOG: Record<WorldEventKind, WorldEventDef> = {
  meteor_shower: {
    id: 'meteor_shower',
    name: 'Chuva de Meteoros Arcanos',
    bannerText: 'EVENTO MUNDIAL: Chuva de Meteoros! Esquive das zonas carmesim!',
    objectiveText: 'Sobreviva à chuva de meteoros',
    duration: 16,
    accentColor: '#f97316',
    rewardFragments: 14,
    rewardXp: 45,
  },
  special_horde: {
    id: 'special_horde',
    name: 'Horda Especial Convergente',
    bannerText: 'EVENTO MUNDIAL: Horda Convergente cerco total!',
    objectiveText: 'Sobreviva e rompa o cerco da horda',
    duration: 15,
    accentColor: '#ef4444',
    rewardFragments: 16,
    rewardXp: 55,
  },
  rare_creature: {
    id: 'rare_creature',
    name: 'Portador Dourado em Fuga',
    bannerText: 'EVENTO MUNDIAL: Portador Dourado avistado! Abata-o antes que fuja!',
    objectiveText: 'Abata o Portador Dourado marcado',
    duration: 20,
    accentColor: '#facc15',
    rewardFragments: 24,
    rewardXp: 85,
  },
  guarded_chest: {
    id: 'guarded_chest',
    name: 'Arca Antiga Guardada',
    bannerText: 'EVENTO MUNDIAL: Uma Arca Antiga manifestou-se perto de você!',
    objectiveText: 'Aproxime-se e destrua a Arca Antiga',
    duration: 24,
    accentColor: '#fbbf24',
    rewardFragments: 22,
    rewardXp: 70,
  },
  cursed_zone: {
    id: 'cursed_zone',
    name: 'Zona Amaldiçoada de Ressonância',
    bannerText: 'EVENTO MUNDIAL: Zona Amaldiçoada ativa — 2x XP ao abater lá dentro!',
    objectiveText: 'Lute dentro do círculo violeta (2x XP)',
    duration: 18,
    accentColor: '#a855f7',
    rewardFragments: 15,
    rewardXp: 50,
  },
  elite_surge: {
    id: 'elite_surge',
    name: 'Surto de Anomalia Elite',
    bannerText: 'EVENTO MUNDIAL: Anomalia Elite detectada nas proximidades!',
    objectiveText: 'Derrote o Elite da Anomalia',
    duration: 24,
    accentColor: '#22d3ee',
    rewardFragments: 20,
    rewardXp: 75,
  },
  survival_trial: {
    id: 'survival_trial',
    name: 'Desafio de Sobrevivência Rápida',
    bannerText: 'EVENTO MUNDIAL: Provação do Limiar — resista 14s sem recuar!',
    objectiveText: 'Resista até o fim da contagem',
    duration: 14,
    accentColor: '#2dd4bf',
    rewardFragments: 18,
    rewardXp: 60,
  },
};

export const ALL_WORLD_EVENT_KINDS: WorldEventKind[] = [
  'meteor_shower',
  'special_horde',
  'rare_creature',
  'guarded_chest',
  'cursed_zone',
  'elite_surge',
  'survival_trial',
];

export function pickRandomWorldEvent(lastKind: WorldEventKind | null): WorldEventDef {
  const pool = ALL_WORLD_EVENT_KINDS.filter((k) => k !== lastKind);
  const chosen = pool[Math.floor(Math.random() * pool.length)] ?? 'meteor_shower';
  return WORLD_EVENT_CATALOG[chosen];
}
