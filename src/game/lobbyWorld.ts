import type { MerchantBlessingId } from './progressionTypes';
import type { SanctuaryNpcId } from './lore';
import { WORLD_SIZE } from './world';

export type LobbyStationId =
  | 'portal'
  | 'blacksmith'
  | 'scholar'
  | 'chronicler'
  | 'merchant'
  | 'minigames'
  | 'secret_terminal';

export interface LobbyStationDef {
  id: LobbyStationId;
  x: number;
  y: number;
  interactRadius: number;
  title: string;
  subtitle: string;
  actionLabel: string;
  accentColor: string;
  npcId?: SanctuaryNpcId;
}

const CX = WORLD_SIZE / 2;
const CY = WORLD_SIZE / 2;

export const SANCTUARY_BOUNDS = {
  minX: CX - 420,
  maxX: CX + 420,
  minY: CY - 320,
  maxY: CY + 320,
};

export const LOBBY_STATIONS: LobbyStationDef[] = [
  {
    id: 'portal',
    x: CX,
    y: CY - 135,
    interactRadius: 72,
    title: 'Portal de Expedição',
    subtitle: 'Escolha região, dificuldade e inicie a partida',
    actionLabel: 'Abrir Portal',
    accentColor: '#38bdf8',
  },
  {
    id: 'blacksmith',
    x: CX - 210,
    y: CY - 45,
    interactRadius: 68,
    title: 'Kaelen, o Ferreiro',
    subtitle: 'Forjar, evoluir e equipar armas permanentes',
    actionLabel: 'Falar com Kaelen',
    accentColor: '#f97316',
    npcId: 'kaelen',
  },
  {
    id: 'scholar',
    x: CX - 185,
    y: CY + 135,
    interactRadius: 68,
    title: 'Lyra, a Erudita',
    subtitle: 'Poderes arcanos e atributos permanentes',
    actionLabel: 'Falar com Lyra',
    accentColor: '#a855f7',
    npcId: 'lyra',
  },
  {
    id: 'chronicler',
    x: CX + 195,
    y: CY + 135,
    interactRadius: 68,
    title: 'Orin, o Cronista',
    subtitle: 'Códice, bestiário, lore e desafios',
    actionLabel: 'Consultar Códice',
    accentColor: '#fbbf24',
    npcId: 'orin',
  },
  {
    id: 'merchant',
    x: CX + 215,
    y: CY - 45,
    interactRadius: 68,
    title: 'Vesper, o Mercador',
    subtitle: 'Bênçãos de expedição e arquivos raros',
    actionLabel: 'Negociar com Vesper',
    accentColor: '#2dd4bf',
    npcId: 'vesper',
  },
  {
    id: 'minigames',
    x: CX,
    y: CY + 195,
    interactRadius: 72,
    title: 'Obelisco dos Desafios',
    subtitle: '4 minigames rápidos de treino e precisão',
    actionLabel: 'Abrir Minigames',
    accentColor: '#22d3ee',
  },
  {
    id: 'secret_terminal',
    x: CX + 345,
    y: CY + 235,
    interactRadius: 56,
    title: 'Terminal Antigo Oculto',
    subtitle: 'Dispositivo primordial semi-enterrado',
    actionLabel: 'Decifrar Terminal',
    accentColor: '#67e8f9',
  },
];

export function findNearestLobbyStation(px: number, py: number): LobbyStationDef | null {
  let best: LobbyStationDef | null = null;
  let bestDist = Infinity;
  for (const station of LOBBY_STATIONS) {
    const dist = Math.hypot(px - station.x, py - station.y);
    if (dist <= station.interactRadius && dist < bestDist) {
      bestDist = dist;
      best = station;
    }
  }
  return best;
}

export interface MerchantOfferDef {
  id: MerchantBlessingId;
  name: string;
  description: string;
  cost: number;
  accentColor: string;
}

export const MERCHANT_BLESSING_OFFERS: MerchantOfferDef[] = [
  {
    id: 'xp_surge',
    name: 'Bênção do Sábio (+30% XP)',
    description: 'Receba +30% de experiência durante a próxima expedição.',
    cost: 18,
    accentColor: '#38bdf8',
  },
  {
    id: 'extra_reroll',
    name: 'Dado do Destino (+2 Rerrolagens)',
    description: 'Comece a próxima expedição com +2 rerrolagens extras por escolha.',
    cost: 22,
    accentColor: '#f59e0b',
  },
  {
    id: 'iron_ward',
    name: 'Égide do Mercador (+30 HP e +4 Armadura)',
    description: 'Reforça sua resistência física apenas na próxima expedição.',
    cost: 20,
    accentColor: '#2dd4bf',
  },
];
