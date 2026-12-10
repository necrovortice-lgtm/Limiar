import type { MapDef, WeaponId } from './progressionTypes';
import { ALL_REGION_IDS, REGION_CATALOG } from './regions';
import type { PowerId } from './types';

export const STARTER_UNLOCKED_WEAPONS: WeaponId[] = [
  'pulse_emitter',
  'spectral_blade',
  'katana',
  'marreta',
  'arco_composto',
  'revolver_tatico',
];

export const STARTER_UNLOCKED_POWERS: PowerId[] = [
  'shadow_blade',
  'blood_explosion',
  'dark_chains',
  'dimensional_rift',
  'overload',
  'gravity_field',
  'amaldicoar_arma',
  'eletrocussao',
  'cicatrizacao',
];

export const POWER_UNLOCK_COSTS: Record<PowerId, number> = {
  // Novos poderes paranormais (5 Elementos · 4 Círculos)
  amaldicoar_arma: 0,
  eletrocussao: 0,
  cicatrizacao: 0,
  tecer_ilusao: 45,
  coincidencia_forcada: 50,
  desacelerar_impacto: 45,
  armadura_de_sangue: 55,
  purgatorio: 65,
  cineraria: 85,
  // Poderes da expansão anterior
  dimensional_rift: 0,
  overload: 0,
  gravity_field: 0,
  temporal_echo: 45,
  proliferation: 40,
  abyssal_reflection: 55,
  vital_rupture: 60,
  echo_swarm: 50,
  time_dilation: 65,
  spectral_passage: 50,
  // Poderes clássicos preservados
  shadow_blade: 0,
  blood_explosion: 0,
  dark_chains: 0,
  abyss_spikes: 40,
  soul_swarm: 65,
  death_aura: 95,
  life_drain: 120,
  phantom_step: 55,
  ruin_mark: 80,
};

export const POWER_BASE_UPGRADE_COST = 35;

export function getPowerBaseUpgradeCost(currentBaseLevel: number): number {
  return Math.round(
    POWER_BASE_UPGRADE_COST * Math.pow(1.65, Math.max(0, currentBaseLevel - 1))
  );
}

export const MAP_REGISTRY: MapDef[] = ALL_REGION_IDS.map((id, idx) => ({
  id,
  name: REGION_CATALOG[id].name,
  description: REGION_CATALOG[id].description,
  worldSize: REGION_CATALOG[id].worldSize,
  unlocked: idx === 0,
}));
