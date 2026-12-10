import type { BossId, RegionId } from './progressionTypes';
import type { EnemyKind } from './types';

export interface RegionPalette {
  voidBg: string;
  tileA: string;
  tileB: string;
  tileC: string;
  mossColor: string;
  mossHighlight: string;
  crackColor: string;
  accentLine: string;
  barrierPrimary: string;
  barrierSecondary: string;
  glyphPrimary: string;
  glyphSecondary: string;
}

export interface RegionDef {
  id: RegionId;
  order: number;
  name: string;
  subtitle: string;
  description: string;
  worldSize: number;
  bossId: BossId;
  bossSpawnTime: number;
  nextRegionId: RegionId | null;
  fragmentMultiplier: number;
  difficultyMult: number;
  enemyWeights: Partial<Record<EnemyKind, number>>;
  palette: RegionPalette;
}

export const REGION_CATALOG: Record<RegionId, RegionDef> = {
  ruinas_esquecidas: {
    id: 'ruinas_esquecidas',
    order: 1,
    name: 'Ruínas Esquecidas',
    subtitle: 'Setor 01 · Santuário Exterior',
    description:
      'Arena de pedra antiga com colunas partidas, estátuas quebradas e inscrições gravadas no solo.',
    worldSize: 2880,
    bossId: 'harbinger_abyss',
    bossSpawnTime: 65,
    nextRegionId: 'floresta_corrompida',
    fragmentMultiplier: 1.0,
    difficultyMult: 1.0,
    enemyWeights: {
      crawler: 20,
      stalker: 18,
      drone: 13,
      spitter: 12,
      leaper: 11,
      parasite: 9,
      hunter: 9,
      wraith: 8,
      automaton: 7,
      bomber: 7,
      escriba_dourado: 10,
      centelha_caotica: 10,
      espectro_cinzento: 8,
      fera_sanguinaria: 7,
      arauto_do_medo: 4,
      brute: 6,
      summoner: 5,
      devourer: 4,
      abyssal: 4,
    },
    palette: {
      voidBg: '#070b10',
      tileA: '#18212c',
      tileB: '#161f29',
      tileC: '#1e2936',
      mossColor: '#1d442d',
      mossHighlight: '#2c6641',
      crackColor: '#0e141b',
      accentLine: '#0e7490',
      barrierPrimary: 'rgba(14, 165, 233, 0.45)',
      barrierSecondary: 'rgba(245, 158, 11, 0.25)',
      glyphPrimary: 'rgba(14, 165, 233, 0.14)',
      glyphSecondary: 'rgba(217, 119, 6, 0.12)',
    },
  },
  floresta_corrompida: {
    id: 'floresta_corrompida',
    order: 2,
    name: 'Floresta Corrompida',
    subtitle: 'Setor 02 · Bosques Tóxicos',
    description:
      'Árvores retorcidas, raízes expostas, fungos tóxicos e flora sobrenatural em solo de corrupção.',
    worldSize: 2880,
    bossId: 'corrupted_matriarch',
    bossSpawnTime: 70,
    nextRegionId: 'complexo_abandonado',
    fragmentMultiplier: 1.25,
    difficultyMult: 1.25,
    enemyWeights: {
      crawler: 14,
      stalker: 16,
      spitter: 18,
      parasite: 16,
      leaper: 13,
      devourer: 11,
      hunter: 10,
      wraith: 8,
      fera_sanguinaria: 15,
      espectro_cinzento: 12,
      centelha_caotica: 8,
      escriba_dourado: 6,
      summoner: 7,
      bomber: 7,
      brute: 6,
      abyssal: 5,
    },
    palette: {
      voidBg: '#060c09',
      tileA: '#14231b',
      tileB: '#111e17',
      tileC: '#1b2f24',
      mossColor: '#2d6a3e',
      mossHighlight: '#65a30d',
      crackColor: '#09140e',
      accentLine: '#65a30d',
      barrierPrimary: 'rgba(132, 204, 22, 0.45)',
      barrierSecondary: 'rgba(168, 85, 247, 0.25)',
      glyphPrimary: 'rgba(132, 204, 22, 0.14)',
      glyphSecondary: 'rgba(16, 185, 129, 0.12)',
    },
  },
  complexo_abandonado: {
    id: 'complexo_abandonado',
    order: 3,
    name: 'Complexo Abandonado',
    subtitle: 'Setor 03 · Forja Automatizada',
    description:
      'Laboratório desativado com máquinas pesadas, cabos energizados no piso e equipamentos corrompidos.',
    worldSize: 2880,
    bossId: 'omega_sentinel',
    bossSpawnTime: 75,
    nextRegionId: 'terras_do_abismo',
    fragmentMultiplier: 1.55,
    difficultyMult: 1.5,
    enemyWeights: {
      drone: 20,
      automaton: 16,
      bomber: 16,
      hunter: 14,
      centelha_caotica: 18,
      escriba_dourado: 12,
      espectro_cinzento: 8,
      stalker: 11,
      spitter: 9,
      leaper: 9,
      brute: 9,
      wraith: 8,
      summoner: 6,
      devourer: 6,
      abyssal: 6,
    },
    palette: {
      voidBg: '#090a0f',
      tileA: '#1d222b',
      tileB: '#191d25',
      tileC: '#282f3b',
      mossColor: '#3f3f46',
      mossHighlight: '#b45309',
      crackColor: '#0f1217',
      accentLine: '#f59e0b',
      barrierPrimary: 'rgba(245, 158, 11, 0.48)',
      barrierSecondary: 'rgba(56, 189, 248, 0.25)',
      glyphPrimary: 'rgba(245, 158, 11, 0.15)',
      glyphSecondary: 'rgba(56, 189, 248, 0.12)',
    },
  },
  terras_do_abismo: {
    id: 'terras_do_abismo',
    order: 4,
    name: 'Terras do Abismo',
    subtitle: 'Setor 04 · Fenda Primordial',
    description:
      'Solo obsidiano com formações distorcidas, fendas dimensionais ativas e poças de sombra profunda.',
    worldSize: 2880,
    bossId: 'void_sovereign',
    bossSpawnTime: 80,
    nextRegionId: 'terras_vulcanicas',
    fragmentMultiplier: 1.9,
    difficultyMult: 1.8,
    enemyWeights: {
      wraith: 15,
      summoner: 13,
      abyssal: 13,
      arauto_do_medo: 14,
      espectro_cinzento: 15,
      fera_sanguinaria: 14,
      devourer: 12,
      bomber: 12,
      hunter: 13,
      protector: 10,
      brute: 11,
      leaper: 11,
      parasite: 11,
      spitter: 9,
      stalker: 9,
    },
    palette: {
      voidBg: '#0b0610',
      tileA: '#201329',
      tileB: '#1a1022',
      tileC: '#2c1a38',
      mossColor: '#581c87',
      mossHighlight: '#be123c',
      crackColor: '#100816',
      accentLine: '#e11d48',
      barrierPrimary: 'rgba(244, 63, 94, 0.5)',
      barrierSecondary: 'rgba(168, 85, 247, 0.3)',
      glyphPrimary: 'rgba(244, 63, 94, 0.16)',
      glyphSecondary: 'rgba(168, 85, 247, 0.14)',
    },
  },
  terras_vulcanicas: {
    id: 'terras_vulcanicas',
    order: 5,
    name: 'Terras Vulcânicas',
    subtitle: 'Setor 05 · Fornalha Tectônica',
    description:
      'Solo rachado por fendas de magma, emissões térmicas constantes e sentinelas de obsidiana.',
    worldSize: 2880,
    bossId: 'pyre_colossus',
    bossSpawnTime: 82,
    nextRegionId: 'dimensao_fraturada',
    fragmentMultiplier: 2.25,
    difficultyMult: 2.1,
    enemyWeights: {
      brute: 16,
      bomber: 16,
      automaton: 14,
      fera_sanguinaria: 16,
      centelha_caotica: 14,
      arauto_do_medo: 10,
      spitter: 13,
      leaper: 13,
      protector: 11,
      devourer: 11,
      abyssal: 12,
      stalker: 9,
      hunter: 9,
    },
    palette: {
      voidBg: '#120605',
      tileA: '#241411',
      tileB: '#1e100d',
      tileC: '#331c16',
      mossColor: '#7c2d12',
      mossHighlight: '#f97316',
      crackColor: '#450a0a',
      accentLine: '#f97316',
      barrierPrimary: 'rgba(249, 115, 22, 0.52)',
      barrierSecondary: 'rgba(251, 191, 36, 0.3)',
      glyphPrimary: 'rgba(249, 115, 22, 0.18)',
      glyphSecondary: 'rgba(239, 68, 68, 0.14)',
    },
  },
  dimensao_fraturada: {
    id: 'dimensao_fraturada',
    order: 6,
    name: 'Dimensão Fraturada',
    subtitle: 'Setor 06 · Horizonte Estilhaçado',
    description:
      'Espaço instável onde anomalias deslocam inimigos e entidades dimensionais convergem.',
    worldSize: 2880,
    bossId: 'rift_architect',
    bossSpawnTime: 85,
    nextRegionId: null,
    fragmentMultiplier: 2.65,
    difficultyMult: 2.45,
    enemyWeights: {
      wraith: 16,
      summoner: 14,
      protector: 14,
      arauto_do_medo: 16,
      escriba_dourado: 15,
      centelha_caotica: 14,
      espectro_cinzento: 14,
      hunter: 13,
      drone: 12,
      abyssal: 15,
      devourer: 11,
      bomber: 11,
      leaper: 11,
      stalker: 9,
    },
    palette: {
      voidBg: '#060814',
      tileA: '#13182e',
      tileB: '#101428',
      tileC: '#1f2647',
      mossColor: '#312e81',
      mossHighlight: '#22d3ee',
      crackColor: '#080b18',
      accentLine: '#38bdf8',
      barrierPrimary: 'rgba(56, 189, 248, 0.55)',
      barrierSecondary: 'rgba(192, 132, 252, 0.35)',
      glyphPrimary: 'rgba(56, 189, 248, 0.18)',
      glyphSecondary: 'rgba(192, 132, 252, 0.16)',
    },
  },
};

export const ALL_REGION_IDS: RegionId[] = [
  'ruinas_esquecidas',
  'floresta_corrompida',
  'complexo_abandonado',
  'terras_do_abismo',
  'terras_vulcanicas',
  'dimensao_fraturada',
];
