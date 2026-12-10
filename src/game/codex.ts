import type { BossId, CodexSaveState, WeaponId } from './progressionTypes';
import type { EliteModifierId, EnemyKind, PowerId } from './types';

export interface EliteModifierCodexEntry {
  id: EliteModifierId;
  name: string;
  description: string;
  accentColor: string;
}

export const ELITE_MODIFIER_CATALOG: EliteModifierCodexEntry[] = [
  {
    id: 'regenerating',
    name: 'Regenerador',
    description: 'Recupera vida continuamente fora de dano intenso; foque dano contínuo para abater rápido.',
    accentColor: '#4ade80',
  },
  {
    id: 'shielded',
    name: 'Escudado',
    description: 'Entra em campo com escudo arcano adicional que absorve impactos antes da barra de vida.',
    accentColor: '#38bdf8',
  },
  {
    id: 'explosive',
    name: 'Explosivo',
    description: 'Detona uma zona térmica de alto dano ao ser derrotado; recue imediatamente após o abate.',
    accentColor: '#f97316',
  },
  {
    id: 'swift',
    name: 'Veloz',
    description: 'Deslocamento e pressão em perseguição acelerados; poderes de lentidão e enraizamento quebram o avanço.',
    accentColor: '#eab308',
  },
  {
    id: 'summoner',
    name: 'Invocador',
    description: 'Periodicamente gera Rastejadores adicionais para cercar a Sentinela.',
    accentColor: '#c084fc',
  },
];

export interface SecretCodexEntry {
  id: string;
  name: string;
  description: string;
  hint: string;
  rewardText: string;
}

export const SECRET_CODEX_CATALOG: SecretCodexEntry[] = [
  {
    id: 'secret_razor_edge',
    name: 'Sobrevivente à Beira do Abismo',
    description:
      'Descoberto ao escapar da morte com menos de 20% de Vida e ainda assim sobreviver na expedição.',
    hint: 'Sobreviva por mais de 40s após cair abaixo de 20% de Vida.',
    rewardText: '+20 Fragmentos bônus na descoberta',
  },
  {
    id: 'secret_primeiro_guardiao',
    name: 'Queda do Arauto',
    description:
      'Registrou a primeira vitória contra um Guardião de Região do Limiar.',
    hint: 'Derrote qualquer chefe de região.',
    rewardText: 'Desbloqueia entrada completa de Chefes e +35 Fragmentos bônus',
  },
  {
    id: 'secret_santuario_antigo',
    name: 'Eco do Terminal Primordial',
    description:
      'Encontrou e decifrou o Terminal Antigo oculto nos limites do Santuário.',
    hint: 'Explore o lado direito do Santuário no Lobby para encontrar um terminal ativo.',
    rewardText: '+25 Fragmentos bônus e arquivo secreto do Limiar',
  },
  {
    id: 'secret_cacador_elites',
    name: 'Expurgador de Anomalias',
    description:
      'Abateu pelo menos 10 criaturas de Elite mutadas nas expedições do Limiar.',
    hint: 'Derrote 10 inimigos Elite acumulados.',
    rewardText: '+40 Fragmentos bônus na descoberta',
  },
  {
    id: 'secret_cacador_elemental',
    name: 'Estudioso dos Cinco Elementos',
    description:
      'Encontrou e catalogou todas as cinco manifestações elementais puras do Limiar.',
    hint: 'Encontre Escriba Dourado, Centelha Caótica, Espectro Cinzento, Fera Sanguinária e Arauto do Medo.',
    rewardText: '+55 Fragmentos bônus na descoberta',
  },
];

export function createDefaultCodexState(): CodexSaveState {
  return {
    discoveredEnemies: ['crawler', 'stalker'],
    discoveredBosses: [],
    discoveredSecrets: [],
    discoveredLore: ['lore_limiar_origem', 'lore_cinco_elementos', 'lore_quatro_circulos'],
    usedWeapons: [],
    usedPowers: [],
    elitesDefeated: 0,
    enemyKills: {},
  };
}

export function mergeRunIntoCodex(
  prev: CodexSaveState,
  encounteredEnemies: EnemyKind[],
  enemyKillsByKind: Partial<Record<EnemyKind, number>>,
  encounteredBosses: BossId[],
  elitesDefeatedInRun = 0,
  unlockedLoreIds: string[] = [],
  usedWeaponsInRun: WeaponId[] = [],
  usedPowersInRun: PowerId[] = []
): CodexSaveState {
  const discoveredEnemies = Array.from(
    new Set([...prev.discoveredEnemies, ...encounteredEnemies])
  );
  const discoveredBosses = Array.from(
    new Set([...prev.discoveredBosses, ...encounteredBosses])
  );
  const discoveredLore = Array.from(
    new Set([...(prev.discoveredLore ?? ['lore_limiar_origem']), ...unlockedLoreIds])
  );
  const usedWeapons = Array.from(
    new Set([...(prev.usedWeapons ?? []), ...usedWeaponsInRun])
  );
  const usedPowers = Array.from(
    new Set([...(prev.usedPowers ?? []), ...usedPowersInRun])
  );
  const enemyKills: Partial<Record<EnemyKind, number>> = { ...prev.enemyKills };
  for (const [k, count] of Object.entries(enemyKillsByKind) as Array<
    [EnemyKind, number | undefined]
  >) {
    if (!count) continue;
    enemyKills[k] = (enemyKills[k] ?? 0) + count;
  }

  return {
    ...prev,
    discoveredEnemies,
    discoveredBosses,
    discoveredLore,
    usedWeapons,
    usedPowers,
    elitesDefeated: (prev.elitesDefeated ?? 0) + Math.max(0, elitesDefeatedInRun),
    enemyKills,
  };
}
