import type { ChallengeDef, SaveData } from './progressionTypes';
import type { RunEndStats } from './types';

export const CHALLENGE_CATALOG: ChallengeDef[] = [
  {
    id: 'ch_first_blood',
    name: 'Batismo no Limiar',
    description: 'Abata 25 criaturas no total em suas expedições.',
    rewardFragments: 20,
  },
  {
    id: 'ch_survivor_60',
    name: 'Persistência Arcana',
    description: 'Sobreviva por pelo menos 60 segundos em uma única expedição.',
    rewardFragments: 30,
  },
  {
    id: 'ch_level_8',
    name: 'Despertar em Campo',
    description: 'Alcance o Nível 7 ou superior durante uma partida.',
    rewardFragments: 25,
  },
  {
    id: 'ch_slayer_150',
    name: 'Extermínio das Ruínas',
    description: 'Derrote 150 inimigos acumulados em todas as expedições.',
    rewardFragments: 45,
  },
  {
    id: 'ch_boss_slayer',
    name: 'Quebrador de Selos',
    description: 'Derrote pelo menos 1 Chefe de Região.',
    rewardFragments: 50,
  },
  {
    id: 'ch_boss_phases',
    name: 'Sobrevivente das Três Fases',
    description: 'Supere pelo menos 3 transições de fase contra Chefes em uma expedição.',
    rewardFragments: 45,
  },
  {
    id: 'ch_boss_untouched',
    name: 'Intocável do Limiar',
    description: 'Derrote um Chefe sofrendo no máximo 2 acertos durante a luta.',
    rewardFragments: 70,
  },
  {
    id: 'ch_boss_speedkill',
    name: 'Carrasco Relâmpago',
    description: 'Derrote um Chefe em até 45 segundos após sua aparição.',
    rewardFragments: 65,
  },
  {
    id: 'ch_boss_hard',
    name: 'Desafiante Abissal',
    description: 'Derrote um Chefe na dificuldade Difícil ou superior.',
    rewardFragments: 75,
  },
  {
    id: 'ch_boss_nightmare',
    name: 'Vencedor do Abismo',
    description: 'Derrote um Chefe na dificuldade Pesadelo ou Abismo.',
    rewardFragments: 110,
  },
  {
    id: 'ch_elite_hunter',
    name: 'Caçador de Elites',
    description: 'Derrote 10 criaturas de Elite acumuladas em expedições.',
    rewardFragments: 55,
  },
  {
    id: 'ch_event_master',
    name: 'Senhor dos Presságios',
    description: 'Conclua 2 ou mais Eventos Mundiais durante uma única expedição.',
    rewardFragments: 60,
  },
  {
    id: 'ch_all_bosses',
    name: 'Conquistador do Limiar',
    description: 'Derrote todos os 6 Guardiões de Região.',
    rewardFragments: 150,
  },
  {
    id: 'ch_endless_5m',
    name: 'Resistência Eterna',
    description: 'Sobreviva por 5 minutos ou mais no Modo Infinito.',
    rewardFragments: 90,
  },
  {
    id: 'ch_endless_bosses_3',
    name: 'Aniquilador de Ciclos',
    description: 'Derrote 2 ou mais Chefes recorrentes em uma mesma incursão no Modo Infinito.',
    rewardFragments: 120,
  },
  {
    id: 'ch_elemental_bestiary',
    name: 'Domínio Elemental',
    description: 'Catalogue pelo menos 3 manifestações elementais puras no Códice.',
    rewardFragments: 55,
  },
  {
    id: 'ch_paranormal_arsenal',
    name: 'Arsenal Oculto',
    description: 'Desbloqueie 10 ou mais armas diferentes no Arsenal do Santuário.',
    rewardFragments: 65,
  },
];

export function evaluateUnlocksAndChallenges(
  saveData: SaveData,
  runStats?: RunEndStats
): {
  next: SaveData;
  newlyUnlockedNames: string[];
  challengeFragments: number;
} {
  const newlyUnlockedNames: string[] = [];
  let challengeFragments = 0;

  const completedChallenges = [...saveData.completedChallenges];
  const discoveredSecrets = [...saveData.codex.discoveredSecrets];

  const checkChallenge = (id: string, condition: boolean, reward: number, label: string) => {
    if (condition && !completedChallenges.includes(id)) {
      completedChallenges.push(id);
      challengeFragments += reward;
      newlyUnlockedNames.push(`Desafio: ${label} (+${reward} Frag.)`);
    }
  };

  checkChallenge('ch_first_blood', saveData.records.totalKills >= 25, 20, 'Batismo no Limiar');
  checkChallenge('ch_survivor_60', saveData.records.bestTime >= 60, 30, 'Persistência Arcana');
  checkChallenge(
    'ch_level_8',
    Boolean(runStats && runStats.level >= 7),
    25,
    'Despertar em Campo'
  );
  checkChallenge('ch_slayer_150', saveData.records.totalKills >= 150, 45, 'Extermínio das Ruínas');
  checkChallenge('ch_boss_slayer', saveData.defeatedBosses.length >= 1, 50, 'Quebrador de Selos');
  checkChallenge(
    'ch_boss_phases',
    Boolean(runStats && runStats.bossPhasesCleared >= 3),
    45,
    'Sobrevivente das Três Fases'
  );
  checkChallenge(
    'ch_boss_untouched',
    Boolean(
      runStats &&
        runStats.defeatedBossIdsInRun.length > 0 &&
        runStats.bossHitsTaken !== null &&
        runStats.bossHitsTaken <= 2
    ),
    70,
    'Intocável do Limiar'
  );
  checkChallenge(
    'ch_boss_speedkill',
    Boolean(
      runStats &&
        runStats.defeatedBossIdsInRun.length > 0 &&
        runStats.bossKillTime !== null &&
        runStats.bossKillTime <= 45
    ),
    65,
    'Carrasco Relâmpago'
  );
  checkChallenge(
    'ch_boss_hard',
    Boolean(
      runStats &&
        runStats.defeatedBossIdsInRun.length > 0 &&
        runStats.difficultyUsed !== 'normal'
    ),
    75,
    'Desafiante Abissal'
  );
  checkChallenge(
    'ch_boss_nightmare',
    Boolean(
      runStats &&
        runStats.defeatedBossIdsInRun.length > 0 &&
        (runStats.difficultyUsed === 'nightmare' || runStats.difficultyUsed === 'abyss')
    ),
    110,
    'Vencedor do Abismo'
  );
  checkChallenge(
    'ch_elite_hunter',
    (saveData.codex.elitesDefeated ?? 0) >= 10,
    55,
    'Caçador de Elites'
  );
  checkChallenge(
    'ch_event_master',
    Boolean(runStats && (runStats.eventsCompletedInRun ?? 0) >= 2),
    60,
    'Senhor dos Presságios'
  );
  checkChallenge(
    'ch_all_bosses',
    saveData.defeatedBosses.length >= 6,
    150,
    'Conquistador do Limiar'
  );
  checkChallenge(
    'ch_endless_5m',
    (saveData.records.endlessBestTime ?? 0) >= 300 ||
      Boolean(runStats?.endlessMode && (runStats.endlessElapsedTime ?? 0) >= 300),
    90,
    'Resistência Eterna'
  );
  checkChallenge(
    'ch_endless_bosses_3',
    (saveData.records.endlessBestBosses ?? 0) >= 2 ||
      Boolean(runStats?.endlessMode && (runStats.endlessBossesDefeated ?? 0) >= 2),
    120,
    'Aniquilador de Ciclos'
  );

  const elementalKinds = [
    'escriba_dourado',
    'centelha_caotica',
    'espectro_cinzento',
    'fera_sanguinaria',
    'arauto_do_medo',
  ] as const;
  const elementalFoundCount = elementalKinds.filter((ek) =>
    saveData.codex.discoveredEnemies.includes(ek)
  ).length;

  checkChallenge(
    'ch_elemental_bestiary',
    elementalFoundCount >= 3,
    55,
    'Domínio Elemental'
  );
  checkChallenge(
    'ch_paranormal_arsenal',
    saveData.unlockedWeapons.length >= 10,
    65,
    'Arsenal Oculto'
  );

  // Secrets
  if (
    runStats &&
    runStats.elapsedTime >= 40 &&
    runStats.minHpReachedRatio <= 0.22 &&
    !discoveredSecrets.includes('secret_razor_edge')
  ) {
    discoveredSecrets.push('secret_razor_edge');
    challengeFragments += 20;
    newlyUnlockedNames.push('Segredo: Sobrevivente à Beira do Abismo (+20 Frag.)');
  }
  if (
    saveData.defeatedBosses.length >= 1 &&
    !discoveredSecrets.includes('secret_primeiro_guardiao')
  ) {
    discoveredSecrets.push('secret_primeiro_guardiao');
    challengeFragments += 35;
    newlyUnlockedNames.push('Segredo: Queda do Arauto (+35 Frag.)');
  }
  if (
    (saveData.codex.elitesDefeated ?? 0) >= 10 &&
    !discoveredSecrets.includes('secret_cacador_elites')
  ) {
    discoveredSecrets.push('secret_cacador_elites');
    challengeFragments += 40;
    newlyUnlockedNames.push('Segredo: Expurgador de Anomalias (+40 Frag.)');
  }
  if (
    elementalFoundCount >= 5 &&
    !discoveredSecrets.includes('secret_cacador_elemental')
  ) {
    discoveredSecrets.push('secret_cacador_elemental');
    challengeFragments += 55;
    newlyUnlockedNames.push('Segredo: Estudioso dos Cinco Elementos (+55 Frag.)');
  }

  return {
    newlyUnlockedNames,
    challengeFragments,
    next: {
      ...saveData,
      fragments: saveData.fragments + challengeFragments,
      completedChallenges,
      codex: {
        ...saveData.codex,
        discoveredSecrets,
      },
      records: {
        ...saveData.records,
        totalFragmentsEarned:
          saveData.records.totalFragmentsEarned + challengeFragments,
      },
    },
  };
}
