import type { SelectableElementId } from './elements';

export type FixedSkillId =
  | 'vinculo_sangue'
  | 'garra_sangue'
  | 'decadencia'
  | 'velocidade_mortal'
  | 'teleporte_sombras'
  | 'controle_mental'
  | 'eco_dolor'
  | 'bencao_maldita';

export interface FixedSkillDef {
  id: FixedSkillId;
  name: string;
  shortName: string;
  element: SelectableElementId;
  maxUsesPerRun: number;
  duration: number;
  cooldown: number;
  accentColor: string;
  palette: string[];
  description: string;
}

export const ELEMENTAL_SKILL_CATALOG: Record<FixedSkillId, FixedSkillDef> = {
  vinculo_sangue: {
    id: 'vinculo_sangue',
    name: 'Vínculo de Sangue',
    shortName: 'Vínculo',
    element: 'sangue',
    maxUsesPerRun: 3,
    duration: 9.0,
    cooldown: 14.0,
    accentColor: '#ef4444',
    palette: ['#ef4444', '#dc2626', '#f43f5e'],
    description:
      'Liga-se a um inimigo próximo por 9s e divide metade de todo dano recebido com o alvo vinculado.',
  },
  garra_sangue: {
    id: 'garra_sangue',
    name: 'Garra de Sangue',
    shortName: 'Garra',
    element: 'sangue',
    maxUsesPerRun: 3,
    duration: 8.0,
    cooldown: 13.0,
    accentColor: '#dc2626',
    palette: ['#ef4444', '#dc2626', '#f43f5e'],
    description:
      'Desfere cortes carmesins contínuos ao redor por 8s, aplicando sangramento intenso nos inimigos próximos.',
  },
  decadencia: {
    id: 'decadencia',
    name: 'Decadência',
    shortName: 'Decadência',
    element: 'morte',
    maxUsesPerRun: 3,
    duration: 6.5,
    cooldown: 13.5,
    accentColor: '#94a3b8',
    palette: ['#090d14', '#334155', '#64748b', '#94a3b8'],
    description:
      'Dissipa uma névoa negra e densa por toda a visão por 6,5s, drenando, desacelerando e enfraquecendo inimigos.',
  },
  velocidade_mortal: {
    id: 'velocidade_mortal',
    name: 'Velocidade Mortal',
    shortName: 'Velocidade',
    element: 'morte',
    maxUsesPerRun: 2,
    duration: 7.0,
    cooldown: 15.0,
    accentColor: '#64748b',
    palette: ['#090d14', '#334155', '#64748b', '#94a3b8'],
    description:
      'Dobra a velocidade de movimento e a cadência de ataque de todas as armas por 7s sem acelerar o tempo do mundo.',
  },
  teleporte_sombras: {
    id: 'teleporte_sombras',
    name: 'Teleporte das Sombras',
    shortName: 'Teleporte',
    element: 'conhecimento',
    maxUsesPerRun: 4,
    duration: 0.45,
    cooldown: 5.5,
    accentColor: '#fbbf24',
    palette: ['#fbbf24', '#facc15', '#fde047', '#fef08a'],
    description:
      'Realiza um deslocamento instantâneo seguro na direção do movimento, traçando círculos dourados e concedendo breve invulnerabilidade.',
  },
  controle_mental: {
    id: 'controle_mental',
    name: 'Controle Mental',
    shortName: 'Controle',
    element: 'conhecimento',
    maxUsesPerRun: 2,
    duration: 7.5,
    cooldown: 16.0,
    accentColor: '#facc15',
    palette: ['#fbbf24', '#facc15', '#fde047', '#fef08a'],
    description:
      'Emite um pulso dourado ocultista que domina mentes comuns ao redor por 7,5s, fazendo-as lutar ao seu lado.',
  },
  eco_dolor: {
    id: 'eco_dolor',
    name: 'Eco Dolor',
    shortName: 'Eco Dolor',
    element: 'energia',
    maxUsesPerRun: 2,
    duration: 6.5,
    cooldown: 16.0,
    accentColor: '#ec4899',
    palette: ['#ec4899', '#a855f7', '#22c55e', '#22d3ee'],
    description:
      'Envolve seus golpes em energia caótica multicolorida por 6,5s, quadruplicando o dano direto de armas e poderes.',
  },
  bencao_maldita: {
    id: 'bencao_maldita',
    name: 'Benção Maldita',
    shortName: 'Benção',
    element: 'energia',
    maxUsesPerRun: 2,
    duration: 7.0,
    cooldown: 16.0,
    accentColor: '#22d3ee',
    palette: ['#ec4899', '#a855f7', '#22c55e', '#22d3ee'],
    description:
      'Desencadeia uma tempestade de raios caóticos (rosa, roxo, verde e ciano) que atingem inimigos ao redor por 7s.',
  },
};

export const ELEMENTAL_SKILLS_BY_ELEMENT: Record<
  SelectableElementId,
  [FixedSkillId, FixedSkillId]
> = {
  sangue: ['vinculo_sangue', 'garra_sangue'],
  morte: ['decadencia', 'velocidade_mortal'],
  conhecimento: ['teleporte_sombras', 'controle_mental'],
  energia: ['eco_dolor', 'bencao_maldita'],
};

export function createInitialFixedSkillsForElement(element: SelectableElementId) {
  const pair = ELEMENTAL_SKILLS_BY_ELEMENT[element] ?? ELEMENTAL_SKILLS_BY_ELEMENT.energia;
  return pair.map((id) => {
    const def = ELEMENTAL_SKILL_CATALOG[id];
    return {
      id: def.id,
      name: def.name,
      shortName: def.shortName,
      element: def.element,
      accentColor: def.accentColor,
      usesLeft: def.maxUsesPerRun,
      maxUses: def.maxUsesPerRun,
      activeTimer: 0,
      maxDuration: def.duration,
      cooldownTimer: 0,
      maxCooldown: def.cooldown,
    };
  }) as [
    {
      id: FixedSkillId;
      name: string;
      shortName: string;
      element: SelectableElementId;
      accentColor: string;
      usesLeft: number;
      maxUses: number;
      activeTimer: number;
      maxDuration: number;
      cooldownTimer: number;
      maxCooldown: number;
    },
    {
      id: FixedSkillId;
      name: string;
      shortName: string;
      element: SelectableElementId;
      accentColor: string;
      usesLeft: number;
      maxUses: number;
      activeTimer: number;
      maxDuration: number;
      cooldownTimer: number;
      maxCooldown: number;
    },
  ];
}
