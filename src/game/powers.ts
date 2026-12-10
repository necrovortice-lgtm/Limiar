import { getPowerCircleAtLevel, type CircleTier, type ElementId } from './elements';
import type { PowerCategory, PowerId, PowerInstanceState } from './types';

export interface PowerDef {
  id: PowerId;
  name: string;
  category: PowerCategory;
  element: ElementId;
  circleTier: CircleTier;
  isParanormal?: boolean;
  shortDesc: string;
  levelSteps: [string, string, string, string, string, string];
  accentColor: string;
  baseStats: {
    maxCooldown: number;
    damage: number;
    range: number;
    count: number;
    duration: number;
  };
}

export const PARANORMAL_POWER_IDS: PowerId[] = [
  'amaldicoar_arma',
  'tecer_ilusao',
  'coincidencia_forcada',
  'eletrocussao',
  'desacelerar_impacto',
  'cicatrizacao',
  'armadura_de_sangue',
  'purgatorio',
  'cineraria',
];

export const POWER_CATALOG: Record<PowerId, PowerDef> = {
  // ==========================================================================
  // 9 NOVOS PODERES PARANORMAIS (5 Elementos · 4 Círculos)
  // ==========================================================================
  amaldicoar_arma: {
    id: 'amaldicoar_arma',
    name: 'Amaldiçoar Arma',
    category: 'Ritual',
    element: 'conhecimento',
    circleTier: 1,
    isParanormal: true,
    shortDesc:
      'Imbui as armas equipadas com sigilos dourados, aumentando o dano das armas e aplicando Confusão ou Vulnerabilidade.',
    levelSteps: [
      '1/6: Concede +24% dano de armas por 5s e emite pulso dourado de sigilo.',
      '2/6: Bônus de dano sobe para +34% e duração ampliada.',
      '3/6: Golpes sob maldição aplicam Confusão breve nos inimigos.',
      '4/6: Reduz recarga do ritual e acelera cadência em 12%.',
      '5/6: Bônus sobe para +52% e estilhaça sigilos ao redor da Sentinela.',
      '6/6: Infusão contínua com +65% dano e Vulnerabilidade nos atingidos.',
    ],
    accentColor: '#fbbf24',
    baseStats: {
      maxCooldown: 7.2,
      damage: 24,
      range: 135,
      count: 1,
      duration: 5.0,
    },
  },
  tecer_ilusao: {
    id: 'tecer_ilusao',
    name: 'Tecer Ilusão',
    category: 'Paranormal',
    element: 'conhecimento',
    circleTier: 2,
    isParanormal: true,
    shortDesc:
      'Cria uma duplicata ilusória da Sentinela que confunde inimigos, atrai monstros e explode em luz dourada.',
    levelSteps: [
      '1/6: Conjura 1 ilusão tática que atrai inimigos próximos e explode.',
      '2/6: Dano da explosão ilusória +28% e maior raio de atração.',
      '3/6: Invoca até 2 ilusões simultâneas em posições estratégicas.',
      '4/6: Ilusões emitem pulsos de Confusão durante sua duração.',
      '5/6: Ao detonar, aplica Vulnerabilidade em todos os inimigos atingidos.',
      '6/6: 3 ilusões douradas com detonações intensas e recarga menor.',
    ],
    accentColor: '#facc15',
    baseStats: {
      maxCooldown: 7.8,
      damage: 34,
      range: 175,
      count: 1,
      duration: 4.5,
    },
  },
  coincidencia_forcada: {
    id: 'coincidencia_forcada',
    name: 'Coincidência Forçada',
    category: 'Paranormal',
    element: 'energia',
    circleTier: 2,
    isParanormal: true,
    shortDesc:
      'Dobra a probabilidade ao redor da Sentinela, ampliando chance crítica, esquiva e disparando faíscas de sorte.',
    levelSteps: [
      '1/6: Concede +18% crítico, +12% esquiva e dispara 2 faíscas certeiras.',
      '2/6: Dano e quantidade de faíscas aumentados.',
      '3/6: Bônus crítico sobe para +28% e recarga menor.',
      '4/6: Faíscas aplicam Choque Elétrico ao acertar.',
      '5/6: Ataques críticos durante o efeito liberam estilhaços extras.',
      '6/6: Manipulação máxima de sorte com 5 faíscas perfurantes.',
    ],
    accentColor: '#38bdf8',
    baseStats: {
      maxCooldown: 6.8,
      damage: 22,
      range: 330,
      count: 2,
      duration: 4.6,
    },
  },
  eletrocussao: {
    id: 'eletrocussao',
    name: 'Eletrocussão',
    category: 'Paranormal',
    element: 'energia',
    circleTier: 1,
    isParanormal: true,
    shortDesc:
      'Dispara feixe e corrente de alta voltagem que aplicam Choque Elétrico persistente saltando entre monstros.',
    levelSteps: [
      '1/6: Descarga que aplica Choque Elétrico em até 3 inimigos.',
      '2/6: +1 alvo eletrocutado e +25% dano elétrico.',
      '3/6: Duração e dano contínuo do Choque ampliados.',
      '4/6: Alvos em choque recebem +15% de dano crítico.',
      '5/6: 6 alvos eletrocutados com arcos secundários contínuos.',
      '6/6: Sobrecarga elétrica de 8 saltos com recarga reduzida.',
    ],
    accentColor: '#22d3ee',
    baseStats: {
      maxCooldown: 3.6,
      damage: 24,
      range: 280,
      count: 3,
      duration: 3.2,
    },
  },
  desacelerar_impacto: {
    id: 'desacelerar_impacto',
    name: 'Desacelerar Impacto',
    category: 'Controle',
    element: 'morte',
    circleTier: 2,
    isParanormal: true,
    shortDesc:
      'Emana um campo de entropia cinzenta que desacelera projéteis inimigos, reduz ataques adversários e corrói monstros.',
    levelSteps: [
      '1/6: Campo de entropia desacelera inimigos e projéteis em 50%.',
      '2/6: Raio do campo +24% e duração ampliada.',
      '3/6: Inimigos no campo sofrem dano de Morte e Lentidão severa.',
      '4/6: Desaceleração de projéteis sobe para 72%.',
      '5/6: Pulso inicial aniquila projéteis fracos próximos da Sentinela.',
      '6/6: Campo massivo quase contínuo de proteção temporal.',
    ],
    accentColor: '#94a3b8',
    baseStats: {
      maxCooldown: 6.4,
      damage: 14,
      range: 165,
      count: 1,
      duration: 4.2,
    },
  },
  cicatrizacao: {
    id: 'cicatrizacao',
    name: 'Cicatrização',
    category: 'Suporte',
    element: 'sangue',
    circleTier: 1,
    isParanormal: true,
    shortDesc:
      'Ritual de Sangue que fecha feridas imediatamente, restaura Vida e ativa Regeneração contínua temporária.',
    levelSteps: [
      '1/6: Cura 16 de Vida imediata e concede Regeneração por 4s.',
      '2/6: Cura imediata e taxa de regeneração +30%.',
      '3/6: Emite pulso carmesim que repele ameaças encostadas.',
      '4/6: Recarga reduzida em 18% e duração ampliada.',
      '5/6: Excesso de cura converte-se parcialmente em escudo de sangue.',
      '6/6: Restauração intensa com regeneração prolongada.',
    ],
    accentColor: '#f43f5e',
    baseStats: {
      maxCooldown: 9.2,
      damage: 18,
      range: 120,
      count: 1,
      duration: 4.0,
    },
  },
  armadura_de_sangue: {
    id: 'armadura_de_sangue',
    name: 'Armadura de Sangue',
    category: 'Defensivo',
    element: 'sangue',
    circleTier: 2,
    isParanormal: true,
    shortDesc:
      'Reveste a Sentinela com placas vivas de sangue cristalizado que concedem Proteção, redução de dano e espinhos.',
    levelSteps: [
      '1/6: Concede 28 de Proteção (escudo), -18% dano recebido e espinhos ao contato.',
      '2/6: Escudo máximo sobe para 40 e dano de espinhos +30%.',
      '3/6: Redução de dano ampliada para 28% enquanto o escudo durar.',
      '4/6: Ao quebrar ou expirar, libera explosão de sangue em área.',
      '5/6: Espinhos aplicam Sangramento automático em atacantes.',
      '6/6: Carapaça carmesim de 72 de escudo com recarga ágil.',
    ],
    accentColor: '#f43f5e',
    baseStats: {
      maxCooldown: 8.6,
      damage: 28,
      range: 130,
      count: 1,
      duration: 6.0,
    },
  },
  purgatorio: {
    id: 'purgatorio',
    name: 'Purgatório',
    category: 'Ritual',
    element: 'sangue',
    circleTier: 3,
    isParanormal: true,
    shortDesc:
      'Incendeia uma grande área de chão infernal com Sangue ardente, aplicando Queimadura, Sangramento e dano contínuo.',
    levelSteps: [
      '1/6: Cria 1 zona infernal de Sangue que aplica Queimadura e Sangramento.',
      '2/6: Raio da zona +24% e dano contínuo +28%.',
      '3/6: Manifesta 2 zonas de Purgatório simultâneas.',
      '4/6: Inimigos no Purgatório ficam mais lentos.',
      '5/6: Ao expirar, cada zona detona em onda carmesim.',
      '6/6: 3 zonas massivas de fogo ritual e hemorragia.',
    ],
    accentColor: '#ef4444',
    baseStats: {
      maxCooldown: 5.8,
      damage: 20,
      range: 140,
      count: 1,
      duration: 4.4,
    },
  },
  cineraria: {
    id: 'cineraria',
    name: 'Cinerária',
    category: 'Ritual',
    element: 'medo',
    circleTier: 4,
    isParanormal: true,
    shortDesc:
      'Libera uma névoa paranormal de Medo que deixa inimigos Vulneráveis (+25% dano) e amplifica todos os seus poderes.',
    levelSteps: [
      '1/6: Névoa de Medo aplica Vulnerabilidade e aumenta dano de poderes em +22%.',
      '2/6: Raio da névoa +24% e amplificação sobe para +30%.',
      '3/6: Inimigos na névoa sofrem dano psíquico contínuo de Medo.',
      '4/6: Duração ampliada e recarga reduzida em 18%.',
      '5/6: Poderes ativados sob Cinerária ganham +20% alcance.',
      '6/6: Véu supremo de Medo com +50% potência em todos os poderes.',
    ],
    accentColor: '#f8fafc',
    baseStats: {
      maxCooldown: 7.4,
      damage: 16,
      range: 195,
      count: 1,
      duration: 5.2,
    },
  },

  // ==========================================================================
  // 10 PODERES DA EXPANSÃO ANTERIOR (Preservados)
  // ==========================================================================
  dimensional_rift: {
    id: 'dimensional_rift',
    name: 'Rasgo Dimensional',
    category: 'Dimensional',
    element: 'medo',
    circleTier: 3,
    shortDesc:
      'Abre rasgos cortantes no espaço da arena que causam dano contínuo aos inimigos que atravessam.',
    levelSteps: [
      '1/6: Abre 1 rasgo dimensional cortante próximo a inimigos.',
      '2/6: Comprimento e dano do rasgo +25%.',
      '3/6: Abre 2 rasgos simultâneos com lentidão espacial.',
      '4/6: Duração ampliada em 35% e recarga menor.',
      '5/6: Rasgos disparam pulsos de borda que aplicam sangramento.',
      '6/6: 3 rasgos dimensionais amplos de alta letalidade.',
    ],
    accentColor: '#f8fafc',
    baseStats: {
      maxCooldown: 4.2,
      damage: 16,
      range: 86,
      count: 1,
      duration: 3.4,
    },
  },
  temporal_echo: {
    id: 'temporal_echo',
    name: 'Eco Temporal',
    category: 'Temporal',
    element: 'morte',
    circleTier: 3,
    shortDesc:
      'Repete parcialmente o último ataque de arma ou poder executado pela Sentinela.',
    levelSteps: [
      '1/6: Ecoa o último ataque com 65% de potência em direção ao alvo.',
      '2/6: Potência do eco sobe para 80% e recarga é reduzida.',
      '3/6: Dispara 2 projéteis/golpes de eco em ângulo aberto.',
      '4/6: Potência do eco sobe para 100% e aplica lentidão temporal.',
      '5/6: Ecoa os últimos 2 ataques registrados em sequência rápida.',
      '6/6: Eco amplificado com 125% de dano e alta cadência.',
    ],
    accentColor: '#94a3b8',
    baseStats: {
      maxCooldown: 3.8,
      damage: 22,
      range: 340,
      count: 1,
      duration: 1.0,
    },
  },
  gravity_field: {
    id: 'gravity_field',
    name: 'Campo Gravitacional',
    category: 'Controle',
    element: 'morte',
    circleTier: 3,
    shortDesc:
      'Puxa e comprime inimigos próximos para um centro gravitacional enquanto causa dano contínuo.',
    levelSteps: [
      '1/6: Cria 1 singularidade que puxa inimigos em área.',
      '2/6: Força de atração e raio do campo +22%.',
      '3/6: Aplica lentidão intensa aos inimigos comprimidos.',
      '4/6: Dano contínuo +30% e duração ampliada.',
      '5/6: Cria 2 campos gravitacionais simultâneos na arena.',
      '6/6: Colapso final causa explosão de dano ao dissipar.',
    ],
    accentColor: '#94a3b8',
    baseStats: {
      maxCooldown: 6.2,
      damage: 12,
      range: 140,
      count: 1,
      duration: 3.2,
    },
  },
  proliferation: {
    id: 'proliferation',
    name: 'Proliferação',
    category: 'Ofensivo',
    element: 'sangue',
    circleTier: 2,
    shortDesc:
      'Tentáculos de energia sombria irrompem do chão sob os inimigos próximos, golpeando em área.',
    levelSteps: [
      '1/6: 3 tentáculos emergem do chão atingindo inimigos próximos.',
      '2/6: +1 tentáculo e dano de impacto +25%.',
      '3/6: Tentáculos aplicam sangramento e recuam alvos.',
      '4/6: Raio de ataque de cada tentáculo +28%.',
      '5/6: 6 tentáculos irrompem em cadeia sob hordas.',
      '6/6: 8 tentáculos massivos com recarga reduzida.',
    ],
    accentColor: '#ef4444',
    baseStats: {
      maxCooldown: 3.4,
      damage: 26,
      range: 240,
      count: 3,
      duration: 0.7,
    },
  },
  abyssal_reflection: {
    id: 'abyssal_reflection',
    name: 'Reflexo Abissal',
    category: 'Defensivo',
    element: 'conhecimento',
    circleTier: 3,
    shortDesc:
      'Ergue uma barreira ativa que reflete projéteis inimigos de volta como ataques aliados.',
    levelSteps: [
      '1/6: Barreira dura 2.6s refletindo projéteis inimigos com 140% de dano.',
      '2/6: Raio da barreira +20% e dano refletido +40%.',
      '3/6: Projéteis refletidos adquirem rastreamento leve.',
      '4/6: Duração sobe para 3.8s e reduz recarga.',
      '5/6: Ao refletir, dispara um pulso defensivo contra atacantes próximos.',
      '6/6: Barreira quase contínua com reflexão de 220% de dano.',
    ],
    accentColor: '#fbbf24',
    baseStats: {
      maxCooldown: 6.8,
      damage: 30,
      range: 88,
      count: 1,
      duration: 2.6,
    },
  },
  overload: {
    id: 'overload',
    name: 'Sobrecarga',
    category: 'Ofensivo',
    element: 'energia',
    circleTier: 2,
    shortDesc:
      'Emite descargas elétricas de alta tensão que saltam entre múltiplos inimigos.',
    levelSteps: [
      '1/6: Descarga elétrica salta entre 3 inimigos.',
      '2/6: +1 salto e dano elétrico +25%.',
      '3/6: Aplica choque de lentidão nos alvos atingidos.',
      '4/6: Alcance entre saltos +30% e recarga menor.',
      '5/6: Emite 2 arcos iniciais que se dividem em 6 saltos.',
      '6/6: Tempestade elétrica com 9 saltos e crítico ampliado.',
    ],
    accentColor: '#22d3ee',
    baseStats: {
      maxCooldown: 3.1,
      damage: 24,
      range: 250,
      count: 3,
      duration: 0.4,
    },
  },
  vital_rupture: {
    id: 'vital_rupture',
    name: 'Ruptura Vital',
    category: 'Ofensivo',
    element: 'sangue',
    circleTier: 3,
    shortDesc:
      'Marca inimigos próximos; após sofrerem dano acumulado suficiente, detonam violentamente em área.',
    levelSteps: [
      '1/6: Marca até 3 inimigos para detonar ao acumular dano.',
      '2/6: Dano da detonação +30% e raio ampliado.',
      '3/6: Reduz o limiar necessário para ativar a ruptura.',
      '4/6: Marca até 5 inimigos e aplica sangramento.',
      '5/6: Detonações espalham marcas para 1 inimigo vizinho.',
      '6/6: Marca 7 alvos com explosões massivas de sangue arcano.',
    ],
    accentColor: '#fb7185',
    baseStats: {
      maxCooldown: 4.0,
      damage: 44,
      range: 270,
      count: 3,
      duration: 6.5,
    },
  },
  echo_swarm: {
    id: 'echo_swarm',
    name: 'Enxame de Ecos',
    category: 'Invocação',
    element: 'conhecimento',
    circleTier: 2,
    shortDesc:
      'Invoca pequenas entidades autônomas de eco que perseguem e atacam inimigos na arena.',
    levelSteps: [
      '1/6: Invoca 3 ecos perseguidores autônomos.',
      '2/6: +1 eco invocado e velocidade de caça +20%.',
      '3/6: Ecos perfuram 2 alvos antes de dissipar.',
      '4/6: Dano dos ecos +32% e recarga menor.',
      '5/6: Invoca 6 ecos que aplicam lentidão etérea.',
      '6/6: Enxame de 8 ecos perfurantes em formação rápida.',
    ],
    accentColor: '#fde047',
    baseStats: {
      maxCooldown: 4.5,
      damage: 19,
      range: 380,
      count: 3,
      duration: 4.2,
    },
  },
  time_dilation: {
    id: 'time_dilation',
    name: 'Dilatação',
    category: 'Temporal',
    element: 'morte',
    circleTier: 3,
    shortDesc:
      'Cria uma zona temporal que desacelera inimigos e reduz a velocidade de projéteis inimigos dentro dela.',
    levelSteps: [
      '1/6: Cria zona de dilatação que reduz velocidade inimiga e projéteis.',
      '2/6: Raio da zona +24% e duração ampliada.',
      '3/6: Inimigos dentro da zona sofrem dano temporal contínuo.',
      '4/6: Desaceleração de projéteis ampliada para 65%.',
      '5/6: Acelera a cadência da Sentinela enquanto dentro da zona.',
      '6/6: Domo amplo de estase parcial com recarga reduzida.',
    ],
    accentColor: '#64748b',
    baseStats: {
      maxCooldown: 6.5,
      damage: 10,
      range: 145,
      count: 1,
      duration: 4.0,
    },
  },
  spectral_passage: {
    id: 'spectral_passage',
    name: 'Passagem Espectral',
    category: 'Mobilidade',
    element: 'morte',
    circleTier: 2,
    shortDesc:
      'Avança em investida espectral atravessando inimigos e deixando um rastro sombrio que causa dano.',
    levelSteps: [
      '1/6: Dispara passo espectral veloz deixando rastro nocivo.',
      '2/6: Dano do rastro +28% e recarga menor.',
      '3/6: Atravessar inimigos causa corte direto e sangramento.',
      '4/6: Rastro dura 45% mais e reduz velocidade inimiga.',
      '5/6: Dispara rajada de lâminas sombrias ao encerrar o passo.',
      '6/6: Passagem com invulnerabilidade estendida e rastro amplo.',
    ],
    accentColor: '#94a3b8',
    baseStats: {
      maxCooldown: 5.0,
      damage: 25,
      range: 170,
      count: 4,
      duration: 2.6,
    },
  },

  // ==========================================================================
  // PODERES CLÁSSICOS PRESERVADOS (Compatibilidade 100% com Saves & Codex)
  // ==========================================================================
  shadow_blade: {
    id: 'shadow_blade',
    name: 'Lâmina Sombria',
    category: 'Ofensivo',
    element: 'morte',
    circleTier: 1,
    shortDesc: 'Dispara lâminas de energia sombria que atravessam múltiplos inimigos.',
    levelSteps: [
      '1/6: Dispara 2 lâminas sombrias perfurantes.',
      '2/6: +1 lâmina e +24% dano.',
      '3/6: Perfuração estendida para 4 alvos.',
      '4/6: Velocidade e alcance +25%.',
      '5/6: 4 lâminas com corte sangrento.',
      '6/6: Salva de 5 lâminas sombrias velozes.',
    ],
    accentColor: '#94a3b8',
    baseStats: {
      maxCooldown: 2.3,
      damage: 22,
      range: 340,
      count: 2,
      duration: 1.15,
    },
  },
  blood_explosion: {
    id: 'blood_explosion',
    name: 'Explosão de Sangue',
    category: 'Ofensivo',
    element: 'sangue',
    circleTier: 1,
    shortDesc: 'Detona uma onda sangrenta em área ao redor da Sentinela.',
    levelSteps: [
      '1/6: Explosão em área ao redor do jogador.',
      '2/6: Raio +22% e +25% dano.',
      '3/6: Aplica sangramento nos sobreviventes.',
      '4/6: Recarga reduzida em 18%.',
      '5/6: Gera 2 pulsos explosivos seguidos.',
      '6/6: Detonação massiva de alto impacto.',
    ],
    accentColor: '#f43f5e',
    baseStats: {
      maxCooldown: 4.0,
      damage: 32,
      range: 120,
      count: 1,
      duration: 0.45,
    },
  },
  dark_chains: {
    id: 'dark_chains',
    name: 'Correntes Negras',
    category: 'Controle',
    element: 'morte',
    circleTier: 1,
    shortDesc: 'Prende inimigos próximos com grilhões sombrios imobilizantes.',
    levelSteps: [
      '1/6: Prende até 3 inimigos próximos.',
      '2/6: +1 alvo preso e +25% duração.',
      '3/6: Aplica lentidão após soltar as correntes.',
      '4/6: Alcance e dano ao prender +30%.',
      '5/6: Prende 6 inimigos simultaneamente.',
      '6/6: Correntes massivas em área ampla.',
    ],
    accentColor: '#64748b',
    baseStats: {
      maxCooldown: 5.0,
      damage: 14,
      range: 225,
      count: 3,
      duration: 1.85,
    },
  },
  abyss_spikes: {
    id: 'abyss_spikes',
    name: 'Espinhos do Abismo',
    category: 'Controle',
    element: 'medo',
    circleTier: 2,
    shortDesc: 'Erguem estacas abissais no chão que perfuram e desaceleram inimigos.',
    levelSteps: [
      '1/6: Cria 2 zonas de espinhos no chão.',
      '2/6: +1 zona e dano contínuo +25%.',
      '3/6: Espinhos aplicam lentidão profunda.',
      '4/6: Raio e duração +25%.',
      '5/6: 4 zonas com dano acelerado.',
      '6/6: Campo de 5 armadilhas abissais.',
    ],
    accentColor: '#f8fafc',
    baseStats: {
      maxCooldown: 4.5,
      damage: 16,
      range: 250,
      count: 2,
      duration: 3.4,
    },
  },
  soul_swarm: {
    id: 'soul_swarm',
    name: 'Enxame de Almas',
    category: 'Invocação',
    element: 'morte',
    circleTier: 2,
    shortDesc: 'Invoca espíritos perseguidores que caçam inimigos pela arena.',
    levelSteps: [
      '1/6: Invoca 3 almas errantes.',
      '2/6: +1 alma e dano +24%.',
      '3/6: Almas ganham velocidade elevada.',
      '4/6: Perfuração +1 inimigo por alma.',
      '5/6: Invoca 5 almas por ciclo.',
      '6/6: Enxame contínuo de 6 almas.',
    ],
    accentColor: '#cbd5e1',
    baseStats: {
      maxCooldown: 3.8,
      damage: 19,
      range: 360,
      count: 3,
      duration: 3.6,
    },
  },
  death_aura: {
    id: 'death_aura',
    name: 'Aura da Morte',
    category: 'Defensivo',
    element: 'morte',
    circleTier: 2,
    shortDesc: 'Campo contínuo ao redor da Sentinela que drena inimigos próximos.',
    levelSteps: [
      '1/6: Aura constante de dano próximo.',
      '2/6: Raio +20% e dano +25%.',
      '3/6: Pulsos mais rápidos e lentidão leve.',
      '4/6: Raio expandido novamente.',
      '5/6: Aplica sangramento necrótico.',
      '6/6: Aura ampla de alta cadência.',
    ],
    accentColor: '#94a3b8',
    baseStats: {
      maxCooldown: 0.72,
      damage: 12,
      range: 96,
      count: 1,
      duration: 1,
    },
  },
  life_drain: {
    id: 'life_drain',
    name: 'Drenagem Vital',
    category: 'Suporte',
    element: 'sangue',
    circleTier: 3,
    shortDesc: 'Extrai vitalidade de inimigos próximos e regenera a Sentinela.',
    levelSteps: [
      '1/6: Drena 2 inimigos restaurando Vida.',
      '2/6: +1 alvo drenado e cura maior.',
      '3/6: Dano vampírico +30%.',
      '4/6: Recarga reduzida em 18%.',
      '5/6: Drena até 5 alvos simultâneos.',
      '6/6: Sifão vital amplo com cura intensa.',
    ],
    accentColor: '#fb7185',
    baseStats: {
      maxCooldown: 5.2,
      damage: 28,
      range: 230,
      count: 2,
      duration: 0.5,
    },
  },
  phantom_step: {
    id: 'phantom_step',
    name: 'Passo Fantasma',
    category: 'Mobilidade',
    element: 'medo',
    circleTier: 2,
    shortDesc: 'Impulso espectral que concede breve esquiva e libera explosão arcana.',
    levelSteps: [
      '1/6: Passo veloz com invulnerabilidade breve.',
      '2/6: Recarga menor e dano de saída +25%.',
      '3/6: Libera onda sombria ao finalizar.',
      '4/6: Invulnerabilidade estendida.',
      '5/6: Dano em área amplo na chegada.',
      '6/6: Mobilidade fantasmagórica rápida.',
    ],
    accentColor: '#f8fafc',
    baseStats: {
      maxCooldown: 5.4,
      damage: 24,
      range: 135,
      count: 1,
      duration: 0.55,
    },
  },
  ruin_mark: {
    id: 'ruin_mark',
    name: 'Marca da Ruína',
    category: 'Ofensivo',
    element: 'conhecimento',
    circleTier: 2,
    shortDesc: 'Amaldiçoa inimigos para explodirem quando são abatidos.',
    levelSteps: [
      '1/6: Marca 3 inimigos próximos.',
      '2/6: Dano da explosão ao abater +30%.',
      '3/6: Alcance de marcação +25%.',
      '4/6: Marca até 5 inimigos.',
      '5/6: Explosões aplicam lentidão.',
      '6/6: Marca 7 alvos com grande raio.',
    ],
    accentColor: '#f59e0b',
    baseStats: {
      maxCooldown: 4.2,
      damage: 36,
      range: 260,
      count: 3,
      duration: 6.0,
    },
  },
};

export const ALL_POWER_IDS: PowerId[] = Object.keys(POWER_CATALOG) as PowerId[];

export function computeProgressiveMedoBonus(activationCount: number): {
  damageBonus: number;
  rangeMult: number;
  durationMult: number;
  cooldownMult: number;
  cinerariaAmpBonus: number;
  controlBonusSeconds: number;
  pullBonus: number;
} {
  const stacks = Math.max(0, Math.floor(activationCount));
  return {
    damageBonus: stacks * 10,
    rangeMult: 1 + Math.min(0.45, stacks * 0.03),
    durationMult: 1 + Math.min(0.35, stacks * 0.025),
    cooldownMult: Math.max(0.82, 1 - stacks * 0.015),
    cinerariaAmpBonus: Math.min(0.6, stacks * 0.025),
    controlBonusSeconds: Math.min(2.4, stacks * 0.14),
    pullBonus: Math.min(90, stacks * 6),
  };
}

export function createPowerInstance(
  id: PowerId,
  permanentBaseTier = 1,
  inRunLevel = 1,
  ascended = false
): PowerInstanceState {
  const stats = computePowerStatsAtLevel(id, inRunLevel, permanentBaseTier, ascended);
  return {
    id,
    level: inRunLevel,
    circleTier: stats.circleTier,
    ascended,
    cooldownTimer: id === 'death_aura' ? 0.35 : 0.75,
    maxCooldown: stats.maxCooldown,
    damage: stats.damage,
    range: stats.range,
    count: stats.count,
    duration: stats.duration,
    specialTier: stats.specialTier,
    activationCount: 0,
    progressiveDamageBonus: 0,
  };
}

const CIRCLE_DAMAGE_SURGE: Record<CircleTier, number> = {
  1: 1.0,
  2: 1.22,
  3: 1.48,
  4: 1.82,
};

const CIRCLE_COOLDOWN_SURGE: Record<CircleTier, number> = {
  1: 1.0,
  2: 0.9,
  3: 0.8,
  4: 0.68,
};

const CIRCLE_RANGE_SURGE: Record<CircleTier, number> = {
  1: 1.0,
  2: 1.12,
  3: 1.26,
  4: 1.42,
};

const CIRCLE_DURATION_SURGE: Record<CircleTier, number> = {
  1: 1.0,
  2: 1.14,
  3: 1.3,
  4: 1.5,
};

export function computePowerStatsAtLevel(
  id: PowerId,
  inRunLevel: number,
  permanentBaseTier = 1,
  ascended = false
): {
  circleTier: CircleTier;
  maxCooldown: number;
  damage: number;
  range: number;
  count: number;
  duration: number;
  specialTier: number;
} {
  const def = POWER_CATALOG[id];
  const lv = Math.max(1, Math.min(6, inRunLevel));
  const circleTier = getPowerCircleAtLevel(lv, ascended);
  const permDmgMult = 1 + Math.max(0, permanentBaseTier - 1) * 0.2;
  const permCdMult = Math.pow(0.92, Math.max(0, permanentBaseTier - 1));
  const permRangeMult = 1 + Math.max(0, permanentBaseTier - 1) * 0.08;

  const runDmgMult =
    (1 + (lv - 1) * 0.14) * CIRCLE_DAMAGE_SURGE[circleTier] * (ascended ? 1.45 : 1);
  const runCdMult =
    Math.pow(0.95, lv - 1) * CIRCLE_COOLDOWN_SURGE[circleTier] * (ascended ? 0.8 : 1);
  const runRangeMult =
    (1 + (lv - 1) * 0.045) * CIRCLE_RANGE_SURGE[circleTier] * (ascended ? 1.24 : 1);
  const runDurMult =
    (1 + (lv - 1) * 0.06) * CIRCLE_DURATION_SURGE[circleTier] * (ascended ? 1.22 : 1);

  let count = def.baseStats.count;
  switch (id) {
    case 'tecer_ilusao':
      count = lv >= 6 ? 3 : lv >= 3 ? 2 : 1;
      if (ascended) count = 4;
      break;
    case 'coincidencia_forcada':
      count = 2 + (lv >= 2 ? 1 : 0) + (lv >= 4 ? 1 : 0) + (lv >= 6 ? 1 : 0) + (ascended ? 3 : 0);
      break;
    case 'eletrocussao':
      count = 3 + (lv >= 2 ? 1 : 0) + (lv >= 5 ? 2 : 0) + (lv >= 6 ? 2 : 0) + (ascended ? 4 : 0);
      break;
    case 'purgatorio':
      count = lv >= 6 ? 3 : lv >= 3 ? 2 : 1;
      if (ascended) count = 4;
      break;
    case 'dimensional_rift':
      count = lv >= 6 ? 3 : lv >= 3 ? 2 : 1;
      if (ascended) count = 4;
      break;
    case 'temporal_echo':
      count = lv >= 5 ? 2 : lv >= 3 ? 2 : 1;
      if (ascended) count = 4;
      break;
    case 'gravity_field':
      count = lv >= 5 ? 2 : 1;
      if (ascended) count = 2;
      break;
    case 'proliferation':
      count = 3 + (lv >= 2 ? 1 : 0) + (lv >= 5 ? 2 : 0) + (lv >= 6 ? 2 : 0) + (ascended ? 4 : 0);
      break;
    case 'overload':
      count = 3 + (lv >= 2 ? 1 : 0) + (lv >= 5 ? 2 : 0) + (lv >= 6 ? 3 : 0) + (ascended ? 4 : 0);
      break;
    case 'vital_rupture':
    case 'ruin_mark':
      count = 3 + (lv >= 4 ? 2 : 0) + (lv >= 6 ? 2 : 0) + (ascended ? 4 : 0);
      break;
    case 'echo_swarm':
    case 'soul_swarm':
      count = 3 + (lv >= 2 ? 1 : 0) + (lv >= 5 ? 2 : 0) + (lv >= 6 ? 2 : 0) + (ascended ? 4 : 0);
      break;
    case 'shadow_blade':
      count = 2 + (lv >= 2 ? 1 : 0) + (lv >= 5 ? 1 : 0) + (lv >= 6 ? 1 : 0) + (ascended ? 3 : 0);
      break;
    case 'dark_chains':
      count = 3 + (lv >= 2 ? 1 : 0) + (lv >= 5 ? 2 : 0) + (ascended ? 3 : 0);
      break;
    case 'abyss_spikes':
      count = 2 + (lv >= 2 ? 1 : 0) + (lv >= 5 ? 1 : 0) + (lv >= 6 ? 1 : 0) + (ascended ? 2 : 0);
      break;
    case 'life_drain':
      count = 2 + (lv >= 2 ? 1 : 0) + (lv >= 5 ? 2 : 0) + (ascended ? 3 : 0);
      break;
    case 'blood_explosion':
      count = lv >= 5 ? 2 : 1;
      if (ascended) count = 3;
      break;
    default:
      count = def.baseStats.count + (lv >= 5 ? 1 : 0) + (ascended ? 2 : 0);
      break;
  }

  return {
    circleTier,
    damage: Math.round(def.baseStats.damage * permDmgMult * runDmgMult),
    maxCooldown: Math.max(
      0.32,
      Number((def.baseStats.maxCooldown * permCdMult * runCdMult).toFixed(2))
    ),
    range: Math.round(def.baseStats.range * permRangeMult * runRangeMult),
    count,
    duration: Number((def.baseStats.duration * runDurMult).toFixed(2)),
    specialTier: ascended ? 3 : lv >= 5 ? 2 : lv >= 3 ? 1 : 0,
  };
}
