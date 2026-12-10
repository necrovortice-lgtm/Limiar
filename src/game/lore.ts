import type { RegionId, SaveData } from './progressionTypes';

export interface LoreEntry {
  id: string;
  title: string;
  category: 'Mundo' | 'Região' | 'Guardião' | 'Arquivo';
  unlockHint: string;
  accentColor: string;
  content: string;
}

export const LORE_CATALOG: LoreEntry[] = [
  {
    id: 'lore_limiar_origem',
    title: 'A Fratura do Limiar',
    category: 'Mundo',
    unlockHint: 'Desbloqueado desde o início.',
    accentColor: '#38bdf8',
    content:
      'Quando os Reatores de Éter colapsaram sob a Cidade-Citadela, a fronteira entre a tecnologia arcana e o plano abissal se rompeu. O espaço restante foi batizado de Limiar: um arquipélago de arenas que se reescrevem a cada ciclo.',
  },
  {
    id: 'lore_ruinas',
    title: 'Crônicas das Ruínas Esquecidas',
    category: 'Região',
    unlockHint: 'Explore as Ruínas Esquecidas ou fale com Orin.',
    accentColor: '#22d3ee',
    content:
      'Outrora o pátio central da Ordem dos Sentinelas. Seus obeliscos ainda armazenam ecos de energia azulada, mas agora atraem enxames de Rastejadores e Drones órfãos sem comando central.',
  },
  {
    id: 'lore_floresta',
    title: 'Seiva da Floresta Corrompida',
    category: 'Região',
    unlockHint: 'Entre na Floresta Corrompida em uma expedição.',
    accentColor: '#84cc16',
    content:
      'Raízes ancestrais beberam o fluido dos condutos rompidos. Em poucas décadas, a vegetação ganhou apetite predatório e passou a incubar Esporos Cuspidores e Matriarcas sob a copa esmeralda.',
  },
  {
    id: 'lore_complexo',
    title: 'Protocolos do Complexo Abandonado',
    category: 'Região',
    unlockHint: 'Entre no Complexo Abandonado em uma expedição.',
    accentColor: '#f59e0b',
    content:
      'Fornalhas autônomas ainda forjam placas de aço negro mesmo sem mestres humanos. Os Autômatos e a Sentinela Ômega seguem uma diretiva congelada no tempo: expurgar qualquer assinatura biológica não registrada.',
  },
  {
    id: 'lore_abismo',
    title: 'O Manto das Terras do Abismo',
    category: 'Região',
    unlockHint: 'Entre nas Terras do Abismo em uma expedição.',
    accentColor: '#f43f5e',
    content:
      'Onde o éter escureceu até virar obsidiana líquida. Invocadores e Devoradores vagam ao redor do trono da Soberana do Vazio, alimentando-se da gravidade residual das antigas torres.',
  },
  {
    id: 'lore_vulcao',
    title: 'Fornalhas das Terras Vulcânicas',
    category: 'Região',
    unlockHint: 'Desbloqueie ou visite as Terras Vulcânicas.',
    accentColor: '#f97316',
    content:
      'Abaixo do manto de basalto jazem caldeirões geotérmicos de magma rúnico. Fendas vulcânicas irrompem sem aviso enquanto Ignis, o Colosso das Cinzas, molda legiões incandescentes.',
  },
  {
    id: 'lore_fratura',
    title: 'Ecos da Dimensão Fraturada',
    category: 'Região',
    unlockHint: 'Desbloqueie ou visite a Dimensão Fraturada.',
    accentColor: '#a855f7',
    content:
      'No extremo do Limiar, o tempo dobra sobre si mesmo. Criaturas piscam através de fendas espaciais e Aethel, o Arquiteto da Fratura, reconfigura o próprio campo de batalha para testar sobreviventes.',
  },
  {
    id: 'lore_elites',
    title: 'Mutações de Elite',
    category: 'Arquivo',
    unlockHint: 'Derrote sua primeira criatura de Elite.',
    accentColor: '#facc15',
    content:
      'Certas criaturas absorvem Fragmentos instáveis diretamente da atmosfera, desenvolvendo escudos arcanos, regeneração acelerada ou núcleos explosivos. Abatê-las purifica grande densidade de energia.',
  },
  {
    id: 'lore_eventos',
    title: 'Anomalias Temporais em Campo',
    category: 'Arquivo',
    unlockHint: 'Conclua qualquer Evento Mundial durante uma expedição.',
    accentColor: '#2dd4bf',
    content:
      'Tempestades de meteoros, zonas amaldiçoadas de alto rendimento e arcas guardadas surgem quando a ressonância do Limiar oscila. Sentinelas experientes transformam o caos dessas anomalias em poder.',
  },
  {
    id: 'lore_santuario_secreto',
    title: 'Registro Primordial #00-LIMIAR',
    category: 'Arquivo',
    unlockHint: 'Encontre o Terminal Antigo oculto no Santuário.',
    accentColor: '#67e8f9',
    content:
      'Transcrição recuperada: "O Santuário não foi construído como abrigo, mas como âncora. Enquanto um único Sentinela retornar pelo Portal com Fragmentos puros, a realidade ao redor não será engolida pelo Vazio."',
  },
  {
    id: 'lore_cinco_elementos',
    title: 'Os Cinco Elementos do Limiar',
    category: 'Mundo',
    unlockHint: 'Desbloqueado para consulta imediata no Códice.',
    accentColor: '#fbbf24',
    content:
      'Toda entidade e ritual ressoa com um dos cinco fundamentos: Sangue consome Conhecimento, Conhecimento decifra Energia, Energia dissipa Morte, Morte esfria o Sangue — e o Medo paira neutro acima de todos, ampliando a fenda entre eles.',
  },
  {
    id: 'lore_quatro_circulos',
    title: 'Tratado dos Quatro Círculos',
    category: 'Arquivo',
    unlockHint: 'Desbloqueado para consulta imediata no Códice.',
    accentColor: '#c084fc',
    content:
      'Os rituais e armamentos paranormais são classificados do 1º ao 4º Círculo conforme a densidade de éter exigida para estabilizá-los em campo. Rituais de 4º Círculo, como a Cinerária, alteram as regras da arena inteira.',
  },
  {
    id: 'lore_criaturas_elementais',
    title: 'Manifestações Elementais Puras',
    category: 'Arquivo',
    unlockHint: 'Enfrente ao menos uma criatura elemental nas expedições.',
    accentColor: '#38bdf8',
    content:
      'Escribas Dourados, Centelhas Caóticas, Espectros Cinzentos, Feras Sanguinárias e Arautos do Medo são concentrações vivas de cada elemento. Explorar o ciclo elemental garante vantagem decisiva sobre essas ameaças.',
  },
];

export function getLoreForRegion(regionId: RegionId): string {
  switch (regionId) {
    case 'ruinas_esquecidas':
      return 'lore_ruinas';
    case 'floresta_corrompida':
      return 'lore_floresta';
    case 'complexo_abandonado':
      return 'lore_complexo';
    case 'terras_do_abismo':
      return 'lore_abismo';
    case 'terras_vulcanicas':
      return 'lore_vulcao';
    case 'dimensao_fraturada':
      return 'lore_fratura';
  }
}

export type SanctuaryNpcId = 'kaelen' | 'lyra' | 'orin' | 'vesper';

export function getNpcDialogue(npcId: SanctuaryNpcId, saveData: SaveData): string {
  const bossesCleared = saveData.defeatedBosses.length;
  const elites = saveData.codex.elitesDefeated ?? 0;

  switch (npcId) {
    case 'kaelen':
      if (bossesCleared >= 4) {
        return 'Suas lâminas já carregam marcas de cinza vulcânica e aço abissal. Continue refinando o Arsenal — o Arquiteto da Fratura não tolera armas lentas.';
      }
      if (saveData.unlockedWeapons.length >= 4) {
        return 'Bom arsenal reunido! Lembre-se: armas evoluídas até 6/6 podem atingir Ascensão Suprema durante a expedição com o Poder certo.';
      }
      return 'Bem-vindo à Forja do Santuário, Sentinela. Cada Fragmento investido aqui fortalece suas armas permanentemente antes mesmo do Portal abrir.';
    case 'lyra':
      if (saveData.bonusRerollsPerLevel > 0) {
        return 'Seus dados de rerolagem já alteram o destino em campo. Combine poderes de controle com a armadura passiva para resistir às hordas.';
      }
      return 'Os poderes do Limiar respondem à sua afinidade arcana. Aqui estabilizamos novas essências para que surjam com mais força nas expedições.';
    case 'orin':
      if (elites >= 5) {
        return `Você já expurgou ${elites} criaturas de Elite! Meu Códice registra cada fraqueza descoberta — consulte os arquivos quando quiser planejar sua rota.`;
      }
      return 'Sou Orin, guardião das crônicas perdidas. Derrote monstros, sobreviva a eventos e procure segredos ocultos para preencher todo o Códice.';
    case 'vesper':
      if (saveData.activeMerchantBlessing) {
        return 'Sua bênção temporária já está selada para a próxima expedição. Entre pelo Portal e faça bom uso da vantagem!';
      }
      return 'Trago raridades das fendas externas: bênçãos de uma única expedição e registros esquecidos. Negocie comigo antes de cruzar o Portal.';
  }
}
