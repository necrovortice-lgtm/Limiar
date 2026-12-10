import { getCircleTierForLevel, type CircleTier } from './elements';
import type {
  WeaponComputedStats,
  WeaponDef,
  WeaponId,
} from './progressionTypes';

export const WEAPON_CATALOG: Record<WeaponId, WeaponDef> = {
  // ==========================================================================
  // NOVAS ARMAS DA EXPANSÃO PARANORMAL (10 Arquétipos Táticos & Brutais)
  // ==========================================================================
  katana: {
    id: 'katana',
    name: 'Katana',
    evolvedName: 'Lâmina do Véu Carmesim',
    category: 'Corte',
    rangeClass: 'Curta',
    element: 'conhecimento',
    circleTier: 2,
    description:
      'Executa cortes rápidos em arco frontal de alta precisão crítica e aplica sangramento nos alvos fatiados.',
    specialText:
      'Corte frontal ágil · Alto crítico e sangramento · Nv.3+: corte duplo · Nv.5+: onda de corte perfurante.',
    levelSteps: [
      '1/6: Corte veloz em arco frontal com sangramento.',
      '2/6: +26% dano e cadência de golpe 15% mais rápida.',
      '3/6: Executa combo duplo em sequência imediata.',
      '4/6: Ângulo de corte ampliado e maior chance crítica.',
      '5/6: Cortes projetam ondas afiadas que atravessam fileiras.',
      '6/6: Rajada tripla de cortes precisos com sangramento profundo.',
    ],
    attackType: 'katana_slash',
    accentColor: '#fbbf24',
    unlockCost: 0,
    maxLevel: 6,
    upgradeBaseCost: 28,
    upgradeCostMult: 1.58,
    baseDamage: 24,
    baseCooldown: 0.68,
    baseRange: 130,
    baseProjectiles: 1,
    baseCritChance: 0.24,
    basePierce: 6,
    baseRicochet: 0,
    baseHoming: 0,
    appliesBleed: true,
    projectileSpeed: 420,
  },
  motosserra: {
    id: 'motosserra',
    name: 'Motosserra',
    evolvedName: 'Serra Voraz do Abismo',
    category: 'Corte',
    rangeClass: 'Curta',
    element: 'sangue',
    circleTier: 2,
    description:
      'Tritura continuamente qualquer monstro em curto alcance com golpes múltiplos rápidos e hemorragia severa.',
    specialText:
      'Dano contínuo brutal · Sangramento garantido · Nv.3+: área frontal ampliada · Nv.5+: frenesi de serra.',
    levelSteps: [
      '1/6: Dentes giratórios dilaceram inimigos próximos em alta frequência.',
      '2/6: +24% dano contínuo e repulsão controlada.',
      '3/6: Raio de corte +25% com sangramento intenso.',
      '4/6: Frequência de trituração +20% e crítico elevado.',
      '5/6: Libera estilhaços de sangue ao abater inimigos serrados.',
      '6/6: Motor sobrecarregado com área ampla e sangramento letal.',
    ],
    attackType: 'chainsaw_shred',
    accentColor: '#ef4444',
    unlockCost: 40,
    maxLevel: 6,
    upgradeBaseCost: 30,
    upgradeCostMult: 1.6,
    baseDamage: 14,
    baseCooldown: 0.28,
    baseRange: 96,
    baseProjectiles: 1,
    baseCritChance: 0.14,
    basePierce: 99,
    baseRicochet: 0,
    baseHoming: 0,
    appliesBleed: true,
    projectileSpeed: 0,
  },
  marreta: {
    id: 'marreta',
    name: 'Marreta',
    evolvedName: 'Esmagadora de Crânios',
    category: 'Impacto',
    rangeClass: 'Curta',
    element: 'sangue',
    circleTier: 1,
    description:
      'Golpe esmagador frontal de altíssimo impacto que empurra hordas e atordoa com lentidão pesada.',
    specialText:
      'Golpe pesado em área · Empurrão massivo · Nv.3+: onda de choque · Nv.5+: golpe duplo devastador.',
    levelSteps: [
      '1/6: Esmaga inimigos à frente com forte empurrão e lentidão.',
      '2/6: +28% dano de impacto e raio ampliado.',
      '3/6: Gera onda de choque secundária no ponto do golpe.',
      '4/6: Empurrão ampliado e redução de recarga.',
      '5/6: Desfere dois esmagamentos seguidos em arco amplo.',
      '6/6: Impacto colossal que estilhaça armaduras e desacelera hordas.',
    ],
    attackType: 'heavy_smash',
    accentColor: '#f87171',
    unlockCost: 0,
    maxLevel: 6,
    upgradeBaseCost: 26,
    upgradeCostMult: 1.56,
    baseDamage: 38,
    baseCooldown: 1.28,
    baseRange: 138,
    baseProjectiles: 1,
    baseCritChance: 0.16,
    basePierce: 99,
    baseRicochet: 0,
    baseHoming: 0,
    appliesSlow: true,
    projectileSpeed: 0,
  },
  arco_composto: {
    id: 'arco_composto',
    name: 'Arco Composto',
    evolvedName: 'Arco Tático da Tormenta',
    category: 'Precisão',
    rangeClass: 'Longa',
    element: 'energia',
    circleTier: 1,
    description:
      'Dispara flechas táticas velozes e precisas com alta cadência e penetração limpa.',
    specialText:
      'Longo alcance ágil · Perfuração · Nv.3+: disparo duplo · Nv.5+: flechas magnetizadas.',
    levelSteps: [
      '1/6: Dispara flecha rápida de longo alcance que perfura 2 alvos.',
      '2/6: +24% dano e velocidade de flecha +20%.',
      '3/6: Dispara 2 flechas em leque estreito.',
      '4/6: Perfuração sobe para 4 inimigos com crítico extra.',
      '5/6: Flechas adquirem leve rastreamento energético.',
      '6/6: Salva veloz de 3 flechas perfurantes de alta precisão.',
    ],
    attackType: 'compound_arrow',
    accentColor: '#38bdf8',
    unlockCost: 0,
    maxLevel: 6,
    upgradeBaseCost: 26,
    upgradeCostMult: 1.56,
    baseDamage: 23,
    baseCooldown: 0.78,
    baseRange: 440,
    baseProjectiles: 1,
    baseCritChance: 0.18,
    basePierce: 2,
    baseRicochet: 0,
    baseHoming: 0,
    projectileSpeed: 590,
  },
  besta: {
    id: 'besta',
    name: 'Besta',
    evolvedName: 'Balestra do Caçador Sombrio',
    category: 'Precisão',
    rangeClass: 'Longa',
    element: 'morte',
    circleTier: 2,
    description:
      'Lança virotes pesados de altíssimo poder de perfuração capazes de cravar linhas inteiras de monstros.',
    specialText:
      'Virote pesado perfurante · Sangramento · Nv.3+: virote duplo · Nv.5+: alto dano crítico.',
    levelSteps: [
      '1/6: Dispara virote pesado que atravessa até 5 alvos e causa sangramento.',
      '2/6: +26% dano perfurante e recarga mais rápida.',
      '3/6: Dispara 2 virotes paralelos com forte recuo.',
      '4/6: Perfuração ampliada para 8 inimigos.',
      '5/6: Virotes críticos detonam em lascas sombrias.',
      '6/6: Salva de 3 virotes massivos com perfuração extrema.',
    ],
    attackType: 'crossbow_bolt',
    accentColor: '#94a3b8',
    unlockCost: 45,
    maxLevel: 6,
    upgradeBaseCost: 30,
    upgradeCostMult: 1.6,
    baseDamage: 32,
    baseCooldown: 1.12,
    baseRange: 460,
    baseProjectiles: 1,
    baseCritChance: 0.22,
    basePierce: 5,
    baseRicochet: 0,
    baseHoming: 0,
    appliesBleed: true,
    projectileSpeed: 640,
  },
  revolver_tatico: {
    id: 'revolver_tatico',
    name: 'Revólver',
    evolvedName: 'Seis Tiros do Limiar',
    category: 'Arma de Fogo',
    rangeClass: 'Longa',
    element: 'energia',
    circleTier: 1,
    description:
      'Arma de fogo rápida e precisa que dispara rajadas cadenciadas com alta chance crítica.',
    specialText:
      'Balística veloz · Rajadas rápidas · Nv.3+: disparo duplo · Nv.5+: 6º tiro perfurante explosivo.',
    levelSteps: [
      '1/6: Disparos balísticos velozes contra o alvo mais próximo.',
      '2/6: Cadência +18% e dano balístico +24%.',
      '3/6: Dispara 2 projéteis rápidos em sequência.',
      '4/6: Chance crítica elevada e perfuração dupla.',
      '5/6: Rajada tripla com ricochete balístico.',
      '6/6: Tambor completo com alto impacto crítico.',
    ],
    attackType: 'tactical_revolver',
    accentColor: '#60a5fa',
    unlockCost: 0,
    maxLevel: 6,
    upgradeBaseCost: 26,
    upgradeCostMult: 1.56,
    baseDamage: 21,
    baseCooldown: 0.52,
    baseRange: 410,
    baseProjectiles: 1,
    baseCritChance: 0.22,
    basePierce: 1,
    baseRicochet: 0,
    baseHoming: 0,
    projectileSpeed: 670,
  },
  espingarda: {
    id: 'espingarda',
    name: 'Espingarda',
    evolvedName: 'Escopeta do Julgamento',
    category: 'Arma de Fogo',
    rangeClass: 'Curta',
    element: 'sangue',
    circleTier: 1,
    description:
      'Dispara um cone fechado de múltiplos bagos pesados com impacto devastador à curta distância.',
    specialText:
      'Cone balístico denso · Empurrão forte · Nv.3+: sangramento · Nv.5+: 9 bagos perfurantes.',
    levelSteps: [
      '1/6: Dispara 5 bagos pesados em cone frontal.',
      '2/6: +2 bagos e dano à queima-roupa +24%.',
      '3/6: Bagos aplicam sangramento e forte recuo.',
      '4/6: Recarga 18% menor e maior alcance do cone.',
      '5/6: 9 bagos perfurantes que varrem grupos próximos.',
      '6/6: Cano duplo com 11 bagos de impacto massivo.',
    ],
    attackType: 'shotgun_blast',
    accentColor: '#fb7185',
    unlockCost: 35,
    maxLevel: 6,
    upgradeBaseCost: 28,
    upgradeCostMult: 1.58,
    baseDamage: 12,
    baseCooldown: 0.96,
    baseRange: 230,
    baseProjectiles: 5,
    baseCritChance: 0.15,
    basePierce: 1,
    baseRicochet: 0,
    baseHoming: 0,
    appliesBleed: true,
    projectileSpeed: 540,
  },
  fuzil_precisao: {
    id: 'fuzil_precisao',
    name: 'Fuzil de Precisão',
    evolvedName: 'Fuzil do Olho Dourado',
    category: 'Arma de Fogo',
    rangeClass: 'Longa',
    element: 'conhecimento',
    circleTier: 3,
    description:
      'Mira automaticamente no alvo mais perigoso ou distante e dispara balas de calibre extremo com perfuração linear.',
    specialText:
      'Prioriza elites/bosses · Altíssimo crítico · Nv.3+: perfura 6 alvos · Nv.5+: ruptura dourada.',
    levelSteps: [
      '1/6: Tiro perfurante de longo alcance priorizando alvos fortes.',
      '2/6: +28% dano de precisão e +8% chance crítica.',
      '3/6: Bala atravessa até 6 inimigos em linha reta.',
      '4/6: Dispara 2 projéteis perfurantes em cadência fechada.',
      '5/6: Acertos críticos aplicam Vulnerabilidade no alvo.',
      '6/6: Calibre supremo com dano massivo e perfuração de 10 alvos.',
    ],
    attackType: 'sniper_shot',
    accentColor: '#facc15',
    unlockCost: 75,
    maxLevel: 6,
    upgradeBaseCost: 34,
    upgradeCostMult: 1.64,
    baseDamage: 52,
    baseCooldown: 1.45,
    baseRange: 560,
    baseProjectiles: 1,
    baseCritChance: 0.32,
    basePierce: 4,
    baseRicochet: 0,
    baseHoming: 0,
    projectileSpeed: 840,
  },
  lanca_chamas: {
    id: 'lanca_chamas',
    name: 'Lança-Chamas',
    evolvedName: 'Sopro do Purgatório',
    category: 'Pesado',
    rangeClass: 'Curta',
    element: 'sangue',
    circleTier: 3,
    description:
      'Projeta um jato contínuo de chamas frontais que incendeia hordas e deixa brasas ardentes no solo.',
    specialText:
      'Fluxo contínuo de fogo · Queimadura acumulativa · Nv.3+: leque amplo · Nv.5+: poças de fogo.',
    levelSteps: [
      '1/6: Emite jato contínuo de chamas que aplica Queimadura.',
      '2/6: Alcance e dano térmico +25%.',
      '3/6: Jato alarga para 3 línguas de fogo simultâneas.',
      '4/6: Queimadura mais intensa e recarga reduzida.',
      '5/6: Chamas deixam focos incendiários no chão.',
      '6/6: Inferno frontal contínuo de altíssima pressão.',
    ],
    attackType: 'flamethrower',
    accentColor: '#f97316',
    unlockCost: 85,
    maxLevel: 6,
    upgradeBaseCost: 35,
    upgradeCostMult: 1.65,
    baseDamage: 12,
    baseCooldown: 0.22,
    baseRange: 210,
    baseProjectiles: 2,
    baseCritChance: 0.1,
    basePierce: 5,
    baseRicochet: 0,
    baseHoming: 0,
    appliesBurn: true,
    projectileSpeed: 370,
  },
  bazuca: {
    id: 'bazuca',
    name: 'Bazuca',
    evolvedName: 'Lançador do Apocalipse',
    category: 'Pesado',
    rangeClass: 'Longa',
    element: 'energia',
    circleTier: 4,
    description:
      'Dispara foguetes pesados de alta velocidade que detonam em grandes explosões de área e chamas.',
    specialText:
      'Explosão colossal · Queimadura em área · Nv.3+: raio ampliado · Nv.5+: salva dupla de foguetes.',
    levelSteps: [
      '1/6: Dispara 1 foguete pesado com grande explosão em área.',
      '2/6: Raio explosivo +22% e +26% dano de detonação.',
      '3/6: Explosões aplicam Queimadura e forte empurrão.',
      '4/6: Recarga 18% menor e velocidade de foguete ampliada.',
      '5/6: Dispara 2 foguetes em leque explosivo.',
      '6/6: Barragem de 3 foguetes de altíssimo poder destrutivo.',
    ],
    attackType: 'rocket_launcher',
    accentColor: '#fb923c',
    unlockCost: 115,
    maxLevel: 6,
    upgradeBaseCost: 38,
    upgradeCostMult: 1.68,
    baseDamage: 46,
    baseCooldown: 1.75,
    baseRange: 470,
    baseProjectiles: 1,
    baseCritChance: 0.14,
    basePierce: 1,
    baseRicochet: 0,
    baseHoming: 0,
    appliesBurn: true,
    projectileSpeed: 470,
  },

  // ==========================================================================
  // 8 ARMAS DA EXPANSÃO ANTERIOR (Preservadas 100%)
  // ==========================================================================
  spectral_blade: {
    id: 'spectral_blade',
    name: 'Lâmina Espectral',
    evolvedName: 'Valsa das Mil Lâminas',
    category: 'Corte',
    rangeClass: 'Média',
    element: 'morte',
    circleTier: 2,
    description:
      'Espada flutuante autônoma que persegue inimigos próximos e executa cortes espectrais automáticos.',
    specialText:
      'Entidade autônoma · Corte em arco · Nv.3+: estocada dupla · Nv.5+: 2 lâminas espectrais.',
    levelSteps: [
      '1/6: Invoca 1 espada flutuante que persegue e corta inimigos próximos.',
      '2/6: +28% dano de corte e deslocamento 22% mais rápido entre alvos.',
      '3/6: Cortes executam combo duplo com sangramento espectral.',
      '4/6: Alcance de corte +30% e recarga reduzida entre golpes.',
      '5/6: Invoca uma 2ª Lâmina Espectral independente em campo.',
      '6/6: Cortes críticos geram ondas fantasmagóricas perfurantes.',
    ],
    attackType: 'spectral_slash',
    accentColor: '#38bdf8',
    unlockCost: 0,
    maxLevel: 6,
    upgradeBaseCost: 30,
    upgradeCostMult: 1.6,
    baseDamage: 22,
    baseCooldown: 0.72,
    baseRange: 250,
    baseProjectiles: 1,
    baseCritChance: 0.14,
    basePierce: 3,
    baseRicochet: 0,
    baseHoming: 0,
    appliesBleed: true,
    projectileSpeed: 280,
  },
  runic_revolver: {
    id: 'runic_revolver',
    name: 'Revólver Rúnico',
    evolvedName: 'Tambor do Julgamento Rúnico',
    category: 'Precisão',
    rangeClass: 'Longa',
    element: 'energia',
    circleTier: 2,
    description:
      'Dispara balas rúnicas de altíssima velocidade com ricochete automático entre inimigos.',
    specialText:
      'Disparos velozes · Ricochete rúnico · Nv.3+: rajada dupla · Nv.5+: +2 ricochetes e crítico letal.',
    levelSteps: [
      '1/6: Dispara projéteis rúnicos velozes com 1 ricochete.',
      '2/6: Cadência +18% e velocidade de projétil ampliada.',
      '3/6: Dispara em rajada dupla com chance crítica elevada.',
      '4/6: +2 ricochetes e bônus de dano por ricochete.',
      '5/6: Dispara 3 balas rúnicas por salva que perfuram após ricochetear.',
      '6/6: O último projétil de cada salva detona em selo rúnico.',
    ],
    attackType: 'ricochet',
    accentColor: '#f59e0b',
    unlockCost: 35,
    maxLevel: 6,
    upgradeBaseCost: 30,
    upgradeCostMult: 1.6,
    baseDamage: 19,
    baseCooldown: 0.62,
    baseRange: 390,
    baseProjectiles: 1,
    baseCritChance: 0.18,
    basePierce: 1,
    baseRicochet: 1,
    baseHoming: 0,
    projectileSpeed: 540,
  },
  orbital_crystals: {
    id: 'orbital_crystals',
    name: 'Cristais Orbitais',
    evolvedName: 'Coroa Prismática do Abismo',
    category: 'Orbital',
    rangeClass: 'Curta',
    element: 'conhecimento',
    circleTier: 2,
    description:
      'Cristais arcanos orbitam ao redor da Sentinela, causando dano contínuo por contato e repelindo ameaças.',
    specialText:
      'Órbita contínua · Nv.3+: pulso gélido de lentidão · Nv.5+: 5 cristais em dupla órbita.',
    levelSteps: [
      '1/6: 2 cristais orbitam a Sentinela causando dano por contato.',
      '2/6: +1 cristal orbital e velocidade angular +20%.',
      '3/6: Impactos dos cristais aplicam lentidão cristalina.',
      '4/6: +1 cristal e raio orbital expandido em 25%.',
      '5/6: 5 cristais ativos com pulsos de estilhaço ao colidir.',
      '6/6: 6 cristais em rotação intensa de alta penetração.',
    ],
    attackType: 'orbital',
    accentColor: '#22d3ee',
    unlockCost: 45,
    maxLevel: 6,
    upgradeBaseCost: 32,
    upgradeCostMult: 1.62,
    baseDamage: 17,
    baseCooldown: 0.35,
    baseRange: 72,
    baseProjectiles: 2,
    baseCritChance: 0.1,
    basePierce: 99,
    baseRicochet: 0,
    baseHoming: 0,
    appliesSlow: true,
    projectileSpeed: 220,
  },
  auto_turret: {
    id: 'auto_turret',
    name: 'Torreta Automática',
    evolvedName: 'Bastião Sentinela Ômega',
    category: 'Construto',
    rangeClass: 'Longa',
    element: 'energia',
    circleTier: 2,
    description:
      'Instala uma torreta tecnomântica fixa no campo de batalha que rastreia e dispara contra inimigos.',
    specialText:
      'Construto autônomo · Nv.3+: rajadas duplas · Nv.5+: até 2 torretas simultâneas.',
    levelSteps: [
      '1/6: Instala 1 torreta automática que dispara dardos de energia.',
      '2/6: Vida útil da torreta +3s e cadência de disparo +20%.',
      '3/6: Torreta dispara rajadas duplas com projéteis perfurantes.',
      '4/6: Alcance de rastreio +30% e dano balístico +32%.',
      '5/6: Permite manter até 2 torretas ativas simultaneamente.',
      '6/6: Rajadas triplas de alta precisão com recarga acelerada.',
    ],
    attackType: 'turret',
    accentColor: '#34d399',
    unlockCost: 60,
    maxLevel: 6,
    upgradeBaseCost: 34,
    upgradeCostMult: 1.65,
    baseDamage: 15,
    baseCooldown: 4.4,
    baseRange: 310,
    baseProjectiles: 1,
    baseCritChance: 0.1,
    basePierce: 1,
    baseRicochet: 0,
    baseHoming: 0,
    projectileSpeed: 460,
  },
  void_scythe: {
    id: 'void_scythe',
    name: 'Foice do Vazio',
    evolvedName: 'Ceifadora do Eclipse',
    category: 'Corte',
    rangeClass: 'Média',
    element: 'morte',
    circleTier: 3,
    description:
      'Desfere cortes amplos em arco crescente que atravessam múltiplos inimigos e retornam em giro.',
    specialText:
      'Corte amplo perfurante · Sangramento · Nv.3+: retorno bumerangue · Nv.5+: 3 foices crescentes.',
    levelSteps: [
      '1/6: Lança corte amplo em arco que atravessa até 4 inimigos.',
      '2/6: Área do corte +22% e dano cortante +25%.',
      '3/6: Foices giram e retornam até você atingindo na ida e volta.',
      '4/6: Aplica sangramento profundo e perfura +3 alvos.',
      '5/6: Dispara leque duplo de foices crescentes.',
      '6/6: 3 foices amplas de longo alcance com alto dano crítico.',
    ],
    attackType: 'boomerang_cleave',
    accentColor: '#94a3b8',
    unlockCost: 40,
    maxLevel: 6,
    upgradeBaseCost: 30,
    upgradeCostMult: 1.6,
    baseDamage: 26,
    baseCooldown: 1.25,
    baseRange: 275,
    baseProjectiles: 1,
    baseCritChance: 0.14,
    basePierce: 4,
    baseRicochet: 0,
    baseHoming: 0,
    appliesBleed: true,
    projectileSpeed: 330,
  },
  rupture_bow: {
    id: 'rupture_bow',
    name: 'Arco de Ruptura',
    evolvedName: 'Arco da Fenda Celestial',
    category: 'Precisão',
    rangeClass: 'Longa',
    element: 'medo',
    circleTier: 3,
    description:
      'Dispara flechas de energia hipervelozes capazes de atravessar fileiras inteiras de monstros.',
    specialText:
      'Alta velocidade · Perfuração extrema · Nv.3+: flecha dupla · Nv.5+: penetração massiva.',
    levelSteps: [
      '1/6: Dispara flecha de energia veloz que perfura 4 inimigos.',
      '2/6: Velocidade de disparo +20% e dano perfurante +28%.',
      '3/6: Dispara 2 flechas paralelas com bônus crítico.',
      '4/6: Perfuração ampliada para 8 alvos e alcance +25%.',
      '5/6: Flechas causam ruptura explosiva ao atravessar alvos críticos.',
      '6/6: Salva de 3 flechas de ruptura atravessando até 12 inimigos.',
    ],
    attackType: 'pierce_arrow',
    accentColor: '#f8fafc',
    unlockCost: 55,
    maxLevel: 6,
    upgradeBaseCost: 32,
    upgradeCostMult: 1.62,
    baseDamage: 28,
    baseCooldown: 1.05,
    baseRange: 470,
    baseProjectiles: 1,
    baseCritChance: 0.2,
    basePierce: 4,
    baseRicochet: 0,
    baseHoming: 0,
    projectileSpeed: 620,
  },
  wandering_grimoire: {
    id: 'wandering_grimoire',
    name: 'Grimório Errante',
    evolvedName: 'Códice dos Astrônomos Sombrios',
    category: 'Arcano',
    rangeClass: 'Longa',
    element: 'conhecimento',
    circleTier: 3,
    description:
      'Livro arcano flutuante que orbita a Sentinela e conjura páginas mágicas teleguiadas.',
    specialText:
      'Teleguiado · Conjuração autônoma · Nv.3+: 3 páginas · Nv.5+: 2 grimórios flutuantes.',
    levelSteps: [
      '1/6: Grimório flutuante dispara 2 páginas mágicas teleguiadas.',
      '2/6: Rastreamento +35% e dano arcano +24%.',
      '3/6: Conjura 3 páginas por salva com perfuração.',
      '4/6: Recarga reduzida e páginas aplicam lentidão etérea.',
      '5/6: Manifesta um 2º Grimório Errante orbitando você.',
      '6/6: Salva de 5 páginas teleguiadas com selo arcano explosivo.',
    ],
    attackType: 'grimoire_homing',
    accentColor: '#a78bfa',
    unlockCost: 65,
    maxLevel: 6,
    upgradeBaseCost: 34,
    upgradeCostMult: 1.65,
    baseDamage: 16,
    baseCooldown: 0.95,
    baseRange: 400,
    baseProjectiles: 2,
    baseCritChance: 0.12,
    basePierce: 1,
    baseRicochet: 0,
    baseHoming: 8,
    appliesSlow: true,
    projectileSpeed: 340,
  },
  seismic_hammer: {
    id: 'seismic_hammer',
    name: 'Martelo Sísmico',
    evolvedName: 'Marreta do Cataclismo',
    category: 'Impacto',
    rangeClass: 'Curta',
    element: 'sangue',
    circleTier: 3,
    description:
      'Desfere impactos pesados no solo que geram ondas sísmicas em área e empurram inimigos.',
    specialText:
      'Onda sísmica em área · Alto impacto · Nv.3+: duplo tremor · Nv.5+: fissura atordoante.',
    levelSteps: [
      '1/6: Golpe pesado gera 1 onda de choque sísmica ao redor do impacto.',
      '2/6: Raio do tremor +24% e dano sísmico +28%.',
      '3/6: Gera uma onda secundária retardada no solo.',
      '4/6: Empurrão ampliado e lentidão por tremor.',
      '5/6: Golpes críticos disparam fissuras em cruz na arena.',
      '6/6: Impacto colossal com raio massivo e onda tripla.',
    ],
    attackType: 'seismic_slam',
    accentColor: '#f97316',
    unlockCost: 70,
    maxLevel: 6,
    upgradeBaseCost: 35,
    upgradeCostMult: 1.65,
    baseDamage: 34,
    baseCooldown: 1.42,
    baseRange: 170,
    baseProjectiles: 1,
    baseCritChance: 0.14,
    basePierce: 99,
    baseRicochet: 0,
    baseHoming: 0,
    appliesSlow: true,
    projectileSpeed: 0,
  },

  // ==========================================================================
  // ARMAS CLÁSSICAS PRESERVADAS (Compatibilidade 100% com Arsenal & Saves)
  // ==========================================================================
  pulse_emitter: {
    id: 'pulse_emitter',
    name: 'Emissor Arcano',
    evolvedName: 'Canhão de Singularidade',
    category: 'Energia',
    rangeClass: 'Longa',
    element: 'energia',
    circleTier: 1,
    description:
      'Dispara projéteis de energia estabilizada no inimigo mais próximo com alta precisão.',
    specialText:
      'Equilíbrio versátil · Nv.3+: perfuração dupla · Nv.5+: salva múltipla contínua.',
    levelSteps: [
      '1/6: Dispara rajada arcana de precisão contra o alvo próximo.',
      '2/6: +24% dano e recarga mais ágil.',
      '3/6: +1 projétil paralelo e perfuração ampliada.',
      '4/6: Alcance e velocidade de projétil +20%.',
      '5/6: Dispara 3 projéteis com ricochete.',
      '6/6: Salva de 4 feixes arcanos perfurantes.',
    ],
    attackType: 'projectile',
    accentColor: '#38bdf8',
    unlockCost: 0,
    maxLevel: 6,
    upgradeBaseCost: 26,
    upgradeCostMult: 1.58,
    baseDamage: 18,
    baseCooldown: 0.56,
    baseRange: 360,
    baseProjectiles: 1,
    baseCritChance: 0.1,
    basePierce: 1,
    baseRicochet: 0,
    baseHoming: 0,
    projectileSpeed: 460,
  },
  crimson_scatter: {
    id: 'crimson_scatter',
    name: 'Escopeta Carmesim',
    evolvedName: 'Tormenta de Sangue',
    category: 'Impacto',
    rangeClass: 'Curta',
    element: 'sangue',
    circleTier: 2,
    description:
      'Lança um leque denso de estilhaços à curta distância com forte recuo.',
    specialText:
      'Cone amplo · Nv.3+: sangramento nos alvos · Nv.5+: leque massivo.',
    levelSteps: [
      '1/6: Dispara 4 estilhaços em cone à curta distância.',
      '2/6: +1 estilhaço e +22% dano de impacto.',
      '3/6: Estilhaços causam sangramento contínuo.',
      '4/6: +1 estilhaço e recarga 15% menor.',
      '5/6: Cone de 7 estilhaços com perfuração.',
      '6/6: Rajada devastadora de 8 estilhaços.',
    ],
    attackType: 'cone_burst',
    accentColor: '#f43f5e',
    unlockCost: 45,
    maxLevel: 6,
    upgradeBaseCost: 30,
    upgradeCostMult: 1.62,
    baseDamage: 13,
    baseCooldown: 0.88,
    baseRange: 215,
    baseProjectiles: 4,
    baseCritChance: 0.12,
    basePierce: 1,
    baseRicochet: 0,
    baseHoming: 0,
    appliesBleed: true,
    projectileSpeed: 410,
  },
  arc_tesla: {
    id: 'arc_tesla',
    name: 'Bobina do Relâmpago',
    evolvedName: 'Tempestade Voltaica',
    category: 'Elemental',
    rangeClass: 'Média',
    element: 'energia',
    circleTier: 2,
    description:
      'Descargas elétricas instantâneas que saltam em cadeia entre vários inimigos.',
    specialText:
      'Salto elétrico em cadeia · Nv.3+: desaceleração · Nv.5+: 7 saltos.',
    levelSteps: [
      '1/6: Descarga elétrica que salta entre 3 inimigos.',
      '2/6: +1 salto em cadeia e +24% dano voltaico.',
      '3/6: Descargas aplicam choque e lentidão elétrica.',
      '4/6: Alcance de salto +25% e recarga menor.',
      '5/6: 6 saltos simultâneos de alta voltagem.',
      '6/6: 8 saltos com pico crítico elevado.',
    ],
    attackType: 'chain_lightning',
    accentColor: '#22d3ee',
    unlockCost: 70,
    maxLevel: 6,
    upgradeBaseCost: 32,
    upgradeCostMult: 1.62,
    baseDamage: 20,
    baseCooldown: 1.02,
    baseRange: 300,
    baseProjectiles: 3,
    baseCritChance: 0.14,
    basePierce: 1,
    baseRicochet: 0,
    baseHoming: 0,
    appliesSlow: true,
    appliesShock: true,
    projectileSpeed: 0,
  },
  abyssal_mortar: {
    id: 'abyssal_mortar',
    name: 'Morteiro Abissal',
    evolvedName: 'Cataclismo do Vazio',
    category: 'Impacto',
    rangeClass: 'Longa',
    element: 'morte',
    circleTier: 3,
    description:
      'Lança cargas instáveis de energia que detonam em explosões de área.',
    specialText:
      'Explosão em área · Nv.3+: raio ampliado · Nv.5+: bombardeio duplo.',
    levelSteps: [
      '1/6: Dispara carga explosiva contra agrupamentos.',
      '2/6: Raio de explosão +22% e +24% dano.',
      '3/6: Detonações aplicam lentidão abissal.',
      '4/6: Recarga 18% menor e maior impacto.',
      '5/6: Dispara 2 cargas explosivas por salva.',
      '6/6: Bombardeio amplo de 3 cargas devastadoras.',
    ],
    attackType: 'explosive_mortar',
    accentColor: '#94a3b8',
    unlockCost: 95,
    maxLevel: 6,
    upgradeBaseCost: 35,
    upgradeCostMult: 1.65,
    baseDamage: 30,
    baseCooldown: 1.48,
    baseRange: 380,
    baseProjectiles: 1,
    baseCritChance: 0.12,
    basePierce: 1,
    baseRicochet: 0,
    baseHoming: 0,
    appliesSlow: true,
    projectileSpeed: 295,
  },
  orbital_glaives: {
    id: 'orbital_glaives',
    name: 'Discos Orbitais',
    evolvedName: 'Coroa dos Astros Cortantes',
    category: 'Orbital',
    rangeClass: 'Curta',
    element: 'conhecimento',
    circleTier: 2,
    description:
      'Lâminas tecnológicas giram continuamente ao redor da Sentinela, cortando quem se aproximar.',
    specialText:
      'Proteção orbital permanente · Nv.3+: 3 discos · Nv.5+: 5 discos com sangramento.',
    levelSteps: [
      '1/6: 2 discos giram em volta da Sentinela.',
      '2/6: +25% dano orbital e giro acelerado.',
      '3/6: +1 disco orbital em órbita expandida.',
      '4/6: Discos aplicam sangramento ao contato.',
      '5/6: 5 discos em rotação veloz.',
      '6/6: 6 discos de defesa absoluta.',
    ],
    attackType: 'orbital',
    accentColor: '#2dd4bf',
    unlockCost: 85,
    maxLevel: 6,
    upgradeBaseCost: 34,
    upgradeCostMult: 1.62,
    baseDamage: 18,
    baseCooldown: 0.4,
    baseRange: 64,
    baseProjectiles: 2,
    baseCritChance: 0.12,
    basePierce: 99,
    baseRicochet: 0,
    baseHoming: 0,
    appliesBleed: true,
    projectileSpeed: 200,
  },
  ricochet_chakram: {
    id: 'ricochet_chakram',
    name: 'Chakram Ricochete',
    evolvedName: 'Roda Infinita do Limiar',
    category: 'Corte',
    rangeClass: 'Média',
    element: 'sangue',
    circleTier: 2,
    description:
      'Discos cortantes que ricocheteiam entre inimigos próximos mantendo o ritmo da caçada.',
    specialText:
      'Ricochete múltiplo · Nv.3+: +2 ricochetes · Nv.5+: 2 chakrams.',
    levelSteps: [
      '1/6: Dispara 1 chakram com 3 ricochetes.',
      '2/6: +24% dano e maior velocidade de voo.',
      '3/6: +2 ricochetes adicionais por disco.',
      '4/6: Chakrams causam sangramento.',
      '5/6: Dispara 2 chakrams simultaneamente.',
      '6/6: 3 chakrams com 7 ricochetes.',
    ],
    attackType: 'ricochet',
    accentColor: '#fb7185',
    unlockCost: 110,
    maxLevel: 6,
    upgradeBaseCost: 35,
    upgradeCostMult: 1.65,
    baseDamage: 21,
    baseCooldown: 0.9,
    baseRange: 340,
    baseProjectiles: 1,
    baseCritChance: 0.15,
    basePierce: 1,
    baseRicochet: 3,
    baseHoming: 0,
    appliesBleed: true,
    projectileSpeed: 400,
  },
  homing_lancet: {
    id: 'homing_lancet',
    name: 'Agulha Teleguiada',
    evolvedName: 'Constelação Perfurante',
    category: 'Precisão',
    rangeClass: 'Longa',
    element: 'medo',
    circleTier: 3,
    description:
      'Lança dardos de energia com rastreamento inteligente que perseguem alvos velozes.',
    specialText:
      'Rastreamento teleguiado · Nv.3+: 3 agulhas · Nv.5+: perfuração dupla.',
    levelSteps: [
      '1/6: Dispara 2 dardos teleguiados de alta precisão.',
      '2/6: +24% dano e curva de rastreamento mais fechada.',
      '3/6: +1 dardo teleguiado por salva.',
      '4/6: Perfuração adicional e recarga menor.',
      '5/6: 4 dardos com alto dano crítico.',
      '6/6: Salva de 5 agulhas velozes.',
    ],
    attackType: 'homing',
    accentColor: '#f8fafc',
    unlockCost: 120,
    maxLevel: 6,
    upgradeBaseCost: 36,
    upgradeCostMult: 1.66,
    baseDamage: 16,
    baseCooldown: 0.78,
    baseRange: 420,
    baseProjectiles: 2,
    baseCritChance: 0.14,
    basePierce: 1,
    baseRicochet: 0,
    baseHoming: 9,
    projectileSpeed: 390,
  },
};

export const ALL_WEAPON_IDS: WeaponId[] = Object.keys(WEAPON_CATALOG) as WeaponId[];

export function getWeaponUpgradeCost(def: WeaponDef, currentLevel: number): number {
  return Math.round(def.upgradeBaseCost * Math.pow(def.upgradeCostMult, currentLevel - 1));
}

export function getEquipSlotUnlockCost(currentSlots: number): number {
  if (currentSlots === 2) return 75;
  if (currentSlots === 3) return 165;
  return 9999;
}

export function computeWeaponStats(
  id: WeaponId,
  permanentLevel: number
): WeaponComputedStats {
  return computeInRunWeaponStats(id, 1, permanentLevel, false);
}

const WEAPON_CIRCLE_DMG_SURGE: Record<CircleTier, number> = {
  1: 1.0,
  2: 1.2,
  3: 1.44,
  4: 1.75,
};

const WEAPON_CIRCLE_CD_SURGE: Record<CircleTier, number> = {
  1: 1.0,
  2: 0.92,
  3: 0.84,
  4: 0.75,
};

const WEAPON_CIRCLE_RANGE_SURGE: Record<CircleTier, number> = {
  1: 1.0,
  2: 1.1,
  3: 1.22,
  4: 1.35,
};

export function computeInRunWeaponStats(
  id: WeaponId,
  inRunLevel: number,
  permanentLevel = 1,
  ascended = false
): WeaponComputedStats {
  const def = WEAPON_CATALOG[id];
  const runLv = Math.max(1, Math.min(6, inRunLevel));
  const circleTier = getCircleTierForLevel(runLv, ascended);
  const permBonusMult = 1 + Math.max(0, permanentLevel - 1) * 0.08;
  const permCooldownMult = Math.pow(0.97, Math.max(0, permanentLevel - 1));

  const runDmgMult =
    (1 + (runLv - 1) * 0.14) *
    WEAPON_CIRCLE_DMG_SURGE[circleTier] *
    (ascended ? 1.32 : 1) *
    permBonusMult;
  const runCdMult =
    Math.pow(0.95, runLv - 1) *
    WEAPON_CIRCLE_CD_SURGE[circleTier] *
    (ascended ? 0.84 : 1) *
    permCooldownMult;

  let projectiles = def.baseProjectiles;
  let pierce = def.basePierce;
  let ricochet = def.baseRicochet;
  let homing = def.baseHoming;
  let range = Math.round(
    def.baseRange *
      (1 + (runLv - 1) * 0.03) *
      WEAPON_CIRCLE_RANGE_SURGE[circleTier] *
      (ascended ? 1.1 : 1)
  );
  let aoeRadius =
    def.attackType === 'seismic_slam'
      ? 115
      : def.attackType === 'explosive_mortar'
        ? 68
        : def.attackType === 'rocket_launcher'
          ? 92
          : def.attackType === 'heavy_smash'
            ? 105
            : 0;
  let attackCount = 1;

  switch (id) {
    case 'katana': {
      projectiles = runLv >= 5 ? 1 : 0; // wave projectiles emitted on slash at lv5+
      if (ascended) projectiles = 2;
      attackCount = runLv >= 6 ? 3 : runLv >= 3 ? 2 : 1;
      if (ascended) attackCount = 4;
      pierce = 6 + runLv * 2;
      break;
    }
    case 'motosserra': {
      projectiles = 1;
      range = Math.round(96 * (1 + (runLv >= 3 ? 0.25 : 0) + (runLv - 1) * 0.06) * (ascended ? 1.3 : 1));
      attackCount = runLv >= 5 ? 2 : 1;
      if (ascended) attackCount = 3;
      break;
    }
    case 'marreta': {
      aoeRadius = Math.round(105 * (1 + (runLv - 1) * 0.09) * (ascended ? 1.32 : 1));
      attackCount = runLv >= 5 ? 2 : 1;
      if (ascended) attackCount = 3;
      break;
    }
    case 'arco_composto': {
      projectiles = runLv >= 6 ? 3 : runLv >= 3 ? 2 : 1;
      if (ascended) projectiles = 4;
      pierce = 2 + (runLv >= 4 ? 2 : 0) + (ascended ? 3 : 0);
      homing = runLv >= 5 ? 3 : 0;
      if (ascended) homing = 6;
      break;
    }
    case 'besta': {
      projectiles = runLv >= 6 ? 3 : runLv >= 3 ? 2 : 1;
      if (ascended) projectiles = 4;
      pierce = 5 + (runLv >= 4 ? 3 : 0) + (ascended ? 6 : 0);
      break;
    }
    case 'revolver_tatico': {
      projectiles = runLv >= 5 ? 3 : runLv >= 3 ? 2 : 1;
      if (ascended) projectiles = 4;
      pierce = runLv >= 4 ? 2 : 1;
      ricochet = runLv >= 5 ? 1 : 0;
      if (ascended) {
        pierce = 3;
        ricochet = 2;
      }
      break;
    }
    case 'espingarda': {
      projectiles =
        5 +
        (runLv >= 2 ? 2 : 0) +
        (runLv >= 5 ? 2 : 0) +
        (runLv >= 6 ? 2 : 0) +
        (ascended ? 3 : 0);
      pierce = runLv >= 5 ? 2 : 1;
      if (ascended) pierce = 3;
      break;
    }
    case 'fuzil_precisao': {
      projectiles = runLv >= 4 ? 2 : 1;
      if (ascended) projectiles = 3;
      pierce = 4 + (runLv >= 3 ? 2 : 0) + (runLv >= 6 ? 4 : 0) + (ascended ? 6 : 0);
      break;
    }
    case 'lanca_chamas': {
      projectiles = runLv >= 3 ? 3 : 2;
      if (ascended) projectiles = 5;
      pierce = 5 + runLv;
      break;
    }
    case 'bazuca': {
      projectiles = runLv >= 6 ? 3 : runLv >= 5 ? 2 : 1;
      if (ascended) projectiles = 4;
      aoeRadius = Math.round(92 * (1 + (runLv - 1) * 0.1) * (ascended ? 1.35 : 1));
      break;
    }
    case 'spectral_blade': {
      projectiles = runLv >= 5 ? 2 : 1;
      if (ascended) projectiles = 3;
      attackCount = runLv >= 3 ? 2 : 1;
      if (ascended) attackCount = 3;
      pierce = 3 + runLv;
      break;
    }
    case 'runic_revolver': {
      projectiles = runLv >= 5 ? 3 : runLv >= 3 ? 2 : 1;
      if (ascended) projectiles = 5;
      ricochet = def.baseRicochet + (runLv >= 4 ? 2 : 0) + (runLv >= 6 ? 1 : 0) + (ascended ? 2 : 0);
      pierce = runLv >= 5 ? 2 : 1;
      if (ascended) pierce = 3;
      break;
    }
    case 'orbital_crystals': {
      projectiles = 2 + (runLv >= 2 ? 1 : 0) + (runLv >= 4 ? 1 : 0) + (runLv >= 5 ? 1 : 0) + (runLv >= 6 ? 1 : 0);
      if (ascended) projectiles += 2;
      range = Math.round(72 + (runLv - 1) * 7 + (ascended ? 24 : 0));
      break;
    }
    case 'auto_turret': {
      projectiles = runLv >= 5 ? 2 : 1;
      if (ascended) projectiles = 3;
      attackCount = runLv >= 6 ? 3 : runLv >= 3 ? 2 : 1;
      if (ascended) attackCount = 4;
      pierce = runLv >= 3 ? 2 : 1;
      if (ascended) pierce = 3;
      break;
    }
    case 'void_scythe': {
      projectiles = runLv >= 6 ? 3 : runLv >= 5 ? 2 : 1;
      if (ascended) projectiles = 4;
      pierce = 4 + (runLv >= 4 ? 3 : 0) + (ascended ? 6 : 0);
      break;
    }
    case 'rupture_bow': {
      projectiles = runLv >= 6 ? 3 : runLv >= 3 ? 2 : 1;
      if (ascended) projectiles = 4;
      pierce = 4 + (runLv >= 4 ? 4 : 0) + (runLv >= 6 ? 4 : 0) + (ascended ? 8 : 0);
      break;
    }
    case 'wandering_grimoire': {
      projectiles = 2 + (runLv >= 3 ? 1 : 0) + (runLv >= 5 ? 1 : 0) + (runLv >= 6 ? 1 : 0);
      if (ascended) projectiles += 3;
      attackCount = runLv >= 5 ? 2 : 1;
      if (ascended) attackCount = 3;
      pierce = runLv >= 3 ? 2 : 1;
      homing = def.baseHoming + (runLv >= 2 ? 3 : 0) + (ascended ? 4 : 0);
      break;
    }
    case 'seismic_hammer': {
      aoeRadius = Math.round(115 * (1 + (runLv - 1) * 0.12) * (ascended ? 1.32 : 1));
      attackCount = runLv >= 6 ? 3 : runLv >= 3 ? 2 : 1;
      if (ascended) attackCount = 4;
      break;
    }
    case 'pulse_emitter': {
      projectiles = 1 + (runLv >= 3 ? 1 : 0) + (runLv >= 5 ? 1 : 0) + (runLv >= 6 ? 1 : 0) + (ascended ? 2 : 0);
      pierce = 1 + (runLv >= 3 ? 1 : 0) + (ascended ? 2 : 0);
      ricochet = runLv >= 5 ? 1 : 0;
      if (ascended) ricochet += 2;
      break;
    }
    case 'crimson_scatter': {
      projectiles = 4 + (runLv >= 2 ? 1 : 0) + (runLv >= 4 ? 1 : 0) + (runLv >= 5 ? 1 : 0) + (runLv >= 6 ? 1 : 0) + (ascended ? 3 : 0);
      pierce = runLv >= 5 ? 2 : 1;
      break;
    }
    case 'arc_tesla': {
      projectiles = 3 + (runLv >= 2 ? 1 : 0) + (runLv >= 5 ? 2 : 0) + (runLv >= 6 ? 2 : 0) + (ascended ? 4 : 0);
      break;
    }
    case 'abyssal_mortar': {
      projectiles = runLv >= 6 ? 3 : runLv >= 5 ? 2 : 1;
      if (ascended) projectiles = 4;
      aoeRadius = Math.round(68 * (1 + (runLv - 1) * 0.1) * (ascended ? 1.35 : 1));
      break;
    }
    case 'orbital_glaives': {
      projectiles = 2 + (runLv >= 3 ? 1 : 0) + (runLv >= 5 ? 2 : 0) + (runLv >= 6 ? 1 : 0) + (ascended ? 2 : 0);
      range = Math.round(64 + (runLv - 1) * 6 + (ascended ? 22 : 0));
      break;
    }
    case 'ricochet_chakram': {
      projectiles = runLv >= 6 ? 3 : runLv >= 5 ? 2 : 1;
      if (ascended) projectiles = 4;
      ricochet = 3 + (runLv >= 3 ? 2 : 0) + (runLv >= 6 ? 2 : 0) + (ascended ? 3 : 0);
      break;
    }
    case 'homing_lancet': {
      projectiles = 2 + (runLv >= 3 ? 1 : 0) + (runLv >= 5 ? 1 : 0) + (runLv >= 6 ? 1 : 0) + (ascended ? 3 : 0);
      pierce = runLv >= 4 ? 2 : 1;
      if (ascended) pierce = 3;
      break;
    }
  }

  return {
    damage: Math.round(def.baseDamage * runDmgMult),
    cooldown: Math.max(0.18, Number((def.baseCooldown * runCdMult).toFixed(2))),
    range,
    projectiles,
    critChance: Math.min(
      0.75,
      def.baseCritChance + (runLv - 1) * 0.025 + (ascended ? 0.1 : 0)
    ),
    pierce,
    ricochet,
    homing,
    aoeRadius,
    attackCount,
    isEvolved: runLv >= 5 || ascended,
    circleTier,
  };
}
