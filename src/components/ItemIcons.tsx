import React from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Clock,
  Crosshair,
  Disc,
  Droplet,
  Eye,
  Flame,
  Ghost,
  Hammer,
  Heart,
  HeartPulse,
  Hourglass,
  Link2,
  Magnet,
  Moon,
  Navigation2,
  Orbit,
  Radio,
  Rocket,
  Shield,
  Skull,
  Sparkles,
  Sword,
  Swords,
  Target,
  Timer,
  Wand2,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { PERMANENT_STATS_CATALOG } from '../game/metaUpgrades';
import { POWER_CATALOG } from '../game/powers';
import type { PermanentStatId, WeaponId } from '../game/progressionTypes';
import type { PowerId } from '../game/types';
import { WEAPON_CATALOG } from '../game/weapons';

export function WeaponIcon({ id, className }: { id: WeaponId; className?: string }) {
  const color = WEAPON_CATALOG[id].accentColor;
  switch (id) {
    case 'pulse_emitter':
      return <Crosshair className={className} style={{ color }} />;
    case 'void_scythe':
      return <Moon className={className} style={{ color }} />;
    case 'crimson_scatter':
      return <Flame className={className} style={{ color }} />;
    case 'arc_tesla':
      return <Zap className={className} style={{ color }} />;
    case 'abyssal_mortar':
      return <Sparkles className={className} style={{ color }} />;
    case 'orbital_glaives':
      return <Orbit className={className} style={{ color }} />;
    case 'ricochet_chakram':
      return <Disc className={className} style={{ color }} />;
    case 'homing_lancet':
      return <Navigation2 className={className} style={{ color }} />;
    case 'spectral_blade':
      return <Sword className={className} style={{ color }} />;
    case 'runic_revolver':
      return <Target className={className} style={{ color }} />;
    case 'orbital_crystals':
      return <Sparkles className={className} style={{ color }} />;
    case 'auto_turret':
      return <Radio className={className} style={{ color }} />;
    case 'rupture_bow':
      return <Crosshair className={className} style={{ color }} />;
    case 'wandering_grimoire':
      return <BookOpen className={className} style={{ color }} />;
    case 'seismic_hammer':
      return <Hammer className={className} style={{ color }} />;
    case 'katana':
      return <Sword className={className} style={{ color }} />;
    case 'motosserra':
      return <Wrench className={className} style={{ color }} />;
    case 'marreta':
      return <Hammer className={className} style={{ color }} />;
    case 'arco_composto':
      return <Navigation2 className={className} style={{ color }} />;
    case 'besta':
      return <Crosshair className={className} style={{ color }} />;
    case 'revolver_tatico':
      return <Target className={className} style={{ color }} />;
    case 'espingarda':
      return <Swords className={className} style={{ color }} />;
    case 'fuzil_precisao':
      return <Eye className={className} style={{ color }} />;
    case 'lanca_chamas':
      return <Flame className={className} style={{ color }} />;
    case 'bazuca':
      return <Rocket className={className} style={{ color }} />;
  }
}

export function StatIcon({ id, className }: { id: PermanentStatId; className?: string }) {
  const color = PERMANENT_STATS_CATALOG[id].accentColor;
  switch (id) {
    case 'max_hp':
      return <Heart className={className} style={{ color }} />;
    case 'global_damage':
      return <Sword className={className} style={{ color }} />;
    case 'move_speed':
      return <Wind className={className} style={{ color }} />;
    case 'armor':
      return <Shield className={className} style={{ color }} />;
    case 'regen':
      return <HeartPulse className={className} style={{ color }} />;
    case 'crit_chance':
      return <Crosshair className={className} style={{ color }} />;
    case 'attack_speed':
      return <Zap className={className} style={{ color }} />;
    case 'xp_magnet':
      return <Magnet className={className} style={{ color }} />;
  }
}

export function PowerIcon({ id, className }: { id: PowerId; className?: string }) {
  const color = POWER_CATALOG[id].accentColor;
  switch (id) {
    case 'shadow_blade':
      return <Moon className={className} style={{ color }} />;
    case 'blood_explosion':
      return <Droplet className={className} style={{ color }} />;
    case 'dark_chains':
      return <Link2 className={className} style={{ color }} />;
    case 'abyss_spikes':
      return <Sparkles className={className} style={{ color }} />;
    case 'soul_swarm':
      return <Ghost className={className} style={{ color }} />;
    case 'death_aura':
      return <Skull className={className} style={{ color }} />;
    case 'life_drain':
      return <HeartPulse className={className} style={{ color }} />;
    case 'phantom_step':
      return <Wind className={className} style={{ color }} />;
    case 'ruin_mark':
      return <Crosshair className={className} style={{ color }} />;
    case 'gravity_field':
      return <Magnet className={className} style={{ color }} />;
    case 'dimensional_rift':
      return <Sparkles className={className} style={{ color }} />;
    case 'temporal_echo':
      return <Clock className={className} style={{ color }} />;
    case 'proliferation':
      return <Flame className={className} style={{ color }} />;
    case 'abyssal_reflection':
      return <Shield className={className} style={{ color }} />;
    case 'overload':
      return <Zap className={className} style={{ color }} />;
    case 'vital_rupture':
      return <Droplet className={className} style={{ color }} />;
    case 'echo_swarm':
      return <Radio className={className} style={{ color }} />;
    case 'time_dilation':
      return <Timer className={className} style={{ color }} />;
    case 'spectral_passage':
      return <Eye className={className} style={{ color }} />;
    case 'amaldicoar_arma':
      return <Wand2 className={className} style={{ color }} />;
    case 'tecer_ilusao':
      return <Ghost className={className} style={{ color }} />;
    case 'coincidencia_forcada':
      return <Award className={className} style={{ color }} />;
    case 'eletrocussao':
      return <Zap className={className} style={{ color }} />;
    case 'desacelerar_impacto':
      return <Hourglass className={className} style={{ color }} />;
    case 'cicatrizacao':
      return <Activity className={className} style={{ color }} />;
    case 'armadura_de_sangue':
      return <Shield className={className} style={{ color }} />;
    case 'purgatorio':
      return <Flame className={className} style={{ color }} />;
    case 'cineraria':
      return <Sparkles className={className} style={{ color }} />;
  }
}
