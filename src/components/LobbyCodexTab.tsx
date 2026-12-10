import React, { useState } from 'react';
import { BookOpen, Clock, Lock, Sparkles, Trophy } from 'lucide-react';
import { CreatureSpriteCanvas } from './CreatureSpriteCanvas';
import { PowerIcon, WeaponIcon } from './ItemIcons';
import {
  getAscensionForPower,
  getAscensionForWeapon,
  getAscensionRequirementHint,
} from '../game/ascensions';
import { BOSS_CATALOG, getBossElement } from '../game/bosses';
import { ELITE_MODIFIER_CATALOG, SECRET_CODEX_CATALOG } from '../game/codex';
import { DIFFICULTY_CATALOG } from '../game/difficulty';
import {
  ALL_ELEMENT_IDS,
  CIRCLE_COLORS,
  COMBAT_STATUS_CATALOG,
  ELEMENT_CATALOG,
  type ElementId,
} from '../game/elements';
import { ENEMY_CATALOG } from '../game/enemies';
import { LORE_CATALOG } from '../game/lore';
import { ALL_POWER_IDS, POWER_CATALOG } from '../game/powers';
import type { BossId, CharacterProfile, SaveData } from '../game/progressionTypes';
import { ALL_REGION_IDS, REGION_CATALOG } from '../game/regions';
import { SYNERGY_REGISTRY } from '../game/synergies';
import type { EnemyKind } from '../game/types';
import { CHALLENGE_CATALOG } from '../game/unlocks';
import { ALL_WEAPON_IDS, WEAPON_CATALOG } from '../game/weapons';

type CodexSubTab = 'encyclopedia' | 'challenges' | 'history';

type CodexCategory =
  | 'weapons'
  | 'powers'
  | 'elements'
  | 'creature_art'
  | 'enemies'
  | 'bosses'
  | 'regions'
  | 'lore'
  | 'secrets';

interface LobbyCodexTabProps {
  saveData: SaveData;
  activeCharacter?: CharacterProfile;
}

const CODEX_CATEGORIES: Array<{ id: CodexCategory; label: string }> = [
  { id: 'weapons', label: 'Armas' },
  { id: 'powers', label: 'Poderes' },
  { id: 'elements', label: 'Elementos' },
  { id: 'creature_art', label: 'Artes Elementais' },
  { id: 'enemies', label: 'Inimigos' },
  { id: 'bosses', label: 'Chefes' },
  { id: 'regions', label: 'Regiões' },
  { id: 'lore', label: 'Crônicas' },
  { id: 'secrets', label: 'Segredos' },
];

const ELEMENT_GALLERY_ORDER: ElementId[] = [
  'sangue',
  'morte',
  'conhecimento',
  'energia',
  'medo',
];

const PRIMARY_ELEMENT_CREATURES = new Set<EnemyKind>([
  'fera_sanguinaria',
  'espectro_cinzento',
  'escriba_dourado',
  'centelha_caotica',
  'arauto_do_medo',
]);

function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatRunDate(ts: number): string {
  try {
    return new Date(ts).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export const LobbyCodexTab: React.FC<LobbyCodexTabProps> = ({
  saveData,
  activeCharacter,
}) => {
  const [subTab, setSubTab] = useState<CodexSubTab>('encyclopedia');
  const [category, setCategory] = useState<CodexCategory>('weapons');
  const [elementFilter, setElementFilter] = useState<ElementId | 'all'>('all');
  const [artFrameMode, setArtFrameMode] = useState<'animate' | 'frame0' | 'frame1'>('animate');

  const enemyKinds = Object.keys(ENEMY_CATALOG) as EnemyKind[];
  const bossIds = Object.keys(BOSS_CATALOG) as BossId[];
  const usedWeapons = saveData.codex.usedWeapons ?? [];
  const usedPowers = saveData.codex.usedPowers ?? [];
  const runHistory = saveData.records.runHistory ?? [];

  return (
    <div className="mx-auto max-w-5xl space-y-4 pb-2">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0e1521]/95 p-3">
        <div className="grid w-full grid-cols-3 gap-1.5 sm:flex sm:w-auto">
          {(
            [
              { id: 'encyclopedia', label: 'Enciclopédia', icon: BookOpen },
              { id: 'challenges', label: 'Desafios', icon: Trophy },
              { id: 'history', label: 'Histórico', icon: Clock },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                  active
                    ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                    : 'border-slate-800 bg-[#090e16] text-slate-300 hover:border-slate-600'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="font-mono-nums text-xs text-slate-300">
          Elites: {saveData.codex.elitesDefeated ?? 0} · Desafios:{' '}
          {saveData.completedChallenges.length}/{CHALLENGE_CATALOG.length} · Segredos:{' '}
          {saveData.codex.discoveredSecrets.length}/{SECRET_CODEX_CATALOG.length}
        </div>
      </div>

      {/* ENCYCLOPEDIA */}
      {subTab === 'encyclopedia' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-800 bg-[#0e1521]/95 p-3">
            {CODEX_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`min-h-[38px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
                  category === cat.id
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-slate-800 bg-[#090e16] text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {category === 'weapons' &&
              ALL_WEAPON_IDS.map((wid) => {
                const w = WEAPON_CATALOG[wid];
                const unlocked = saveData.unlockedWeapons.includes(wid);
                const ascDiscovered = unlocked || usedWeapons.includes(wid);
                const asc = getAscensionForWeapon(wid);
                return (
                  <div
                    key={wid}
                    className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-[#0a1019]">
                          <WeaponIcon id={wid} className="h-5 w-5" />
                        </div>
                        <h4 className="font-display truncate text-sm font-bold text-white">
                          {w.name} → <span className="text-amber-300">{w.evolvedName}</span>
                        </h4>
                      </div>
                      <span className="font-mono-nums shrink-0 text-[11px] text-slate-400">
                        {unlocked
                          ? `Arsenal Nv.${saveData.weaponLevels[wid] ?? 1}/${w.maxLevel}`
                          : 'Bloqueada'}
                      </span>
                    </div>
                    <div className="mt-1.5 text-[11px] font-semibold">
                      <span style={{ color: ELEMENT_CATALOG[w.element].color }}>
                        {ELEMENT_CATALOG[w.element].name}
                      </span>
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span style={{ color: CIRCLE_COLORS[1] }}>1º</span>
                      <span className="mx-1 text-slate-500">→</span>
                      <span style={{ color: CIRCLE_COLORS[4] }}>4º Círculo</span>
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span className="text-slate-400">
                        {w.category} · {w.rangeClass}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-300">{w.description}</p>
                    <div className="mt-1.5 text-[11px] text-sky-300">{w.specialText}</div>
                    {asc && (
                      <div className="mt-2 border-t border-slate-800/80 pt-2 text-[11px]">
                        <div className="font-semibold text-amber-300">
                          {ascDiscovered
                            ? `Ascensão Suprema: ${asc.ascendedName}`
                            : 'Ascensão Suprema: Forma Suprema Oculta'}
                        </div>
                        <div className="text-slate-400">
                          {ascDiscovered ? (
                            <>
                              Requisito em partida: {getAscensionRequirementHint(asc)} ·{' '}
                              {asc.transformationSummary}
                            </>
                          ) : (
                            <>
                              Requisito em partida: {getAscensionRequirementHint(asc)} · Desbloqueie ou utilize esta arma para revelar sua forma ascensa.
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

            {category === 'powers' &&
              ALL_POWER_IDS.map((pid) => {
                const pw = POWER_CATALOG[pid];
                const unlocked = saveData.unlockedPowers.includes(pid);
                const ascDiscovered = unlocked || usedPowers.includes(pid);
                const asc = getAscensionForPower(pid);
                const elDef = ELEMENT_CATALOG[pw.element];
                return (
                  <div
                    key={pid}
                    className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-[#0a1019]">
                          <PowerIcon id={pid} className="h-5 w-5" />
                        </div>
                        <h4
                          className="font-display truncate text-sm font-bold"
                          style={{ color: pw.accentColor }}
                        >
                          {pw.name}
                        </h4>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {pw.category} · {unlocked ? 'Desbloqueado' : 'Bloqueado'}
                      </span>
                    </div>
                    <div className="mt-1.5 text-[11px] font-semibold">
                      <span style={{ color: elDef.color }}>{elDef.name}</span>
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span style={{ color: CIRCLE_COLORS[1] }}>1º</span>
                      <span className="mx-1 text-slate-500">→</span>
                      <span style={{ color: CIRCLE_COLORS[4] }}>4º Círculo</span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-300">{pw.shortDesc}</p>
                    {asc && (
                      <div className="mt-2 border-t border-slate-800/80 pt-2 text-[11px]">
                        <div className="font-semibold text-amber-300">
                          {ascDiscovered
                            ? `Ascensão Suprema: ${asc.ascendedName}`
                            : 'Ascensão Suprema: Forma Suprema Oculta'}
                        </div>
                        <div className="text-slate-400">
                          {ascDiscovered ? (
                            <>
                              {getAscensionRequirementHint(asc)} · {asc.transformationSummary}
                            </>
                          ) : (
                            <>
                              {getAscensionRequirementHint(asc)} · Desbloqueie ou utilize este poder em combate para revelar sua Ascensão.
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

            {category === 'elements' && (
              <>
                <div className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4 md:col-span-2 space-y-1.5">
                  <h4 className="font-display text-sm font-bold text-amber-300">
                    Ciclo Elemental, Afinidades & Medo Primordial
                  </h4>
                  <p className="text-xs leading-relaxed text-slate-300">
                    Sangue supera Conhecimento · Conhecimento supera Energia · Energia supera Morte · Morte supera Sangue (<strong className="text-emerald-300">+32%</strong> em vantagem / <strong className="text-rose-300">-18%</strong> em desvantagem). A vantagem e a desvantagem também valem quando inimigos e chefes atingem a Sentinela.
                  </p>
                  <p className="text-xs leading-relaxed text-slate-300">
                    <strong className="text-sky-200">Afinidade Elemental &amp; Círculos de Poder:</strong> Toda arma e poder começa no <strong className="text-slate-200">1º Círculo</strong> em expedição e evolui até o <strong className="text-amber-300">4º Círculo</strong> conforme novas aquisições (até 6/6 e Ascensão Suprema), ganhando saltos expressivos de poder e aproveitando a afinidade elemental (<strong className="font-mono-nums text-amber-300">+8% a +44%</strong>).
                  </p>
                  <p className="text-xs leading-relaxed text-slate-100">
                    <strong className="text-white">Medo Primordial (Progressivo):</strong> Fora do ciclo dos quatro elementos (<strong className="font-mono-nums">1.0x</strong> neutro ao atacar e defender), não pode ser selecionado na criação de personagem — aparece apenas em poderes durante as expedições, onde é progressivo: cada ativação em combate soma <strong className="font-mono-nums text-white">+10 de dano</strong> e amplia sua eficácia.
                  </p>
                </div>

                {ALL_ELEMENT_IDS.map((eid) => {
                  const el = ELEMENT_CATALOG[eid];
                  return (
                    <div
                      key={eid}
                      className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4
                          className="font-display text-sm font-bold"
                          style={{ color: el.color }}
                        >
                          {el.name}
                        </h4>
                        <span className="text-[11px] text-slate-400">{el.tagline}</span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-300">{el.description}</p>
                      <div className="mt-2 text-[11px] text-sky-300">{el.effectHint}</div>
                    </div>
                  );
                })}

                <div className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4 md:col-span-2">
                  <h4 className="font-display text-sm font-bold text-sky-200">
                    Estados de Combate & Círculos
                  </h4>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {COMBAT_STATUS_CATALOG.map((st) => (
                      <div
                        key={st.id}
                        className="border-t border-slate-800/80 pt-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold" style={{ color: st.color }}>
                            {st.name}
                          </span>
                          <span className="text-[11px] text-slate-400">{st.target}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-300">{st.description}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4 md:col-span-2">
                  <h4 className="font-display text-sm font-bold text-amber-200">
                    Sinergias Paranormais e de Combate
                  </h4>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {SYNERGY_REGISTRY.map((syn) => (
                      <div
                        key={syn.id}
                        className="border-t border-slate-800/80 pt-2 text-xs"
                      >
                        <div className="font-bold" style={{ color: syn.accentColor }}>
                          {syn.name.replace('Sinergia: ', '')}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-300">
                          {syn.specialBehaviorText}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {category === 'creature_art' && (
              <div className="space-y-4 md:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0e1521]/95 p-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setElementFilter('all')}
                      className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                        elementFilter === 'all'
                          ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                          : 'border-slate-800 bg-[#090e16] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Todos ({enemyKinds.length})
                    </button>
                    {ELEMENT_GALLERY_ORDER.map((eid) => {
                      const el = ELEMENT_CATALOG[eid];
                      const count = enemyKinds.filter(
                        (k) => ENEMY_CATALOG[k].element === eid
                      ).length;
                      const active = elementFilter === eid;
                      return (
                        <button
                          key={eid}
                          type="button"
                          onClick={() => setElementFilter(eid)}
                          className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-slate-500 bg-slate-800/80 text-white'
                              : 'border-slate-800 bg-[#090e16] text-slate-400 hover:text-slate-200'
                          }`}
                          style={active ? { borderColor: el.color, color: el.color } : undefined}
                        >
                          {el.name} ({count})
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#090e16] p-1">
                    {(
                      [
                        { id: 'animate', label: 'Animado' },
                        { id: 'frame0', label: 'Quadro 1' },
                        { id: 'frame1', label: 'Quadro 2' },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setArtFrameMode(mode.id)}
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                          artFrameMode === mode.id
                            ? 'bg-sky-500/20 text-sky-200'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                {ELEMENT_GALLERY_ORDER.filter(
                  (eid) => elementFilter === 'all' || elementFilter === eid
                ).map((eid) => {
                  const el = ELEMENT_CATALOG[eid];
                  const creatures = enemyKinds
                    .filter((k) => ENEMY_CATALOG[k].element === eid)
                    .sort((a, b) => {
                      const aPrim = PRIMARY_ELEMENT_CREATURES.has(a) ? 0 : 1;
                      const bPrim = PRIMARY_ELEMENT_CREATURES.has(b) ? 0 : 1;
                      return aPrim - bPrim;
                    });
                  return (
                    <section
                      key={eid}
                      className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <Sparkles className="h-4 w-4" style={{ color: el.color }} />
                            <h4
                              className="font-display text-base font-bold"
                              style={{ color: el.color }}
                            >
                              Criaturas de {el.name}
                            </h4>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-400">{el.tagline}</p>
                        </div>
                        <div className="text-[11px] text-slate-300">
                          {el.strongAgainst && el.weakAgainst ? (
                            <>
                              Forte contra{' '}
                              <span
                                className="font-semibold"
                                style={{ color: ELEMENT_CATALOG[el.strongAgainst].color }}
                              >
                                {ELEMENT_CATALOG[el.strongAgainst].name}
                              </span>
                              <span className="mx-1.5 text-slate-600">·</span>
                              Fraco contra{' '}
                              <span
                                className="font-semibold"
                                style={{ color: ELEMENT_CATALOG[el.weakAgainst].color }}
                              >
                                {ELEMENT_CATALOG[el.weakAgainst].name}
                              </span>
                            </>
                          ) : (
                            <span className="text-slate-200">
                              Elemento neutro contra todos os demais
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {creatures.map((ek) => {
                          const e = ENEMY_CATALOG[ek];
                          const kills = saveData.codex.enemyKills[ek] ?? 0;
                          const discovered = saveData.codex.discoveredEnemies.includes(ek);
                          const isPrimary = PRIMARY_ELEMENT_CREATURES.has(ek);
                          return (
                            <div
                              key={ek}
                              className="flex flex-col rounded-xl border border-slate-800/90 bg-[#0a101b] p-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <h5 className="font-display text-sm font-bold text-white">
                                  {e.name}
                                </h5>
                                {isPrimary ? (
                                  <span
                                    className="rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                                    style={{
                                      borderColor: el.color,
                                      color: el.color,
                                    }}
                                  >
                                    Arquétipo
                                  </span>
                                ) : (
                                  <span className="font-mono-nums text-[10px] text-slate-400">
                                    {discovered ? `${kills} abates` : 'Não avistada'}
                                  </span>
                                )}
                              </div>

                              <div className="my-2.5 flex items-center justify-center rounded-lg border border-slate-800/90 bg-gradient-to-b from-slate-800/65 to-[#111929] py-3">
                                <CreatureSpriteCanvas
                                  kind={ek}
                                  size={96}
                                  animate={artFrameMode === 'animate'}
                                  frameOverride={
                                    artFrameMode === 'frame0'
                                      ? 0
                                      : artFrameMode === 'frame1'
                                        ? 1
                                        : undefined
                                  }
                                  alt={e.name}
                                />
                              </div>

                              <div
                                className="text-[11px] font-semibold"
                                style={{ color: el.color }}
                              >
                                {e.behaviorLabel}
                              </div>
                              <p className="mt-1 flex-1 text-xs leading-relaxed text-slate-300">
                                {e.lore}
                              </p>
                              <div className="font-mono-nums mt-2 flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px] text-slate-400">
                                <span>
                                  HP {e.hp} · Dano {e.damage}
                                </span>
                                <span className="text-amber-300">
                                  {kills} abates
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}

            {category === 'enemies' && (
              <>
                <div className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4 md:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-display text-sm font-bold text-amber-300">
                      Modificadores de Criaturas Elite
                    </h4>
                    <span className="font-mono-nums text-xs text-slate-400">
                      Elites Derrotados: {saveData.codex.elitesDefeated ?? 0}
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {ELITE_MODIFIER_CATALOG.map((mod) => (
                      <div
                        key={mod.id}
                        className="rounded-lg border border-slate-800/80 bg-[#090f18] p-2.5 text-xs"
                      >
                        <div className="flex items-center gap-1.5 font-bold" style={{ color: mod.accentColor }}>
                          <span
                            className="inline-block h-2 w-2 rounded-full"
                            style={{ backgroundColor: mod.accentColor }}
                          />
                          <span>{mod.name}</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                          {mod.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {enemyKinds.map((ek) => {
                  const e = ENEMY_CATALOG[ek];
                  const discovered = saveData.codex.discoveredEnemies.includes(ek);
                  const kills = saveData.codex.enemyKills[ek] ?? 0;
                  const elem = ELEMENT_CATALOG[e.element];
                  return (
                    <div
                      key={ek}
                      className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4"
                    >
                      <div className="flex items-start gap-3">
                        {discovered && (
                          <div className="flex shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-gradient-to-b from-slate-800/60 to-[#111929] p-1.5">
                            <CreatureSpriteCanvas kind={ek} size={60} alt={e.name} />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-display text-sm font-bold text-white">
                              {discovered ? e.name : 'Criatura Desconhecida'}
                            </h4>
                            <span className="font-mono-nums shrink-0 text-[11px] text-amber-300">
                              {kills} abates
                            </span>
                          </div>
                          {discovered ? (
                            <>
                              <div className="mt-1 text-xs font-semibold text-sky-300">
                                <span>{e.behaviorLabel}</span>
                                <span className="mx-1.5 text-slate-600">·</span>
                                <span style={{ color: elem.color }}>{elem.name}</span>
                              </div>
                              <p className="mt-1 text-xs text-slate-300">{e.lore}</p>
                              <div className="mt-1.5 text-[11px] text-emerald-300">
                                Fraqueza: {e.weaknessHint}
                              </div>
                              <div className="mt-1 text-[11px] text-slate-400">
                                Regiões:{' '}
                                {e.regions.map((rid) => REGION_CATALOG[rid].name).join(' · ')}
                              </div>
                              <div className="font-mono-nums mt-2 text-[11px] text-slate-400">
                                Vida Base: {e.hp} · Velocidade: {e.speed} · Dano: {e.damage}
                              </div>
                            </>
                          ) : (
                            <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                              <Lock className="h-3.5 w-3.5" />
                              Encontre esta criatura em uma expedição para registrar no Codex.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </>
            )}

            {category === 'bosses' &&
              bossIds.map((bid) => {
                const b = BOSS_CATALOG[bid];
                const defeated = saveData.defeatedBosses.includes(bid);
                const seen = defeated || saveData.codex.discoveredBosses.includes(bid);
                const prog = saveData.bossProgress[bid];
                return (
                  <div
                    key={bid}
                    className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4"
                  >
                    <div className="flex items-start gap-3">
                      {seen && (
                        <div className="flex shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-gradient-to-b from-slate-800/60 to-[#111929] p-1.5">
                          <CreatureSpriteCanvas bossId={bid} size={76} alt={b.name} />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4
                            className="font-display text-sm font-bold"
                            style={{ color: seen ? b.accentColor : '#64748b' }}
                          >
                            {seen ? b.name : 'Guardião Oculto'}
                          </h4>
                          <span className="text-[11px] font-semibold text-slate-400">
                            {defeated ? 'Derrotado' : seen ? 'Avistado' : 'Desconhecido'}
                          </span>
                        </div>
                        {seen ? (
                          <>
                            <div className="mt-0.5 text-[11px] font-semibold">
                              <span style={{ color: ELEMENT_CATALOG[getBossElement(bid)].color }}>
                                {ELEMENT_CATALOG[getBossElement(bid)].name}
                              </span>
                              <span className="mx-1.5 text-slate-600">·</span>
                              <span className="text-sky-300">
                                {b.category} · {b.title}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs text-slate-300">{b.lore}</p>
                            <div className="mt-2 space-y-1 border-t border-slate-800/80 pt-2 text-[11px]">
                              {b.phases.map((ph) => (
                                <div key={ph.phase} className="text-slate-300">
                                  <strong style={{ color: ph.auraColor }}>
                                    Fase {ph.phase}:
                                  </strong>{' '}
                                  {ph.name}
                                </div>
                              ))}
                            </div>
                            <div className="mt-2 border-t border-slate-800/80 pt-2 text-[11px] text-slate-400">
                              Ataques:{' '}
                              <span className="text-slate-200">
                                {b.attacks.map((a) => a.name).join(' · ')}
                              </span>
                            </div>
                            <div className="font-mono-nums mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-amber-300">
                              <span>Vida Base: {b.maxHp}</span>
                              <span>Recompensa Total: {b.fragmentReward} Frag.</span>
                              {prog && prog.defeats > 0 && (
                                <span className="text-emerald-300">
                                  Abates: {prog.defeats}
                                  {prog.bestKillTime !== null
                                    ? ` · Recorde: ${Math.round(prog.bestKillTime)}s`
                                    : ''}
                                  {prog.highestDifficultyCleared
                                    ? ` · ${DIFFICULTY_CATALOG[prog.highestDifficultyCleared].name}`
                                    : ''}
                                </span>
                              )}
                            </div>
                          </>
                        ) : (
                          <p className="mt-2 text-xs text-slate-500">
                            Sobreviva até o surgimento do chefe da região correspondente.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

            {category === 'regions' &&
              ALL_REGION_IDS.map((rid) => {
                const reg = REGION_CATALOG[rid];
                const unlocked = saveData.unlockedRegions.includes(rid);
                const bossKnown =
                  unlocked ||
                  saveData.defeatedBosses.includes(reg.bossId) ||
                  saveData.codex.discoveredBosses.includes(reg.bossId);
                return (
                  <div
                    key={rid}
                    className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-display text-sm font-bold text-white">
                        {reg.name}
                      </h4>
                      <span className="font-mono-nums text-[11px] text-amber-300">
                        {reg.fragmentMultiplier.toFixed(2)}x Frag. ·{' '}
                        {unlocked ? 'Aberta' : 'Bloqueada'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-300">{reg.description}</p>
                    <div className="mt-2 text-[11px] text-slate-400">
                      Guardião: {bossKnown ? BOSS_CATALOG[reg.bossId].name : 'Guardião Oculto'}
                    </div>
                  </div>
                );
              })}

            {category === 'lore' &&
              LORE_CATALOG.map((entry) => {
                const unlocked = (
                  saveData.codex.discoveredLore ?? ['lore_limiar_origem']
                ).includes(entry.id);
                return (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4
                        className="font-display text-sm font-bold"
                        style={{ color: unlocked ? entry.accentColor : '#64748b' }}
                      >
                        {unlocked ? entry.title : 'Crônica Bloqueada'}
                      </h4>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {entry.category}
                      </span>
                    </div>
                    {unlocked ? (
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {entry.content}
                      </p>
                    ) : (
                      <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                        <Lock className="h-3.5 w-3.5 shrink-0" />
                        <span>{entry.unlockHint}</span>
                      </div>
                    )}
                  </div>
                );
              })}

            {category === 'secrets' &&
              SECRET_CODEX_CATALOG.map((sec) => {
                const found = saveData.codex.discoveredSecrets.includes(sec.id);
                return (
                  <div
                    key={sec.id}
                    className={`rounded-xl border p-4 ${
                      found
                        ? 'border-amber-400/50 bg-[#141c2b]/95'
                        : 'border-slate-800 bg-[#0e1521]/95'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-display text-sm font-bold text-white">
                        {found ? sec.name : 'Registro Secreto'}
                      </h4>
                      <span
                        className={`text-[11px] font-bold ${
                          found ? 'text-emerald-300' : 'text-slate-500'
                        }`}
                      >
                        {found ? 'Descoberto' : 'Oculto'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-300">
                      {found ? sec.description : `Pista: ${sec.hint}`}
                    </p>
                    <div className="mt-1.5 text-[11px] text-amber-300">{sec.rewardText}</div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* CHALLENGES & ENDLESS RECORDS */}
      {subTab === 'challenges' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-cyan-500/35 bg-[#0d1624]/95 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-sm font-bold text-cyan-200">
                Recordes do Modo Infinito
              </h4>
              <span className="font-mono-nums text-xs text-slate-400">
                Expedições Infinitas: {saveData.records.endlessTotalRuns ?? 0}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
              <div className="rounded-lg border border-slate-800 bg-[#090f18] p-2.5">
                <div className="text-[11px] text-slate-400">Melhor Tempo</div>
                <div className="font-mono-nums mt-0.5 text-sm font-bold text-cyan-300">
                  {String(
                    Math.floor((saveData.records.endlessBestTime ?? 0) / 60)
                  ).padStart(2, '0')}
                  :
                  {String(
                    Math.floor((saveData.records.endlessBestTime ?? 0) % 60)
                  ).padStart(2, '0')}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090f18] p-2.5">
                <div className="text-[11px] text-slate-400">Bosses Derrotados</div>
                <div className="font-mono-nums mt-0.5 text-sm font-bold text-rose-300">
                  {saveData.records.endlessBestBosses ?? 0}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090f18] p-2.5">
                <div className="text-[11px] text-slate-400">Mais Abates</div>
                <div className="font-mono-nums mt-0.5 text-sm font-bold text-amber-300">
                  {saveData.records.endlessBestKills ?? 0}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090f18] p-2.5">
                <div className="text-[11px] text-slate-400">Região Recorde</div>
                <div className="mt-0.5 truncate text-xs font-bold text-slate-200">
                  {saveData.records.endlessBestRegion
                    ? REGION_CATALOG[saveData.records.endlessBestRegion]?.name ?? '—'
                    : '—'}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {CHALLENGE_CATALOG.map((ch) => {
              const done = saveData.completedChallenges.includes(ch.id);
              return (
                <div
                  key={ch.id}
                  className={`rounded-xl border p-4 ${
                    done
                      ? 'border-emerald-500/50 bg-[#0f1c1a]/95'
                      : 'border-slate-800 bg-[#0e1521]/95'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-display text-sm font-bold text-white">
                        {ch.name}
                      </h4>
                      <p className="mt-1 text-xs text-slate-300">{ch.description}</p>
                    </div>
                    <span
                      className={`font-mono-nums shrink-0 text-xs font-bold ${
                        done ? 'text-emerald-300' : 'text-cyan-300'
                      }`}
                    >
                      {done ? 'Concluído' : `+${ch.rewardFragments} Frag.`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MATCH HISTORY & LIFETIME STATS */}
      {subTab === 'history' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-sm font-bold text-white sm:text-base">
                  Estatísticas Gerais{' '}
                  {activeCharacter ? `· ${activeCharacter.name}` : ''}
                </h4>
                <p className="text-xs text-slate-400">
                  Registros acumulados e últimas {runHistory.length} expedições deste personagem.
                </p>
              </div>
              <span className="font-mono-nums text-xs text-cyan-300">
                Fragmentos Ganhos: {saveData.records.totalFragmentsEarned.toLocaleString('pt-BR')}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 text-center sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-lg border border-slate-800 bg-[#090f18] p-2.5">
                <div className="text-[11px] text-slate-400">Partidas</div>
                <div className="font-mono-nums mt-0.5 text-sm font-bold text-slate-100">
                  {saveData.records.totalRuns}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090f18] p-2.5">
                <div className="text-[11px] text-slate-400">Dano Total</div>
                <div className="font-mono-nums mt-0.5 text-sm font-bold text-amber-300">
                  {(saveData.records.totalDamageDealt ?? 0).toLocaleString('pt-BR')}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090f18] p-2.5">
                <div className="text-[11px] text-slate-400">Maior Dano/Run</div>
                <div className="font-mono-nums mt-0.5 text-sm font-bold text-orange-300">
                  {(saveData.records.bestDamage ?? 0).toLocaleString('pt-BR')}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090f18] p-2.5">
                <div className="text-[11px] text-slate-400">Total Abates</div>
                <div className="font-mono-nums mt-0.5 text-sm font-bold text-rose-300">
                  {saveData.records.totalKills.toLocaleString('pt-BR')}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090f18] p-2.5">
                <div className="text-[11px] text-slate-400">Melhor Tempo</div>
                <div className="font-mono-nums mt-0.5 text-sm font-bold text-sky-300">
                  {formatDuration(saveData.records.bestTime)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090f18] p-2.5">
                <div className="text-[11px] text-slate-400">Maior Abates/Run</div>
                <div className="font-mono-nums mt-0.5 text-sm font-bold text-emerald-300">
                  {saveData.records.bestKills.toLocaleString('pt-BR')}
                </div>
              </div>
            </div>
          </div>

          {runHistory.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-6 text-center text-xs text-slate-400">
              Nenhuma expedição finalizada ainda para este personagem. Entre no Portal para registrar suas estatísticas de combate!
            </div>
          ) : (
            <div className="space-y-2.5">
              {runHistory.map((run) => {
                const regName = REGION_CATALOG[run.regionId]?.name ?? run.regionId;
                const diffName = DIFFICULTY_CATALOG[run.difficultyId]?.name ?? run.difficultyId;
                const outcomeLabel =
                  run.outcome === 'endless'
                    ? `Modo Infinito${run.endlessStageReached ? ` · Estágio ${run.endlessStageReached}` : ''}`
                    : run.outcome === 'victory'
                      ? 'Vitória'
                      : run.outcome === 'extracted'
                        ? 'Retorno Seguro'
                        : 'Derrota';
                const outcomeClass =
                  run.outcome === 'endless'
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                    : run.outcome === 'victory'
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                      : run.outcome === 'extracted'
                        ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                        : 'border-rose-500/45 bg-rose-500/15 text-rose-200';

                return (
                  <div
                    key={run.id}
                    className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-bold ${outcomeClass}`}
                        >
                          {outcomeLabel}
                        </span>
                        <span className="font-display text-sm font-bold text-white">
                          {regName}
                        </span>
                        <span className="text-[11px] text-slate-400">· {diffName}</span>
                      </div>
                      <span className="font-mono-nums text-[11px] text-slate-400">
                        {formatRunDate(run.timestamp)}
                      </span>
                    </div>

                    <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3 lg:grid-cols-6">
                      <div>
                        <div className="text-[10px] text-slate-400">Tempo</div>
                        <div className="font-mono-nums font-bold text-slate-100">
                          {formatDuration(run.elapsedTime)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Nível</div>
                        <div className="font-mono-nums font-bold text-sky-300">
                          {run.levelReached}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Abates</div>
                        <div className="font-mono-nums font-bold text-amber-300">
                          {run.kills}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Dano Causado</div>
                        <div className="font-mono-nums font-bold text-orange-300">
                          {run.totalDamageDealt.toLocaleString('pt-BR')}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Bosses / Elites</div>
                        <div className="font-mono-nums font-bold text-rose-300">
                          {run.bossesDefeated} / {run.elitesDefeated}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Fragmentos</div>
                        <div className="font-mono-nums font-bold text-cyan-300">
                          +{run.fragmentsEarned}
                        </div>
                      </div>
                    </div>

                    {(run.topWeaponName || run.topPowerName || run.damageTaken > 0) && (
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-800/70 pt-2 text-[11px] text-slate-300">
                        {run.topWeaponName && (
                          <span>
                            Arma Destaque:{' '}
                            <strong className="text-sky-300">{run.topWeaponName}</strong>{' '}
                            <span className="font-mono-nums text-slate-400">
                              ({run.topWeaponDamage.toLocaleString('pt-BR')})
                            </span>
                          </span>
                        )}
                        {run.topPowerName && (
                          <span>
                            Poder Destaque:{' '}
                            <strong className="text-purple-300">{run.topPowerName}</strong>{' '}
                            <span className="font-mono-nums text-slate-400">
                              ({run.topPowerDamage.toLocaleString('pt-BR')})
                            </span>
                          </span>
                        )}
                        <span>
                          Dano Sofrido:{' '}
                          <strong className="font-mono-nums text-rose-300">
                            {run.damageTaken.toLocaleString('pt-BR')}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
