import React, { useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Clock,
  Cpu,
  Crosshair,
  Crown,
  Dices,
  Disc,
  Droplet,
  Eye,
  Flame,
  Gem,
  Ghost,
  Hammer,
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
import { CIRCLE_COLORS, CIRCLE_LABELS, ELEMENT_CATALOG } from '../game/elements';
import type { WeaponId } from '../game/progressionTypes';
import type { PowerId, UpgradeId, UpgradeOption } from '../game/types';

interface LevelUpModalProps {
  level: number;
  choices: UpgradeOption[];
  rerollsRemaining: number;
  onSelect: (id: UpgradeId) => void;
  onReroll: () => void;
}

function getWeaponIcon(id: WeaponId) {
  switch (id) {
    case 'pulse_emitter':
      return Crosshair;
    case 'void_scythe':
      return Moon;
    case 'crimson_scatter':
      return Flame;
    case 'arc_tesla':
      return Zap;
    case 'abyssal_mortar':
      return Sparkles;
    case 'orbital_glaives':
      return Orbit;
    case 'ricochet_chakram':
      return Disc;
    case 'homing_lancet':
      return Navigation2;
    case 'spectral_blade':
      return Sword;
    case 'runic_revolver':
      return Target;
    case 'orbital_crystals':
      return Gem;
    case 'auto_turret':
      return Cpu;
    case 'rupture_bow':
      return Crosshair;
    case 'wandering_grimoire':
      return BookOpen;
    case 'seismic_hammer':
      return Hammer;
    case 'katana':
      return Sword;
    case 'motosserra':
      return Wrench;
    case 'marreta':
      return Hammer;
    case 'arco_composto':
      return Navigation2;
    case 'besta':
      return Crosshair;
    case 'revolver_tatico':
      return Target;
    case 'espingarda':
      return Swords;
    case 'fuzil_precisao':
      return Eye;
    case 'lanca_chamas':
      return Flame;
    case 'bazuca':
      return Rocket;
  }
}

function getPowerIcon(id: PowerId) {
  switch (id) {
    case 'shadow_blade':
      return Moon;
    case 'blood_explosion':
      return Droplet;
    case 'dark_chains':
      return Link2;
    case 'abyss_spikes':
      return Sparkles;
    case 'soul_swarm':
      return Ghost;
    case 'death_aura':
      return Skull;
    case 'life_drain':
      return HeartPulse;
    case 'phantom_step':
      return Wind;
    case 'ruin_mark':
      return Crosshair;
    case 'gravity_field':
      return Magnet;
    case 'dimensional_rift':
      return Sparkles;
    case 'temporal_echo':
      return Clock;
    case 'proliferation':
      return Flame;
    case 'abyssal_reflection':
      return Shield;
    case 'overload':
      return Zap;
    case 'vital_rupture':
      return Droplet;
    case 'echo_swarm':
      return Radio;
    case 'time_dilation':
      return Timer;
    case 'spectral_passage':
      return Eye;
    case 'amaldicoar_arma':
      return Wand2;
    case 'tecer_ilusao':
      return Ghost;
    case 'coincidencia_forcada':
      return Award;
    case 'eletrocussao':
      return Zap;
    case 'desacelerar_impacto':
      return Hourglass;
    case 'cicatrizacao':
      return Activity;
    case 'armadura_de_sangue':
      return Shield;
    case 'purgatorio':
      return Flame;
    case 'cineraria':
      return Sparkles;
  }
}

function getOptionIcon(opt: UpgradeOption) {
  if (opt.isAscension) return Crown;
  if (opt.powerId) return getPowerIcon(opt.powerId);
  if (opt.weaponId) return getWeaponIcon(opt.weaponId);
  if (opt.category === 'Sinergia') return Flame;
  if (opt.category === 'Evolução de Arma' || opt.category === 'Arma') return Sword;
  if (opt.category === 'Habilidade') return Sparkles;
  return Shield;
}

export const LevelUpModal: React.FC<LevelUpModalProps> = ({
  level,
  choices,
  rerollsRemaining,
  onSelect,
  onReroll,
}) => {
  const [diceSpinning, setDiceSpinning] = useState(false);

  const handleRerollClick = () => {
    if (rerollsRemaining <= 0) return;
    setDiceSpinning(true);
    window.setTimeout(() => setDiceSpinning(false), 320);
    onReroll();
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#06090f]/82 p-3 sm:p-6 [@media(max-height:460px)]:p-2"
      role="dialog"
      aria-modal="true"
      aria-labelledby="levelup-heading"
    >
      <div className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-700/90 bg-[#101824] p-4 shadow-2xl sm:p-7 [@media(max-height:460px)]:max-h-[95dvh] [@media(max-height:460px)]:p-3">
        <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-between sm:text-left [@media(max-height:460px)]:flex-row [@media(max-height:460px)]:justify-between [@media(max-height:460px)]:text-left">
          <div>
            <div className="font-mono-nums text-xs font-semibold tracking-wider text-amber-400 sm:text-sm">
              Nível {level} Alcançado
            </div>
            <h2
              id="levelup-heading"
              className="font-display mt-0.5 text-xl font-bold text-white sm:text-3xl [@media(max-height:460px)]:text-base"
            >
              Escolha uma Melhoria
            </h2>
            <p className="mt-0.5 text-xs text-slate-400 sm:text-sm [@media(max-height:460px)]:hidden">
              Toque em uma opção ou pressione 1, 2 ou 3 para continuar.
            </p>
          </div>

          <button
            type="button"
            disabled={rerollsRemaining <= 0}
            onClick={handleRerollClick}
            className={`flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg border px-4 py-2 text-xs font-bold transition-colors sm:text-sm [@media(max-height:460px)]:min-h-[38px] [@media(max-height:460px)]:px-3 ${
              rerollsRemaining > 0
                ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 active:scale-[0.97]'
                : 'border-slate-800 bg-slate-900/70 text-slate-500'
            }`}
          >
            <Dices
              className={`h-4 w-4 shrink-0 transition-transform duration-300 ${
                diceSpinning ? 'rotate-180 scale-110' : ''
              }`}
            />
            <span className="font-mono-nums whitespace-nowrap">
              Rerrolar ({rerollsRemaining})
            </span>
            <span className="hidden font-mono-nums text-[11px] text-cyan-300/80 sm:inline">
              [R]
            </span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:mt-6 sm:grid-cols-3 sm:gap-4 [@media(max-height:460px)]:mt-2.5 [@media(max-height:460px)]:grid-cols-3 [@media(max-height:460px)]:gap-2">
          {choices.map((opt, idx) => {
            const Icon = getOptionIcon(opt);
            const isNewPower = opt.category === 'Poder' && opt.currentLevel === 0;
            const isNewWeapon = opt.category === 'Arma' && opt.currentLevel === 0;
            const categoryText = isNewPower
              ? 'Novo Poder'
              : isNewWeapon
                ? 'Nova Arma'
                : opt.category;
            const targetLevel = opt.nextLevel ?? opt.currentLevel + 1;

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelect(opt.id)}
                className={`group flex min-h-[126px] flex-col justify-between rounded-lg border p-4 text-left transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-sky-400 sm:min-h-[205px] sm:p-5 [@media(max-height:460px)]:min-h-[140px] [@media(max-height:460px)]:p-2.5 ${
                  opt.isAscension
                    ? 'border-amber-400/80 bg-[#1a1624] shadow-[0_0_24px_rgba(251,191,36,0.14)] hover:border-amber-300 hover:bg-[#221c30]'
                    : 'border-slate-700/90 bg-[#152030] hover:border-sky-400 hover:bg-[#1a283d]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span
                      className="flex items-center gap-1.5 font-semibold"
                      style={{ color: opt.accentColor }}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>
                        {categoryText}
                        {opt.powerCategory ? ` · ${opt.powerCategory}` : ''}
                      </span>
                    </span>
                    <span
                      className={`font-mono-nums shrink-0 font-semibold ${
                        opt.isAscension
                          ? 'text-amber-300'
                          : opt.isMaxEvolution
                            ? 'text-emerald-300'
                            : 'text-slate-400'
                      }`}
                    >
                      {opt.isAscension
                        ? `SUPREMA · ${opt.currentLevel}/${opt.maxLevel}`
                        : opt.powerId
                          ? opt.currentLevel > 0
                            ? `Adquirido ${opt.currentLevel}/${opt.maxLevel} → ${targetLevel}/${opt.maxLevel}`
                            : `Adquirido 0/${opt.maxLevel} → 1/${opt.maxLevel}`
                          : opt.currentLevel > 0 && opt.maxLevel === 6
                            ? `Nv. ${opt.currentLevel}/${opt.maxLevel} → ${targetLevel}/${opt.maxLevel}`
                            : `Nv. ${targetLevel}/${opt.maxLevel}`}
                    </span>
                  </div>

                  <h3
                    className={`font-display mt-2.5 text-base font-bold sm:text-lg ${
                      opt.isAscension
                        ? 'text-amber-200 group-hover:text-amber-100'
                        : 'text-slate-100 group-hover:text-white'
                    }`}
                  >
                    {opt.title}
                  </h3>

                  {(opt.element || opt.circleTier) && (
                    <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11px] font-semibold">
                      {opt.element && (
                        <span style={{ color: ELEMENT_CATALOG[opt.element].color }}>
                          {ELEMENT_CATALOG[opt.element].name}
                        </span>
                      )}
                      {opt.element && opt.circleTier && (
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                      )}
                      {opt.circleTier && (
                        <span>
                          {opt.nextCircleTier && opt.nextCircleTier > opt.circleTier ? (
                            <>
                              <span style={{ color: CIRCLE_COLORS[opt.circleTier] }}>
                                {CIRCLE_LABELS[opt.circleTier]}
                              </span>
                              <span className="mx-1 text-slate-500">→</span>
                              <span style={{ color: CIRCLE_COLORS[opt.nextCircleTier] }}>
                                {CIRCLE_LABELS[opt.nextCircleTier]}
                              </span>
                            </>
                          ) : (
                            <span
                              style={{
                                color: CIRCLE_COLORS[opt.nextCircleTier ?? opt.circleTier],
                              }}
                            >
                              {CIRCLE_LABELS[opt.nextCircleTier ?? opt.circleTier]}
                            </span>
                          )}
                          {opt.isMaxEvolution && !opt.isAscension && (
                            <span className="ml-1.5 text-amber-300">
                              · Evolução Máxima
                            </span>
                          )}
                          {opt.isAscension && (
                            <span className="ml-1.5 text-amber-300">
                              · Ascensão Suprema
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  )}

                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                    {opt.description}
                  </p>

                  {opt.effectText && (
                    <div
                      className="mt-2 text-[11px] font-semibold leading-snug"
                      style={{ color: opt.accentColor }}
                    >
                      {opt.effectText}
                    </div>
                  )}

                  {opt.affinityText && (
                    <div
                      className="mt-2 rounded border px-2 py-1 text-[11px] font-semibold leading-snug"
                      style={{
                        borderColor: opt.hasAffinity && opt.element
                          ? `${ELEMENT_CATALOG[opt.element].color}55`
                          : 'rgba(248, 250, 252, 0.42)',
                        backgroundColor: opt.hasAffinity && opt.element
                          ? `${ELEMENT_CATALOG[opt.element].color}14`
                          : 'rgba(248, 250, 252, 0.08)',
                        color: opt.hasAffinity && opt.element
                          ? ELEMENT_CATALOG[opt.element].color
                          : '#f8fafc',
                      }}
                    >
                      {opt.affinityText}
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-700/60 pt-2.5 text-xs font-semibold text-sky-300">
                  <span className={opt.isAscension ? 'text-amber-300' : undefined}>
                    {opt.isAscension
                      ? 'Ascender'
                      : isNewPower || isNewWeapon
                        ? 'Desbloquear'
                        : 'Selecionar'}
                  </span>
                  <span className="font-mono-nums text-slate-400">[{idx + 1}]</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
