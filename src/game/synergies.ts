import { PARANORMAL_POWER_IDS } from './powers';
import type {
  InRunWeaponModState,
  InRunWeaponState,
  SynergyDef,
  WeaponId,
} from './progressionTypes';
import type { PowerId, PowerInstanceState } from './types';

export function createDefaultWeaponModState(): InRunWeaponModState {
  return {
    damageMult: 1,
    speedMult: 1,
    bonusProjectiles: 0,
    rangeMult: 1,
    bonusRicochet: 0,
    enableHoming: false,
    enableBleed: false,
    enableSlow: false,
    activeSynergies: [],
  };
}

// In-run level-up synergies (Weapon + Power or Paranormal Rituals) that genuinely alter combat behavior
export const SYNERGY_REGISTRY: SynergyDef[] = [
  // ==========================================================================
  // 7 NOVAS SINERGIAS PARANORMAIS
  // ==========================================================================
  {
    id: 'corte_amaldicoado',
    name: 'Sinergia: Corte Amaldiçoado',
    description:
      'Katana + Amaldiçoar Arma: +40% dano, +15% velocidade de ataque e ondas cortantes douradas que confundem e sangram.',
    requiredWeapon: 'katana',
    requiredPower: 'amaldicoar_arma',
    element: 'conhecimento',
    accentColor: '#fbbf24',
    bonusDamageMult: 1.4,
    bonusSpeedMult: 1.15,
    bonusProjectiles: 1,
    bonusRicochet: 0,
    appliesBleed: true,
    specialBehaviorText:
      'Cortes da Katana projetam lâminas douradas de Conhecimento com Confusão.',
  },
  {
    id: 'tambor_voltaico',
    name: 'Sinergia: Tambor Voltaico',
    description:
      'Revólver + Eletrocussão: +35% dano, +1 projétil, +2 ricochetes e balas disparam arcos elétricos encadeados no impacto.',
    requiredWeapon: 'revolver_tatico',
    requiredPower: 'eletrocussao',
    element: 'energia',
    accentColor: '#38bdf8',
    bonusDamageMult: 1.35,
    bonusSpeedMult: 1.15,
    bonusProjectiles: 1,
    bonusRicochet: 2,
    specialBehaviorText:
      'Disparos do Revólver encadeiam Choque Elétrico em inimigos vizinhos.',
  },
  {
    id: 'mira_espectral',
    name: 'Sinergia: Mira Espectral',
    description:
      'Fuzil de Precisão + Tecer Ilusão: +40% dano, +1 tiro e acertos críticos aplicam Vulnerabilidade e Confusão.',
    requiredWeapon: 'fuzil_precisao',
    requiredPower: 'tecer_ilusao',
    element: 'conhecimento',
    accentColor: '#facc15',
    bonusDamageMult: 1.4,
    bonusSpeedMult: 1.12,
    bonusProjectiles: 1,
    bonusRicochet: 0,
    appliesSlow: true,
    specialBehaviorText:
      'Tiros de precisão críticos expõem o alvo à Vulnerabilidade.',
  },
  {
    id: 'frenesi_blindado',
    name: 'Sinergia: Frenesi Blindado',
    description:
      'Motosserra + Armadura de Sangue: +40% dano, +20% cadência e trituração restaura Proteção carmesim em combate.',
    requiredWeapon: 'motosserra',
    requiredPower: 'armadura_de_sangue',
    element: 'sangue',
    accentColor: '#ef4444',
    bonusDamageMult: 1.4,
    bonusSpeedMult: 1.2,
    bonusProjectiles: 0,
    bonusRicochet: 0,
    appliesBleed: true,
    specialBehaviorText:
      'Golpes da Motosserra fortalecem a Armadura de Sangue e aplicam Sangramento.',
  },
  {
    id: 'fornalha_purgatorio',
    name: 'Sinergia: Fornalha do Purgatório',
    description:
      'Lança-Chamas + Purgatório: +38% dano térmico, +1 língua de fogo e jatos deixam chamas ardentes no solo.',
    requiredWeapon: 'lanca_chamas',
    requiredPower: 'purgatorio',
    element: 'sangue',
    accentColor: '#f97316',
    bonusDamageMult: 1.38,
    bonusSpeedMult: 1.15,
    bonusProjectiles: 1,
    bonusRicochet: 0,
    appliesSlow: true,
    specialBehaviorText:
      'Jatos de fogo geram poças ardentes de Purgatório sob os inimigos.',
  },
  {
    id: 'virote_destino',
    name: 'Sinergia: Virote do Destino',
    description:
      'Besta + Coincidência Forçada: +35% dano, +1 virote, +1 ricochete e acertos liberam faíscas teleguiadas de sorte.',
    requiredWeapon: 'besta',
    requiredPower: 'coincidencia_forcada',
    element: 'energia',
    accentColor: '#22d3ee',
    bonusDamageMult: 1.35,
    bonusSpeedMult: 1.15,
    bonusProjectiles: 1,
    bonusRicochet: 1,
    enableHoming: true,
    specialBehaviorText:
      'Virotes dividem-se em faíscas de Coincidência ao perfurar alvos.',
  },
  {
    id: 'ressonancia_medo',
    name: 'Sinergia: Ressonância do Medo',
    description:
      'Cinerária + Outro Poder Paranormal: amplia o poder da Cinerária (+32% dano global de armas/poderes) e propaga Vulnerabilidade pela arena.',
    requiredPower: 'cineraria',
    anyParanormalPower: true,
    element: 'medo',
    accentColor: '#f8fafc',
    bonusDamageMult: 1.32,
    bonusSpeedMult: 1.12,
    bonusProjectiles: 0,
    bonusRicochet: 0,
    appliesSlow: true,
    specialBehaviorText:
      'Todos os poderes paranormais recebem bônus amplificado sob a névoa da Cinerária.',
  },

  // ==========================================================================
  // SINERGIAS DA EXPANSÃO ANTERIOR (Preservadas)
  // ==========================================================================
  {
    id: 'singularidade_cristalina',
    name: 'Sinergia: Singularidade Cristalina',
    description:
      'Cristais Orbitais + Campo Gravitacional: cristais ganham +35% dano, +1 cristal e geram pulsos gravitacionais ao colidir.',
    requiredWeapon: 'orbital_crystals',
    requiredPower: 'gravity_field',
    accentColor: '#22d3ee',
    bonusDamageMult: 1.35,
    bonusSpeedMult: 1.15,
    bonusProjectiles: 1,
    bonusRicochet: 0,
    appliesSlow: true,
    specialBehaviorText: 'Colisões de cristais puxam inimigos próximos.',
  },
  {
    id: 'torreta_voltaica',
    name: 'Sinergia: Bateria Voltaica',
    description:
      'Torreta Automática + Sobrecarga: disparos da torreta ganham +35% dano e liberam arcos elétricos encadeados.',
    requiredWeapon: 'auto_turret',
    requiredPower: 'overload',
    accentColor: '#34d399',
    bonusDamageMult: 1.35,
    bonusSpeedMult: 1.15,
    bonusProjectiles: 0,
    bonusRicochet: 0,
    appliesSlow: true,
    specialBehaviorText: 'Torretas disparam arcos voltaicos entre alvos.',
  },
  {
    id: 'danca_espectral',
    name: 'Sinergia: Dança Espectral',
    description:
      'Lâmina Espectral + Passagem Espectral: +35% dano, +1 lâmina e cortes aceleram recarga do passo.',
    requiredWeapon: 'spectral_blade',
    requiredPower: 'spectral_passage',
    accentColor: '#38bdf8',
    bonusDamageMult: 1.35,
    bonusSpeedMult: 1.2,
    bonusProjectiles: 1,
    bonusRicochet: 0,
    appliesBleed: true,
    specialBehaviorText: 'Abates da lâmina reduzem recarga da Passagem Espectral.',
  },
  {
    id: 'flecha_fenda',
    name: 'Sinergia: Flecha da Fenda',
    description:
      'Arco de Ruptura + Rasgo Dimensional: +35% dano, +1 flecha e flechas críticas abrem pequenos rasgos no impacto.',
    requiredWeapon: 'rupture_bow',
    requiredPower: 'dimensional_rift',
    accentColor: '#f8fafc',
    bonusDamageMult: 1.35,
    bonusSpeedMult: 1.12,
    bonusProjectiles: 1,
    bonusRicochet: 0,
    appliesSlow: true,
    specialBehaviorText: 'Flechas críticas criam fendas dimensionais cortantes.',
  },
  {
    id: 'codice_paradoxal',
    name: 'Sinergia: Códice Paradoxal',
    description:
      'Grimório Errante + Eco Temporal: +32% dano, +2 páginas teleguiadas e recarga reduzida.',
    requiredWeapon: 'wandering_grimoire',
    requiredPower: 'temporal_echo',
    accentColor: '#a78bfa',
    bonusDamageMult: 1.32,
    bonusSpeedMult: 1.2,
    bonusProjectiles: 2,
    bonusRicochet: 1,
    enableHoming: true,
    specialBehaviorText: 'Páginas podem ricochetear após atingir um alvo.',
  },
  {
    id: 'abismo_tectonico',
    name: 'Sinergia: Abismo Tectônico',
    description:
      'Martelo Sísmico + Proliferação: +35% dano sísmico e cada impacto evoca tentáculos sombrios no solo.',
    requiredWeapon: 'seismic_hammer',
    requiredPower: 'proliferation',
    accentColor: '#f97316',
    bonusDamageMult: 1.35,
    bonusSpeedMult: 1.12,
    bonusProjectiles: 0,
    bonusRicochet: 0,
    appliesBleed: true,
    specialBehaviorText: 'Marteladas invocam tentáculos extras na zona do tremor.',
  },
  {
    id: 'calibre_hemorragico',
    name: 'Sinergia: Calibre Hemorrágico',
    description:
      'Revólver Rúnico + Ruptura Vital: +32% dano, +1 bala, +2 ricochetes e aplica sangramento rúnico.',
    requiredWeapon: 'runic_revolver',
    requiredPower: 'vital_rupture',
    accentColor: '#f59e0b',
    bonusDamageMult: 1.32,
    bonusSpeedMult: 1.14,
    bonusProjectiles: 1,
    bonusRicochet: 2,
    appliesBleed: true,
    specialBehaviorText: 'Ricochetes aceleram a detonação de Ruptura Vital.',
  },
  {
    id: 'ceifa_dos_ecos',
    name: 'Sinergia: Ceifa dos Ecos',
    description:
      'Foice do Vazio + Enxame de Ecos: +35% dano, +1 foice e acertos liberam ecos perseguidores extras.',
    requiredWeapon: 'void_scythe',
    requiredPower: 'echo_swarm',
    accentColor: '#cbd5e1',
    bonusDamageMult: 1.35,
    bonusSpeedMult: 1.15,
    bonusProjectiles: 1,
    bonusRicochet: 0,
    appliesBleed: true,
    specialBehaviorText: 'Cortes críticos da foice geram ecos perseguidores.',
  },
  {
    id: 'espelho_arcano',
    name: 'Sinergia: Espelho Arcano',
    description:
      'Emissor Arcano + Reflexo Abissal: +32% dano, +1 projétil e +2 ricochetes teleguiados.',
    requiredWeapon: 'pulse_emitter',
    requiredPower: 'abyssal_reflection',
    accentColor: '#facc15',
    bonusDamageMult: 1.32,
    bonusSpeedMult: 1.15,
    bonusProjectiles: 1,
    bonusRicochet: 2,
    enableHoming: true,
  },
  {
    id: 'tempestade_paralisante',
    name: 'Sinergia: Tempestade Paralisante',
    description:
      'Bobina do Relâmpago + Dilatação: +35% dano e +2 saltos com desaceleração temporal.',
    requiredWeapon: 'arc_tesla',
    requiredPower: 'time_dilation',
    accentColor: '#60a5fa',
    bonusDamageMult: 1.35,
    bonusSpeedMult: 1.15,
    bonusProjectiles: 2,
    bonusRicochet: 0,
    appliesSlow: true,
  },

  // Sinergias Clássicas Preservadas
  {
    id: 'eclipse_arcano',
    name: 'Sinergia: Eclipse Arcano',
    description:
      'Emissor Arcano + Lâmina Sombria: +35% dano, +1 projétil e +1 ricochete com rastros estelares.',
    requiredWeapon: 'pulse_emitter',
    requiredPower: 'shadow_blade',
    accentColor: '#38bdf8',
    bonusDamageMult: 1.35,
    bonusSpeedMult: 1.15,
    bonusProjectiles: 1,
    bonusRicochet: 1,
    appliesSlow: true,
  },
  {
    id: 'tempestade_carmesim',
    name: 'Sinergia: Tempestade Carmesim',
    description:
      'Escopeta Carmesim + Explosão de Sangue: +35% dano, +2 estilhaços e sangramento intenso.',
    requiredWeapon: 'crimson_scatter',
    requiredPower: 'blood_explosion',
    accentColor: '#f43f5e',
    bonusDamageMult: 1.35,
    bonusSpeedMult: 1.12,
    bonusProjectiles: 2,
    bonusRicochet: 0,
    appliesBleed: true,
  },
  {
    id: 'singularidade_voltaica',
    name: 'Sinergia: Singularidade Voltaica',
    description:
      'Bobina do Relâmpago + Campo Gravitacional: +40% dano e +2 saltos elétricos que desaceleram.',
    requiredWeapon: 'arc_tesla',
    requiredPower: 'gravity_field',
    accentColor: '#22d3ee',
    bonusDamageMult: 1.4,
    bonusSpeedMult: 1.18,
    bonusProjectiles: 2,
    bonusRicochet: 0,
    appliesSlow: true,
  },
  {
    id: 'coroa_vazio',
    name: 'Sinergia: Coroa do Vazio',
    description:
      'Discos Orbitais + Aura da Morte: +35% dano orbital, +1 disco e sangramento contínuo.',
    requiredWeapon: 'orbital_glaives',
    requiredPower: 'death_aura',
    accentColor: '#2dd4bf',
    bonusDamageMult: 1.35,
    bonusSpeedMult: 1.15,
    bonusProjectiles: 1,
    bonusRicochet: 0,
    appliesBleed: true,
  },
  {
    id: 'enxame_astral',
    name: 'Sinergia: Enxame Astral',
    description:
      'Agulha Teleguiada + Enxame de Almas: +30% dano, +1 dardo guiado e rastreamento aprimorado.',
    requiredWeapon: 'homing_lancet',
    requiredPower: 'soul_swarm',
    accentColor: '#e2e8f0',
    bonusDamageMult: 1.3,
    bonusSpeedMult: 1.18,
    bonusProjectiles: 1,
    bonusRicochet: 1,
    enableHoming: true,
  },
];

export function getUnlockedSynergyCandidates(
  inRunWeapons: WeaponId[] | InRunWeaponState[],
  activePowers: Partial<Record<PowerId, PowerInstanceState>>,
  activeSynergies: string[]
): SynergyDef[] {
  const ownedWeaponIds = inRunWeapons.map((w) =>
    typeof w === 'string' ? w : w.id
  );
  const activePowerIds = Object.keys(activePowers) as PowerId[];
  const hasSecondParanormalPower = (excludeId: PowerId): boolean =>
    activePowerIds.some(
      (pid) => pid !== excludeId && Boolean(activePowers[pid]) && PARANORMAL_POWER_IDS.includes(pid)
    );

  return SYNERGY_REGISTRY.filter((syn) => {
    if (activeSynergies.includes(syn.id)) return false;
    if (!activePowers[syn.requiredPower]) return false;

    if (syn.anyParanormalPower) {
      return hasSecondParanormalPower(syn.requiredPower);
    }

    if (syn.requiredWeapon) {
      return ownedWeaponIds.includes(syn.requiredWeapon);
    }

    return true;
  });
}
