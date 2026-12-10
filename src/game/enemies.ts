import type { ElementId } from './elements';
import type { RegionId } from './progressionTypes';
import type { EliteModifierId, EnemyKind } from './types';

export interface EnemyCatalogEntry {
  kind: EnemyKind;
  name: string;
  element: ElementId;
  behaviorLabel: string;
  lore: string;
  weaknessHint: string;
  regions: RegionId[];
  hp: number;
  speed: number;
  radius: number;
  damage: number;
  xpValue: number;
  unlockTime: number;
  kbResist: number;
  burstColor: string;
  actionCooldown: number;
}

export interface EliteModifierDef {
  id: EliteModifierId;
  name: string;
  color: string;
  description: string;
}

export const ELITE_MODIFIER_CATALOG: Record<EliteModifierId, EliteModifierDef> = {
  regenerating: {
    id: 'regenerating',
    name: 'Regenerador',
    color: '#10b981',
    description: 'Recupera vida continuamente em combate.',
  },
  shielded: {
    id: 'shielded',
    name: 'Blindado',
    color: '#38bdf8',
    description: 'Possui escudo energético que absorve os primeiros golpes.',
  },
  explosive: {
    id: 'explosive',
    name: 'Instável',
    color: '#f97316',
    description: 'Libera explosão telegrafada ao ser abatido.',
  },
  swift: {
    id: 'swift',
    name: 'Frenético',
    color: '#fbbf24',
    description: 'Velocidade de movimento e ataque ampliadas.',
  },
  summoner: {
    id: 'summoner',
    name: 'Arauto',
    color: '#c084fc',
    description: 'Convoca reforços menores periodicamente.',
  },
};

export const ALL_ELITE_MODIFIERS: EliteModifierId[] = Object.keys(
  ELITE_MODIFIER_CATALOG
) as EliteModifierId[];

export function rollEliteModifiers(count = 1): EliteModifierId[] {
  const pool = [...ALL_ELITE_MODIFIERS];
  const picked: EliteModifierId[] = [];
  while (picked.length < count && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}

export const ENEMY_CATALOG: Record<EnemyKind, EnemyCatalogEntry> = {
  // ==========================================================================
  // 5 NOVAS FAMÍLIAS ELEMENTAIS DO LIMIAR
  // ==========================================================================
  escriba_dourado: {
    kind: 'escriba_dourado',
    name: 'Escriba Dourado',
    element: 'conhecimento',
    behaviorLabel: 'Conjurador de sigilos à distância',
    lore: 'Sacerdote de pergaminho e ouro vivo que grava sentenças proibidas no ar para interceptar Sentinelas.',
    weaknessHint: 'Elemento Conhecimento: vulnerável a armas e poderes de Sangue.',
    regions: ['ruinas_esquecidas', 'complexo_abandonado', 'dimensao_fraturada'],
    hp: 44,
    speed: 78,
    radius: 14,
    damage: 13,
    xpValue: 6,
    unlockTime: 18,
    kbResist: 0.85,
    burstColor: '#fbbf24',
    actionCooldown: 2.3,
  },
  centelha_caotica: {
    kind: 'centelha_caotica',
    name: 'Centelha Caótica',
    element: 'energia',
    behaviorLabel: 'Movimento errático e descarga elétrica',
    lore: 'Manifestação pura de plasma e probabilidade que ziguezagueia pela arena disparando pulsos elétricos.',
    weaknessHint: 'Elemento Energia: vulnerável a armas e rituais de Conhecimento.',
    regions: ['ruinas_esquecidas', 'complexo_abandonado', 'terras_vulcanicas', 'dimensao_fraturada'],
    hp: 36,
    speed: 136,
    radius: 12,
    damage: 12,
    xpValue: 5,
    unlockTime: 16,
    kbResist: 0.95,
    burstColor: '#e879f9',
    actionCooldown: 1.9,
  },
  espectro_cinzento: {
    kind: 'espectro_cinzento',
    name: 'Espectro Cinzento',
    element: 'morte',
    behaviorLabel: 'Atravessa obstáculos e dispara orbes de lentidão',
    lore: 'Vulto cinzento da Espiral que ignora paredes de pedra e desacelera o ritmo vital de suas presas.',
    weaknessHint: 'Elemento Morte: vulnerável a armas e descargas de Energia.',
    regions: ['ruinas_esquecidas', 'floresta_corrompida', 'terras_do_abismo', 'dimensao_fraturada'],
    hp: 54,
    speed: 96,
    radius: 14,
    damage: 14,
    xpValue: 6,
    unlockTime: 22,
    kbResist: 0.75,
    burstColor: '#94a3b8',
    actionCooldown: 2.5,
  },
  fera_sanguinaria: {
    kind: 'fera_sanguinaria',
    name: 'Fera Sanguinária',
    element: 'sangue',
    behaviorLabel: 'Investida feroz e salto predatório',
    lore: 'Predador escarlate de tendões expostos movido por fúria visceral incessante.',
    weaknessHint: 'Elemento Sangue: vulnerável a poderes e armas de Morte.',
    regions: ['ruinas_esquecidas', 'floresta_corrompida', 'terras_do_abismo', 'terras_vulcanicas'],
    hp: 62,
    speed: 118,
    radius: 15,
    damage: 17,
    xpValue: 7,
    unlockTime: 24,
    kbResist: 0.65,
    burstColor: '#ef4444',
    actionCooldown: 2.0,
  },
  arauto_do_medo: {
    kind: 'arauto_do_medo',
    name: 'Arauto do Medo',
    element: 'medo',
    behaviorLabel: 'Orbes do véu e invocação menor',
    lore: 'Entidade impossível envolta por névoa branca que distorce o entorno e projeta esferas do véu.',
    weaknessHint: 'Elemento Medo: neutro contra todos os elementos; use Vulnerabilidade e alto dano.',
    regions: ['terras_do_abismo', 'terras_vulcanicas', 'dimensao_fraturada'],
    hp: 108,
    speed: 72,
    radius: 17,
    damage: 18,
    xpValue: 12,
    unlockTime: 36,
    kbResist: 0.45,
    burstColor: '#f8fafc',
    actionCooldown: 3.1,
  },

  // ==========================================================================
  // 15 INIMIGOS CLÁSSICOS (Com afinidade elemental atribuída)
  // ==========================================================================
  crawler: {
    kind: 'crawler',
    name: 'Rastejador',
    element: 'morte',
    behaviorLabel: 'Perseguição direta',
    lore: 'Criatura rastejante moldada pelos primeiros vazamentos de energia do Limiar.',
    weaknessHint: 'Baixa resistência a recuo e ataques em área (Morte).',
    regions: ['ruinas_esquecidas', 'floresta_corrompida'],
    hp: 26,
    speed: 88,
    radius: 12,
    damage: 10,
    xpValue: 2,
    unlockTime: 0,
    kbResist: 1,
    burstColor: '#94a3b8',
    actionCooldown: 2.0,
  },
  stalker: {
    kind: 'stalker',
    name: 'Perseguidor',
    element: 'sangue',
    behaviorLabel: 'Corrida veloz',
    lore: 'Predador ágil atraído por vibrações arcanas das Sentinelas.',
    weaknessHint: 'Vulnerável a lentidão, Morte e disparos teleguiados.',
    regions: ['ruinas_esquecidas', 'floresta_corrompida', 'complexo_abandonado', 'terras_do_abismo'],
    hp: 28,
    speed: 124,
    radius: 12,
    damage: 11,
    xpValue: 2,
    unlockTime: 0,
    kbResist: 1,
    burstColor: '#dc2626',
    actionCooldown: 2.0,
  },
  drone: {
    kind: 'drone',
    name: 'Drone Corrompido',
    element: 'energia',
    behaviorLabel: 'Voo direto',
    lore: 'Unidade autônoma de patrulha cujos circuitos foram corrompidos pelo Véu.',
    weaknessHint: 'Sensível a Conhecimento e perfuração linear.',
    regions: ['ruinas_esquecidas', 'complexo_abandonado', 'dimensao_fraturada'],
    hp: 34,
    speed: 110,
    radius: 12,
    damage: 12,
    xpValue: 3,
    unlockTime: 14,
    kbResist: 1,
    burstColor: '#d946ef',
    actionCooldown: 2.0,
  },
  spitter: {
    kind: 'spitter',
    name: 'Cuspidor',
    element: 'sangue',
    behaviorLabel: 'Disparo à distância',
    lore: 'Organismo visceral que mantém distância enquanto lança glóbulos corrosivos de sangue.',
    weaknessHint: 'Reflexo Abissal devolve seus projéteis; alcance longo facilita o abate.',
    regions: ['ruinas_esquecidas', 'floresta_corrompida', 'terras_vulcanicas', 'terras_do_abismo'],
    hp: 38,
    speed: 82,
    radius: 13,
    damage: 11,
    xpValue: 4,
    unlockTime: 16,
    kbResist: 0.9,
    burstColor: '#ef4444',
    actionCooldown: 2.1,
  },
  leaper: {
    kind: 'leaper',
    name: 'Saltador',
    element: 'sangue',
    behaviorLabel: 'Salto de emboscada',
    lore: 'Mutante muscular que acumula energia nas patas para saltos súbitos.',
    weaknessHint: 'Desvie durante o sinal de salto e contra-ataque na recuperação.',
    regions: ['ruinas_esquecidas', 'floresta_corrompida', 'terras_vulcanicas', 'terras_do_abismo'],
    hp: 46,
    speed: 84,
    radius: 14,
    damage: 15,
    xpValue: 4,
    unlockTime: 20,
    kbResist: 0.85,
    burstColor: '#fbbf24',
    actionCooldown: 2.2,
  },
  parasite: {
    kind: 'parasite',
    name: 'Parasita',
    element: 'sangue',
    behaviorLabel: 'Dano contínuo próximo',
    lore: 'Enxame simbiótico que tenta se prender à armadura da Sentinela.',
    weaknessHint: 'Cristais Orbitais, Aura da Morte e Passagem Espectral os dispersam rapidamente.',
    regions: ['ruinas_esquecidas', 'floresta_corrompida', 'terras_do_abismo'],
    hp: 32,
    speed: 132,
    radius: 11,
    damage: 7,
    xpValue: 4,
    unlockTime: 24,
    kbResist: 1.0,
    burstColor: '#ef4444',
    actionCooldown: 0.9,
  },
  hunter: {
    kind: 'hunter',
    name: 'Caçador',
    element: 'conhecimento',
    behaviorLabel: 'Flanqueia e cerca',
    lore: 'Batedor tático que circula sua presa buscando ângulos expostos.',
    weaknessHint: 'Lâmina Espectral e ataques de Sangue anulam seu flanqueamento.',
    regions: ['ruinas_esquecidas', 'floresta_corrompida', 'complexo_abandonado', 'dimensao_fraturada'],
    hp: 48,
    speed: 118,
    radius: 13,
    damage: 14,
    xpValue: 5,
    unlockTime: 28,
    kbResist: 0.9,
    burstColor: '#fbbf24',
    actionCooldown: 2.8,
  },
  bomber: {
    kind: 'bomber',
    name: 'Explosivo',
    element: 'energia',
    behaviorLabel: 'Detona ao morrer ou alcançar',
    lore: 'Núcleo instável vivo carregado de plasma caótico prestes a romper.',
    weaknessHint: 'Abata à distância; a detonação final também fere criaturas próximas.',
    regions: ['ruinas_esquecidas', 'complexo_abandonado', 'terras_vulcanicas', 'terras_do_abismo'],
    hp: 40,
    speed: 102,
    radius: 14,
    damage: 24,
    xpValue: 5,
    unlockTime: 34,
    kbResist: 0.8,
    burstColor: '#e879f9',
    actionCooldown: 1.5,
  },
  wraith: {
    kind: 'wraith',
    name: 'Espectro',
    element: 'morte',
    behaviorLabel: 'Atravessa obstáculos',
    lore: 'Eco residual de antigos guardiões preso entre as camadas do espaço.',
    weaknessHint: 'Ignora pilares da arena; Energia e Dilatação o contêm.',
    regions: ['ruinas_esquecidas', 'terras_do_abismo', 'dimensao_fraturada'],
    hp: 52,
    speed: 104,
    radius: 13,
    damage: 14,
    xpValue: 5,
    unlockTime: 38,
    kbResist: 0.9,
    burstColor: '#64748b',
    actionCooldown: 2.0,
  },
  automaton: {
    kind: 'automaton',
    name: 'Autômato',
    element: 'energia',
    behaviorLabel: 'Blindado resistente',
    lore: 'Construção blindada das forjas antigas com placas de aço rúnico.',
    weaknessHint: 'Alta resistência a empurrão; perfuração e Conhecimento são eficazes.',
    regions: ['ruinas_esquecidas', 'complexo_abandonado', 'terras_vulcanicas'],
    hp: 82,
    speed: 66,
    radius: 16,
    damage: 18,
    xpValue: 6,
    unlockTime: 42,
    kbResist: 0.45,
    burstColor: '#f59e0b',
    actionCooldown: 2.0,
  },
  protector: {
    kind: 'protector',
    name: 'Guardião Bastilha',
    element: 'conhecimento',
    behaviorLabel: 'Protege aliados próximos (-35% dano)',
    lore: 'Construto obelisco vivo que projeta escudos de éter sobre criaturas vizinhas.',
    weaknessHint: 'Elimine o Guardião primeiro com armas de Sangue para desfazer a aura protetora.',
    regions: ['complexo_abandonado', 'terras_vulcanicas', 'terras_do_abismo', 'dimensao_fraturada'],
    hp: 94,
    speed: 68,
    radius: 16,
    damage: 13,
    xpValue: 9,
    unlockTime: 40,
    kbResist: 0.4,
    burstColor: '#fbbf24',
    actionCooldown: 2.5,
  },
  brute: {
    kind: 'brute',
    name: 'Brutamontes',
    element: 'sangue',
    behaviorLabel: 'Colosso de alto impacto',
    lore: 'Colosso muscular de carne viva e ossos expostos movido pela fúria de Sangue.',
    weaknessHint: 'Movimento lento; vulnerável a Morte, dano contínuo e ataques críticos.',
    regions: ['ruinas_esquecidas', 'floresta_corrompida', 'terras_vulcanicas', 'terras_do_abismo'],
    hp: 140,
    speed: 56,
    radius: 19,
    damage: 25,
    xpValue: 9,
    unlockTime: 48,
    kbResist: 0.22,
    burstColor: '#ef4444',
    actionCooldown: 2.5,
  },
  devourer: {
    kind: 'devourer',
    name: 'Devorador',
    element: 'sangue',
    behaviorLabel: 'Consome aliados para crescer',
    lore: 'Massa faminta de carne viva que absorve criaturas menores para multiplicar sua força.',
    weaknessHint: 'Priorize o abate com Morte antes que devore lacaios ao redor.',
    regions: ['floresta_corrompida', 'terras_vulcanicas', 'terras_do_abismo'],
    hp: 96,
    speed: 74,
    radius: 16,
    damage: 19,
    xpValue: 11,
    unlockTime: 52,
    kbResist: 0.4,
    burstColor: '#dc2626',
    actionCooldown: 4.5,
  },
  summoner: {
    kind: 'summoner',
    name: 'Invocador',
    element: 'medo',
    behaviorLabel: 'Invoca criaturas menores',
    lore: 'Sacerdote fraturado que abre pequenos portais de reforço em combate.',
    weaknessHint: 'Ataques em cadeia e perfuração atingem o Invocador através dos lacaios.',
    regions: ['ruinas_esquecidas', 'terras_do_abismo', 'dimensao_fraturada'],
    hp: 88,
    speed: 64,
    radius: 15,
    damage: 14,
    xpValue: 10,
    unlockTime: 58,
    kbResist: 0.7,
    burstColor: '#f8fafc',
    actionCooldown: 4.0,
  },
  abyssal: {
    kind: 'abyssal',
    name: 'Colosso Abissal',
    element: 'medo',
    behaviorLabel: 'Vanguarda pesada do abismo',
    lore: 'Forma condensada de escuridão pura que lidera as investidas finais.',
    weaknessHint: 'Combine Marca da Ruína, Ruptura Vital e Ascensões Supremas.',
    regions: ['terras_do_abismo', 'terras_vulcanicas', 'dimensao_fraturada'],
    hp: 185,
    speed: 78,
    radius: 20,
    damage: 24,
    xpValue: 16,
    unlockTime: 70,
    kbResist: 0.3,
    burstColor: '#f8fafc',
    actionCooldown: 3.0,
  },
};

export function pickWeightedEnemy(
  elapsedTime: number,
  regionWeights: Partial<Record<EnemyKind, number>>
): EnemyKind {
  const candidates: Array<{ kind: EnemyKind; weight: number }> = [];
  let totalWeight = 0;

  for (const key of Object.keys(ENEMY_CATALOG) as EnemyKind[]) {
    const entry = ENEMY_CATALOG[key];
    if (elapsedTime < entry.unlockTime) continue;
    const w = regionWeights[key] ?? 4;
    if (w <= 0) continue;
    candidates.push({ kind: key, weight: w });
    totalWeight += w;
  }

  if (candidates.length === 0 || totalWeight <= 0) {
    return 'crawler';
  }

  let roll = Math.random() * totalWeight;
  for (const c of candidates) {
    roll -= c.weight;
    if (roll <= 0) return c.kind;
  }
  return candidates[0].kind;
}
