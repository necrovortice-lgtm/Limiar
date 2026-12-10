import type {
  AscensionDef,
  InRunWeaponState,
  WeaponId,
} from './progressionTypes';
import type { PowerId, PowerInstanceState } from './types';
import { WEAPON_CATALOG } from './weapons';
import { POWER_CATALOG } from './powers';

export const ASCENSION_REGISTRY: AscensionDef[] = [
  // ==========================================================================
  // ASCENSÕES PRIORITÁRIAS COM TRANSFORMAÇÕES COMPLETAS
  // ==========================================================================
  {
    id: 'asc_orbital_crystals',
    targetType: 'weapon',
    targetId: 'orbital_crystals',
    ascendedName: 'Tempestade Prismática',
    title: 'Ascensão Suprema: Tempestade Prismática',
    description:
      'Cristais Orbitais em órbita dupla disparam constantemente estilhaços prismáticos perfurantes contra inimigos próximos.',
    transformationSummary:
      '8 cristais em alta rotação + disparo automático de estilhaços cristalinos perfurantes.',
    accentColor: '#22d3ee',
    condition: {
      minItemLevel: 6,
      minPlayerLevel: 6,
    },
    damageMult: 1.5,
    cooldownMult: 0.78,
    rangeMult: 1.3,
    bonusCount: 2,
    isImplementedTransform: true,
  },
  {
    id: 'asc_auto_turret',
    targetType: 'weapon',
    targetId: 'auto_turret',
    ascendedName: 'Artilharia Sentinela Ômega',
    title: 'Ascensão Suprema: Artilharia Sentinela Ômega',
    description:
      'Torretas evoluem para plataformas pesadas de cerco que alternam rajadas quádruplas e morteiros explosivos em área.',
    transformationSummary:
      'Até 3 torretas pesadas disparando rajadas rápidas e projéteis explosivos de artilharia.',
    accentColor: '#34d399',
    condition: {
      minItemLevel: 6,
      minPlayerLevel: 6,
    },
    damageMult: 1.55,
    cooldownMult: 0.75,
    rangeMult: 1.25,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_gravity_field',
    targetType: 'power',
    targetId: 'gravity_field',
    ascendedName: 'Singularidade do Colapso',
    title: 'Ascensão Suprema: Singularidade do Colapso',
    description:
      'Cria um poço gravitacional massivo que esmaga inimigos no núcleo e termina com uma explosão colossal de colapso.',
    transformationSummary:
      'Raio e atração ampliados + colapso final explosivo de altíssimo dano em área.',
    accentColor: '#94a3b8',
    condition: {
      minItemLevel: 6,
      minPlayerLevel: 6,
    },
    damageMult: 1.65,
    cooldownMult: 0.76,
    rangeMult: 1.35,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_temporal_echo',
    targetType: 'power',
    targetId: 'temporal_echo',
    ascendedName: 'Paradoxo Eterno',
    title: 'Ascensão Suprema: Paradoxo Eterno',
    description:
      'Concede ecos em cascata que repetem uma sequência dos últimos 4 ataques recentes da Sentinela em múltiplos ângulos.',
    transformationSummary:
      'Repete sequencialmente os últimos 4 ataques executados com bônus crítico temporal.',
    accentColor: '#cbd5e1',
    condition: {
      minItemLevel: 6,
      minPlayerLevel: 6,
    },
    damageMult: 1.55,
    cooldownMult: 0.75,
    rangeMult: 1.25,
    bonusCount: 3,
    isImplementedTransform: true,
  },

  // ==========================================================================
  // ASCENSÕES DAS 10 NOVAS ARMAS
  // ==========================================================================
  {
    id: 'asc_katana',
    targetType: 'weapon',
    targetId: 'katana',
    ascendedName: 'Lâmina do Véu Carmesim',
    title: 'Ascensão Suprema: Lâmina do Véu Carmesim',
    description:
      'Executa quatro cortes relâmpago em arco amplo acompanhados por duas ondas cortantes perfurantes douradas.',
    transformationSummary: 'Combo quádruplo + 2 ondas cortantes perfurantes + crítico elevado.',
    accentColor: '#fbbf24',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.52,
    cooldownMult: 0.76,
    rangeMult: 1.28,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_motosserra',
    targetType: 'weapon',
    targetId: 'motosserra',
    ascendedName: 'Serra Voraz do Abismo',
    title: 'Ascensão Suprema: Serra Voraz do Abismo',
    description:
      'Gira lâminas carmesim em rotação extrema que dilaceram todos os monstros ao redor e disparam estilhaços de sangue.',
    transformationSummary: 'Área 360° de trituração + sangramento severo + estilhaços ao abater.',
    accentColor: '#ef4444',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.5,
    cooldownMult: 0.76,
    rangeMult: 1.3,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_marreta',
    targetType: 'weapon',
    targetId: 'marreta',
    ascendedName: 'Esmagadora de Crânios',
    title: 'Ascensão Suprema: Esmagadora de Crânios',
    description:
      'Desfere três impactos sísmicos consecutivos que estilhaçam o solo e lançam hordas para longe com lentidão pesada.',
    transformationSummary: '3 impactos em cadeia + raio massivo + choque sísmico.',
    accentColor: '#f87171',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.55,
    cooldownMult: 0.78,
    rangeMult: 1.32,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_arco_composto',
    targetType: 'weapon',
    targetId: 'arco_composto',
    ascendedName: 'Arco Tático da Tormenta',
    title: 'Ascensão Suprema: Arco Tático da Tormenta',
    description:
      'Dispara 4 flechas energizadas de rastreamento ágil que atravessam formações inteiras em alta cadência.',
    transformationSummary: '4 flechas teleguiadas rápidas + perfuração ampliada.',
    accentColor: '#38bdf8',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.48,
    cooldownMult: 0.76,
    rangeMult: 1.25,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_besta',
    targetType: 'weapon',
    targetId: 'besta',
    ascendedName: 'Balestra do Caçador Sombrio',
    title: 'Ascensão Suprema: Balestra do Caçador Sombrio',
    description:
      'Lança salva de 4 virotes pesados de Morte que perfuram até 14 inimigos deixando estilhaços sombrios.',
    transformationSummary: '4 virotes pesados + perfuração extrema + explosão crítica.',
    accentColor: '#94a3b8',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.52,
    cooldownMult: 0.78,
    rangeMult: 1.25,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_revolver_tatico',
    targetType: 'weapon',
    targetId: 'revolver_tatico',
    ascendedName: 'Seis Tiros do Limiar',
    title: 'Ascensão Suprema: Seis Tiros do Limiar',
    description:
      'Rajada de 4 projéteis balísticos perfurantes com duplo ricochete e detonações críticas instantâneas.',
    transformationSummary: '4 disparos rápidos + 2 ricochetes + perfuração tripla.',
    accentColor: '#60a5fa',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.48,
    cooldownMult: 0.76,
    rangeMult: 1.22,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_espingarda',
    targetType: 'weapon',
    targetId: 'espingarda',
    ascendedName: 'Escopeta do Julgamento',
    title: 'Ascensão Suprema: Escopeta do Julgamento',
    description:
      'Descarrega 14 bagos perfurantes de sangue e chumbo em cone amplo capaz de varrer hordas à frente.',
    transformationSummary: '14 bagos perfurantes + empurrão massivo + sangramento.',
    accentColor: '#fb7185',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.5,
    cooldownMult: 0.78,
    rangeMult: 1.25,
    bonusCount: 3,
    isImplementedTransform: true,
  },
  {
    id: 'asc_fuzil_precisao',
    targetType: 'weapon',
    targetId: 'fuzil_precisao',
    ascendedName: 'Fuzil do Olho Dourado',
    title: 'Ascensão Suprema: Fuzil do Olho Dourado',
    description:
      'Dispara 3 projéteis de calibre extremo que perfuram 16 alvos, priorizam chefes e aplicam Vulnerabilidade crítica.',
    transformationSummary: '3 tiros de calibre extremo + 16 perfurações + Vulnerabilidade.',
    accentColor: '#facc15',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.56,
    cooldownMult: 0.78,
    rangeMult: 1.28,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_lanca_chamas',
    targetType: 'weapon',
    targetId: 'lanca_chamas',
    ascendedName: 'Sopro do Purgatório',
    title: 'Ascensão Suprema: Sopro do Purgatório',
    description:
      'Torrente de 5 línguas de fogo contínuas que consomem hordas em Queimadura intensa e semeiam brasas no chão.',
    transformationSummary: '5 jatos contínuos + poças de chamas + Queimadura extrema.',
    accentColor: '#f97316',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.52,
    cooldownMult: 0.78,
    rangeMult: 1.32,
    bonusCount: 2,
    isImplementedTransform: true,
  },
  {
    id: 'asc_bazuca',
    targetType: 'weapon',
    targetId: 'bazuca',
    ascendedName: 'Lançador do Apocalipse',
    title: 'Ascensão Suprema: Lançador do Apocalipse',
    description:
      'Lança uma barragem de 4 foguetes termobáricos cujas detonações deixam áreas em chamas por toda a arena.',
    transformationSummary: '4 foguetes pesados + explosões colossais + fogo no solo.',
    accentColor: '#fb923c',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.56,
    cooldownMult: 0.78,
    rangeMult: 1.3,
    bonusCount: 1,
    isImplementedTransform: true,
  },

  // ==========================================================================
  // DEMAIS ASCENSÕES SUPREMAS DE ARMAS
  // ==========================================================================
  {
    id: 'asc_spectral_blade',
    targetType: 'weapon',
    targetId: 'spectral_blade',
    ascendedName: 'Coro das Lâminas Fantasmas',
    title: 'Ascensão Suprema: Coro das Lâminas Fantasmas',
    description:
      'Manifesta 3 espadas espectrais autônomas que executam cortes triplos em vórtice ao redor dos alvos.',
    transformationSummary: '3 lâminas autônomas + combo triplo + ondas de corte.',
    accentColor: '#94a3b8',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.5,
    cooldownMult: 0.75,
    rangeMult: 1.3,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_runic_revolver',
    targetType: 'weapon',
    targetId: 'runic_revolver',
    ascendedName: 'Tambor da Ruína Rúnica',
    title: 'Ascensão Suprema: Tambor da Ruína Rúnica',
    description:
      'Dispara leque de 5 balas rúnicas de alto calibre que ricocheteiam múltiplas vezes e detonam runas no impacto.',
    transformationSummary: '5 projéteis velozes + 6 ricochetes + detonação rúnica.',
    accentColor: '#f59e0b',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.5,
    cooldownMult: 0.78,
    rangeMult: 1.2,
    bonusCount: 2,
    isImplementedTransform: true,
  },
  {
    id: 'asc_void_scythe',
    targetType: 'weapon',
    targetId: 'void_scythe',
    ascendedName: 'Eclipse Ceifador',
    title: 'Ascensão Suprema: Eclipse Ceifador',
    description:
      'Dispara 4 foices colossais em cruz que atravessam hordas inteiras na ida e na volta com sangramento intenso.',
    transformationSummary: '4 foices gigantes em bumerangue + perfuração massiva.',
    accentColor: '#94a3b8',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.55,
    cooldownMult: 0.78,
    rangeMult: 1.28,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_rupture_bow',
    targetType: 'weapon',
    targetId: 'rupture_bow',
    ascendedName: 'Balestra da Fenda Estelar',
    title: 'Ascensão Suprema: Balestra da Fenda Estelar',
    description:
      'Flechas hipersônicas rasgam o espaço ao atravessar alvos, deixando fissuras energéticas pelo trajeto.',
    transformationSummary: '4 flechas hiper-perfurantes que abrem rasgos no impacto.',
    accentColor: '#f8fafc',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.52,
    cooldownMult: 0.78,
    rangeMult: 1.25,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_wandering_grimoire',
    targetType: 'weapon',
    targetId: 'wandering_grimoire',
    ascendedName: 'Grimório do Infinito Sombrio',
    title: 'Ascensão Suprema: Grimório do Infinito Sombrio',
    description:
      '3 tomos orbitais conjuram constelações de páginas teleguiadas que explodem ao atingir o alvo.',
    transformationSummary: '3 tomos orbitais + 8 páginas teleguiadas explosivas.',
    accentColor: '#fbbf24',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.48,
    cooldownMult: 0.76,
    rangeMult: 1.22,
    bonusCount: 3,
    isImplementedTransform: true,
  },
  {
    id: 'asc_seismic_hammer',
    targetType: 'weapon',
    targetId: 'seismic_hammer',
    ascendedName: 'Martelo da Fratura Tectônica',
    title: 'Ascensão Suprema: Martelo da Fratura Tectônica',
    description:
      'Cada impacto sísmico cria 4 ondas tectônicas expansivas em cadeia e fissuras ardentes na arena.',
    transformationSummary: '4 ondas expansivas em área colossal + lentidão severa.',
    accentColor: '#f97316',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.58,
    cooldownMult: 0.78,
    rangeMult: 1.32,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_pulse_emitter',
    targetType: 'weapon',
    targetId: 'pulse_emitter',
    ascendedName: 'Canhão de Singularidade',
    title: 'Ascensão Suprema: Canhão de Singularidade',
    description: 'Dispara 6 feixes arcanos perfurantes com ricochetes contínuos.',
    transformationSummary: 'Salva de 6 feixes com perfuração e ricochete.',
    accentColor: '#38bdf8',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.45,
    cooldownMult: 0.8,
    rangeMult: 1.2,
    bonusCount: 2,
    isImplementedTransform: true,
  },
  {
    id: 'asc_crimson_scatter',
    targetType: 'weapon',
    targetId: 'crimson_scatter',
    ascendedName: 'Tormenta Carmesim Suprema',
    title: 'Ascensão Suprema: Tormenta Carmesim Suprema',
    description: 'Cone de 11 estilhaços sangrentos perfurantes.',
    transformationSummary: '11 estilhaços perfurantes com sangramento intenso.',
    accentColor: '#f43f5e',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.48,
    cooldownMult: 0.8,
    rangeMult: 1.2,
    bonusCount: 3,
    isImplementedTransform: true,
  },
  {
    id: 'asc_arc_tesla',
    targetType: 'weapon',
    targetId: 'arc_tesla',
    ascendedName: 'Reator Tempestuoso',
    title: 'Ascensão Suprema: Reator Tempestuoso',
    description: 'Arcos elétricos saltam entre até 12 inimigos instantaneamente.',
    transformationSummary: '12 saltos elétricos + alta chance crítica.',
    accentColor: '#22d3ee',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.5,
    cooldownMult: 0.78,
    rangeMult: 1.25,
    bonusCount: 4,
    isImplementedTransform: true,
  },
  {
    id: 'asc_abyssal_mortar',
    targetType: 'weapon',
    targetId: 'abyssal_mortar',
    ascendedName: 'Bombardeio do Fim',
    title: 'Ascensão Suprema: Bombardeio do Fim',
    description: 'Dispara 4 cargas massivas de plasma abissal com explosões gigantes.',
    transformationSummary: '4 morteiros simultâneos com raio +35%.',
    accentColor: '#f59e0b',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.52,
    cooldownMult: 0.8,
    rangeMult: 1.25,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_orbital_glaives',
    targetType: 'weapon',
    targetId: 'orbital_glaives',
    ascendedName: 'Anel do Eclipse Cortante',
    title: 'Ascensão Suprema: Anel do Eclipse Cortante',
    description: '8 lâminas orbitais em rotação extrema dilaceram inimigos próximos.',
    transformationSummary: '8 lâminas em órbita ampla e sangramento.',
    accentColor: '#2dd4bf',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.5,
    cooldownMult: 0.8,
    rangeMult: 1.3,
    bonusCount: 2,
    isImplementedTransform: true,
  },
  {
    id: 'asc_ricochet_chakram',
    targetType: 'weapon',
    targetId: 'ricochet_chakram',
    ascendedName: 'Disco do Infinito',
    title: 'Ascensão Suprema: Disco do Infinito',
    description: '4 chakrams gigantes com até 10 ricochetes contínuos.',
    transformationSummary: '4 chakrams com 10 ricochetes.',
    accentColor: '#fb7185',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.5,
    cooldownMult: 0.8,
    rangeMult: 1.2,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_homing_lancet',
    targetType: 'weapon',
    targetId: 'homing_lancet',
    ascendedName: 'Enxame Estelar Supremo',
    title: 'Ascensão Suprema: Enxame Estelar Supremo',
    description: 'Dispara 8 agulhas teleguiadas velozes com perfuração tripla.',
    transformationSummary: '8 agulhas guiadas com perfuração tripla.',
    accentColor: '#f8fafc',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.5,
    cooldownMult: 0.78,
    rangeMult: 1.25,
    bonusCount: 3,
    isImplementedTransform: true,
  },

  // ==========================================================================
  // ASCENSÕES SUPREMAS DOS 9 NOVOS PODERES PARANORMAIS
  // ==========================================================================
  {
    id: 'asc_amaldicoar_arma',
    targetType: 'power',
    targetId: 'amaldicoar_arma',
    ascendedName: 'Selo Soberano do Conhecimento',
    title: 'Ascensão Suprema: Selo Soberano do Conhecimento',
    description:
      'Mantém as armas permanentemente imbuídas em sigilos dourados (+85% dano de arma) e irradia ondas de Confusão.',
    transformationSummary: '+85% dano de armas + ondas douradas contínuas + Vulnerabilidade.',
    accentColor: '#fbbf24',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.6,
    cooldownMult: 0.72,
    rangeMult: 1.35,
    bonusCount: 2,
    isImplementedTransform: true,
  },
  {
    id: 'asc_tecer_ilusao',
    targetType: 'power',
    targetId: 'tecer_ilusao',
    ascendedName: 'Miragem das Mil Faces',
    title: 'Ascensão Suprema: Miragem das Mil Faces',
    description:
      'Invoca 4 espectros dourados que confundem toda a horda próxima e detonam em explosões de Vulnerabilidade.',
    transformationSummary: '4 ilusões explosivas + Confusão e Vulnerabilidade em área.',
    accentColor: '#facc15',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.6,
    cooldownMult: 0.75,
    rangeMult: 1.3,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_coincidencia_forcada',
    targetType: 'power',
    targetId: 'coincidencia_forcada',
    ascendedName: 'Destino Manipulado',
    title: 'Ascensão Suprema: Destino Manipulado',
    description:
      'Dobra completamente o acaso: +40% chance crítica, +25% esquiva e salvas de 8 faíscas teleguiadas elétricas.',
    transformationSummary: '+40% crítico + 25% esquiva + 8 faíscas elétricas teleguiadas.',
    accentColor: '#38bdf8',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.55,
    cooldownMult: 0.75,
    rangeMult: 1.25,
    bonusCount: 3,
    isImplementedTransform: true,
  },
  {
    id: 'asc_eletrocussao',
    targetType: 'power',
    targetId: 'eletrocussao',
    ascendedName: 'Julgamento Voltaico',
    title: 'Ascensão Suprema: Julgamento Voltaico',
    description:
      'Descarga contínua de 12 saltos de alta tensão que aplicam Choque Elétrico duradouro e explodem em arcos.',
    transformationSummary: '12 saltos elétricos + Choque persistente de alta voltagem.',
    accentColor: '#22d3ee',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.58,
    cooldownMult: 0.74,
    rangeMult: 1.3,
    bonusCount: 4,
    isImplementedTransform: true,
  },
  {
    id: 'asc_desacelerar_impacto',
    targetType: 'power',
    targetId: 'desacelerar_impacto',
    ascendedName: 'Silêncio da Espiral',
    title: 'Ascensão Suprema: Silêncio da Espiral',
    description:
      'Estende um campo amplo de Morte que anula projéteis inimigos próximos e congela a ofensiva adversária.',
    transformationSummary: 'Campo gigante + 85% desaceleração + destruição de projéteis.',
    accentColor: '#94a3b8',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.55,
    cooldownMult: 0.76,
    rangeMult: 1.38,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_cicatrizacao',
    targetType: 'power',
    targetId: 'cicatrizacao',
    ascendedName: 'Renascimento Carmesim',
    title: 'Ascensão Suprema: Renascimento Carmesim',
    description:
      'Restaura vitalidade massiva, sustenta Regeneração contínua e converte todo excesso de cura em Armadura.',
    transformationSummary: 'Cura intensa + Regeneração prolongada + escudo por excesso.',
    accentColor: '#f43f5e',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.6,
    cooldownMult: 0.74,
    rangeMult: 1.3,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_armadura_de_sangue',
    targetType: 'power',
    targetId: 'armadura_de_sangue',
    ascendedName: 'Égide do Sangue Vivo',
    title: 'Ascensão Suprema: Égide do Sangue Vivo',
    description:
      'Carapaça de 110 de Proteção com -35% dano recebido e espinhos que fazem qualquer atacante sangrar em área.',
    transformationSummary: 'Escudo massivo + espinhos de Sangramento + explosão ao quebrar.',
    accentColor: '#f43f5e',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.6,
    cooldownMult: 0.75,
    rangeMult: 1.3,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_purgatorio',
    targetType: 'power',
    targetId: 'purgatorio',
    ascendedName: 'Catedral das Chamas de Sangue',
    title: 'Ascensão Suprema: Catedral das Chamas de Sangue',
    description:
      'Ergue 4 zonas colossais de Purgatório que queimam, sangram e explodem violentamente ao encerrar.',
    transformationSummary: '4 zonas infernais amplas + Queimadura + Sangramento + explosão.',
    accentColor: '#ef4444',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.6,
    cooldownMult: 0.76,
    rangeMult: 1.35,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_cineraria',
    targetType: 'power',
    targetId: 'cineraria',
    ascendedName: 'Apoteose do Véu Impossível',
    title: 'Ascensão Suprema: Apoteose do Véu Impossível',
    description:
      'Cobre grande parte da arena com névoa de Medo absoluto, aplicando Vulnerabilidade e elevando todos os poderes em +70%.',
    transformationSummary: 'Névoa colossal + +70% potência de poderes + Vulnerabilidade contínua.',
    accentColor: '#f8fafc',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.65,
    cooldownMult: 0.75,
    rangeMult: 1.4,
    bonusCount: 1,
    isImplementedTransform: true,
  },

  // ==========================================================================
  // DEMAIS ASCENSÕES SUPREMAS DE PODERES EXISTENTES
  // ==========================================================================
  {
    id: 'asc_dimensional_rift',
    targetType: 'power',
    targetId: 'dimensional_rift',
    ascendedName: 'Cisão do Universo',
    title: 'Ascensão Suprema: Cisão do Universo',
    description:
      'Rasgos cruzam-se em formato de X atraindo inimigos próximos e aplicando sangramento dimensional.',
    transformationSummary: '4 rasgos em X com atração e dano contínuo ampliado.',
    accentColor: '#f8fafc',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.55,
    cooldownMult: 0.78,
    rangeMult: 1.3,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_proliferation',
    targetType: 'power',
    targetId: 'proliferation',
    ascendedName: 'Hidra das Profundezas',
    title: 'Ascensão Suprema: Hidra das Profundezas',
    description: '12 tentáculos abissais emergem em cascata varrendo grandes hordas.',
    transformationSummary: '12 tentáculos + choque de área ampliado.',
    accentColor: '#ef4444',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.55,
    cooldownMult: 0.76,
    rangeMult: 1.3,
    bonusCount: 4,
    isImplementedTransform: true,
  },
  {
    id: 'asc_abyssal_reflection',
    targetType: 'power',
    targetId: 'abyssal_reflection',
    ascendedName: 'Égide do Espelho Abissal',
    title: 'Ascensão Suprema: Égide do Espelho Abissal',
    description:
      'Projéteis refletidos multiplicam-se com rastreamento intenso e emitem ondas defensivas ao contato.',
    transformationSummary: 'Reflexão teleguiada de 260% de dano + pulso de repulsão.',
    accentColor: '#fbbf24',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.6,
    cooldownMult: 0.76,
    rangeMult: 1.3,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_overload',
    targetType: 'power',
    targetId: 'overload',
    ascendedName: 'Colapso Voltaico',
    title: 'Ascensão Suprema: Colapso Voltaico',
    description:
      'Libera tempestade elétrica com até 13 saltos instantâneos causando choque e alto dano crítico.',
    transformationSummary: '13 saltos elétricos em cadeia com explosão nos alvos finais.',
    accentColor: '#22d3ee',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.55,
    cooldownMult: 0.76,
    rangeMult: 1.3,
    bonusCount: 4,
    isImplementedTransform: true,
  },
  {
    id: 'asc_vital_rupture',
    targetType: 'power',
    targetId: 'vital_rupture',
    ascendedName: 'Hemorragia Primordial',
    title: 'Ascensão Suprema: Hemorragia Primordial',
    description:
      'Detonações de Ruptura Vital propagam marcas em cadeia para todos os inimigos próximos.',
    transformationSummary: '11 alvos marcados + explosões em cadeia.',
    accentColor: '#fb7185',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.6,
    cooldownMult: 0.78,
    rangeMult: 1.3,
    bonusCount: 4,
    isImplementedTransform: true,
  },
  {
    id: 'asc_echo_swarm',
    targetType: 'power',
    targetId: 'echo_swarm',
    ascendedName: 'Legião de Ecos',
    title: 'Ascensão Suprema: Legião de Ecos',
    description: 'Invoca uma legião de 12 ecos velozes perfurantes que caçam toda a arena.',
    transformationSummary: '12 ecos autônomos com perfuração múltipla.',
    accentColor: '#fde047',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.55,
    cooldownMult: 0.75,
    rangeMult: 1.25,
    bonusCount: 4,
    isImplementedTransform: true,
  },
  {
    id: 'asc_time_dilation',
    targetType: 'power',
    targetId: 'time_dilation',
    ascendedName: 'Estase do Horizonte',
    title: 'Ascensão Suprema: Estase do Horizonte',
    description:
      'Cria domo gigante que quase paralisa projéteis inimigos e acelera drasticamente ataques aliados dentro da área.',
    transformationSummary: 'Domo amplo + estase de projéteis + bônus de cadência.',
    accentColor: '#64748b',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.55,
    cooldownMult: 0.78,
    rangeMult: 1.35,
    bonusCount: 1,
    isImplementedTransform: true,
  },
  {
    id: 'asc_spectral_passage',
    targetType: 'power',
    targetId: 'spectral_passage',
    ascendedName: 'Corte da Travessia Eterna',
    title: 'Ascensão Suprema: Corte da Travessia Eterna',
    description:
      'O rastro espectral expande-se em fendas contínuas enquanto libera lâminas fantasmas em leque.',
    transformationSummary: 'Rastro amplo explosivo + leque de lâminas espectrais.',
    accentColor: '#94a3b8',
    condition: { minItemLevel: 6, minPlayerLevel: 6 },
    damageMult: 1.55,
    cooldownMult: 0.76,
    rangeMult: 1.3,
    bonusCount: 2,
    isImplementedTransform: true,
  },
];

// Generate extensible default entries for any legacy power not explicitly listed above
const EXPLICIT_ASCENDED_TARGETS = new Set(
  ASCENSION_REGISTRY.map((a) => `${a.targetType}:${a.targetId}`)
);

for (const pid of Object.keys(POWER_CATALOG) as PowerId[]) {
  if (!EXPLICIT_ASCENDED_TARGETS.has(`power:${pid}`)) {
    const pDef = POWER_CATALOG[pid];
    ASCENSION_REGISTRY.push({
      id: `asc_${pid}`,
      targetType: 'power',
      targetId: pid,
      ascendedName: `${pDef.name} Supremo`,
      title: `Ascensão Suprema: ${pDef.name} Supremo`,
      description: `Transcende ${pDef.name} com poder massivo, recarga reduzida e alcance ampliado.`,
      transformationSummary: '+55% potência, -24% recarga, +28% alcance e contagem extra.',
      accentColor: pDef.accentColor,
      condition: { minItemLevel: 6, minPlayerLevel: 6 },
      damageMult: 1.55,
      cooldownMult: 0.76,
      rangeMult: 1.28,
      bonusCount: 2,
      isImplementedTransform: true,
    });
  }
}

export function getAscensionForWeapon(id: WeaponId): AscensionDef | undefined {
  return ASCENSION_REGISTRY.find(
    (a) => a.targetType === 'weapon' && a.targetId === id
  );
}

export function getAscensionForPower(id: PowerId): AscensionDef | undefined {
  return ASCENSION_REGISTRY.find(
    (a) => a.targetType === 'power' && a.targetId === id
  );
}

export function isAscensionEligible(
  asc: AscensionDef,
  itemLevel: number,
  alreadyAscended: boolean,
  playerLevel: number,
  weapons: InRunWeaponState[],
  powers: Partial<Record<PowerId, PowerInstanceState>>,
  passiveCount: number
): boolean {
  if (alreadyAscended) return false;
  if (itemLevel < asc.condition.minItemLevel) return false;
  if (
    asc.condition.minPlayerLevel !== undefined &&
    playerLevel < asc.condition.minPlayerLevel
  ) {
    return false;
  }
  if (
    asc.condition.requiredPartnerPower &&
    !powers[asc.condition.requiredPartnerPower]
  ) {
    return false;
  }
  if (
    asc.condition.requiredPartnerWeapon &&
    !weapons.some((w) => w.id === asc.condition.requiredPartnerWeapon)
  ) {
    return false;
  }
  if (
    asc.condition.requiredMinPassiveCount !== undefined &&
    passiveCount < asc.condition.requiredMinPassiveCount
  ) {
    return false;
  }
  return true;
}

export function getAscensionRequirementHint(asc: AscensionDef): string {
  const parts: string[] = [`Nv. ${asc.condition.minItemLevel}/6`];
  if (asc.condition.minPlayerLevel) {
    parts.push(`Sentinela Nv. ${asc.condition.minPlayerLevel}+`);
  }
  if (asc.condition.requiredPartnerPower) {
    parts.push(
      `Poder ${POWER_CATALOG[asc.condition.requiredPartnerPower].name}`
    );
  }
  if (asc.condition.requiredPartnerWeapon) {
    parts.push(
      `Arma ${WEAPON_CATALOG[asc.condition.requiredPartnerWeapon].name}`
    );
  }
  return parts.join(' + ');
}
