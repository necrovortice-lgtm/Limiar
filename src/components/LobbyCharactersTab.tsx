import React, { useMemo, useState } from 'react';
import {
  Check,
  Flame,
  Hourglass,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  UserCheck,
  Users,
  X,
  Zap,
  BookOpen,
} from 'lucide-react';
import {
  ELEMENT_CATALOG,
  SELECTABLE_ELEMENT_IDS,
  type SelectableElementId,
} from '../game/elements';
import { ALL_PERMANENT_STAT_IDS } from '../game/metaUpgrades';
import type { CharacterProfile, CharacterStore } from '../game/progressionTypes';
import {
  getCharacterXpRequired,
  isCharacterEvolved,
} from '../game/storage';

interface LobbyCharactersTabProps {
  store: CharacterStore;
  activeCharacter: CharacterProfile;
  onSelectCharacter: (id: string) => void;
  onCreateCharacter: (name: string, element: SelectableElementId) => void;
  onRenameCharacter: (
    id: string,
    newName: string
  ) => { ok: true } | { ok: false; error: string };
  onDeleteCharacter: (id: string) => void;
}

function ElementIcon({
  id,
  className,
}: {
  id: SelectableElementId;
  className?: string;
}) {
  const color = ELEMENT_CATALOG[id].color;
  switch (id) {
    case 'sangue':
      return <Flame className={className} style={{ color }} />;
    case 'morte':
      return <Hourglass className={className} style={{ color }} />;
    case 'conhecimento':
      return <BookOpen className={className} style={{ color }} />;
    case 'energia':
      return <Zap className={className} style={{ color }} />;
  }
}

function formatTime(seconds: number): string {
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const LobbyCharactersTab: React.FC<LobbyCharactersTabProps> = ({
  store,
  activeCharacter,
  onSelectCharacter,
  onCreateCharacter,
  onRenameCharacter,
  onDeleteCharacter,
}) => {
  const [newName, setNewName] = useState('');
  const [newElement, setNewElement] = useState<SelectableElementId>('sangue');
  const [nameError, setNameError] = useState<string | null>(null);
  const [inspectedId, setInspectedId] = useState<string>(activeCharacter.id);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);

  const inspectedCharacter = useMemo(() => {
    return (
      store.characters.find((c) => c.id === inspectedId) ?? activeCharacter
    );
  }, [store.characters, inspectedId, activeCharacter]);

  const activeElemDef = ELEMENT_CATALOG[activeCharacter.element];
  const inspectedElemDef = ELEMENT_CATALOG[inspectedCharacter.element];
  const inspectedXpReq = getCharacterXpRequired(inspectedCharacter.characterLevel);
  const inspectedXpPct = Math.max(
    0,
    Math.min(100, (inspectedCharacter.characterXp / Math.max(1, inspectedXpReq)) * 100)
  );
  const inspectedEvolved = isCharacterEvolved(inspectedCharacter);
  const inspectedStatTotal = ALL_PERMANENT_STAT_IDS.reduce(
    (sum, sid) => sum + (inspectedCharacter.saveData.statUpgrades[sid] ?? 0),
    0
  );

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim().replace(/\s+/g, ' ');
    if (trimmed.length < 2) {
      setNameError('Informe um nome com pelo menos 2 caracteres.');
      return;
    }
    setNameError(null);
    onCreateCharacter(trimmed, newElement);
    setNewName('');
  };

  const handleStartRename = () => {
    setRenamingId(inspectedCharacter.id);
    setRenameDraft(inspectedCharacter.name);
    setRenameError(null);
  };

  const handleConfirmRename = () => {
    const res = onRenameCharacter(inspectedCharacter.id, renameDraft);
    if (!res.ok) {
      setRenameError(res.error);
      return;
    }
    setRenamingId(null);
    setRenameError(null);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4 pb-2 [@media(max-height:460px)]:space-y-2.5">
      {/* Active Character Banner */}
      <div className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4 [@media(max-height:460px)]:p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-[#090e16]"
              style={{ borderColor: `${activeElemDef.color}70` }}
            >
              <ElementIcon id={activeCharacter.element} className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-bold text-white sm:text-lg">
                  {activeCharacter.name}
                </h2>
                <span
                  className="rounded border px-2 py-0.5 text-[11px] font-bold"
                  style={{
                    borderColor: `${activeElemDef.color}65`,
                    color: activeElemDef.color,
                    backgroundColor: `${activeElemDef.color}18`,
                  }}
                >
                  {activeElemDef.name}
                </span>
                <span className="font-mono-nums text-xs font-bold text-amber-300">
                  Nv. {activeCharacter.characterLevel}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Personagem ativo para o Santuário, Arsenal e Expedições ·{' '}
                {store.characters.length} Sentinela(s) salvos
              </p>
            </div>
          </div>

          <div className="font-mono-nums flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span>
              Fragmentos:{' '}
              <strong className="text-cyan-300">
                {activeCharacter.saveData.fragments}
              </strong>
            </span>
            <span>
              Chefes:{' '}
              <strong className="text-amber-300">
                {activeCharacter.saveData.defeatedBosses.length}/6
              </strong>
            </span>
            <span>
              Expedições:{' '}
              <strong className="text-slate-100">
                {activeCharacter.saveData.records.totalRuns}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Roster + Details & Character Creation */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Saved Characters List + Selected Detail */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-sky-300" />
                <h3 className="font-display text-sm font-bold text-white sm:text-base">
                  Sentinelas Salvos ({store.characters.length})
                </h3>
              </div>
              <span className="text-[11px] text-slate-400">
                Progressão independente por personagem
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {store.characters.map((char) => {
                const isActive = char.id === activeCharacter.id;
                const isInspected = char.id === inspectedCharacter.id;
                const elDef = ELEMENT_CATALOG[char.element];
                const evolved = isCharacterEvolved(char);

                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => {
                      setInspectedId(char.id);
                      setConfirmDeleteId(null);
                      setRenamingId(null);
                      setRenameError(null);
                    }}
                    className={`flex min-h-[78px] flex-col justify-between rounded-lg border p-3 text-left transition-colors [@media(max-height:460px)]:min-h-[64px] [@media(max-height:460px)]:p-2.5 ${
                      isActive
                        ? 'border-amber-400/75 bg-[#152033]'
                        : isInspected
                          ? 'border-sky-400/70 bg-[#111b2a]'
                          : 'border-slate-800 bg-[#090e16] hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <ElementIcon
                          id={char.element}
                          className="h-4 w-4 shrink-0"
                        />
                        <span className="truncate text-sm font-bold text-white">
                          {char.name}
                        </span>
                      </div>
                      {isActive && (
                        <span className="flex shrink-0 items-center gap-1 text-[11px] font-bold text-amber-300">
                          <Check className="h-3.5 w-3.5" />
                          Ativo
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold" style={{ color: elDef.color }}>
                        {elDef.name} ·{' '}
                        <span className="font-mono-nums text-slate-200">
                          Nv. {char.characterLevel}
                        </span>
                      </span>
                      <span className="font-mono-nums text-slate-400">
                        {evolved ? 'Evoluído' : 'Recém-criado'} ·{' '}
                        {char.saveData.fragments} Frag.
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inspected Character Details */}
          <div className="rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4 [@media(max-height:460px)]:p-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-[#090e16]"
                  style={{ borderColor: `${inspectedElemDef.color}70` }}
                >
                  <ElementIcon
                    id={inspectedCharacter.element}
                    className="h-5 w-5"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  {renamingId === inspectedCharacter.id ? (
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="text"
                          maxLength={24}
                          value={renameDraft}
                          onChange={(e) => {
                            setRenameDraft(e.target.value);
                            if (renameError) setRenameError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleConfirmRename();
                            } else if (e.key === 'Escape') {
                              setRenamingId(null);
                              setRenameError(null);
                            }
                          }}
                          aria-label="Novo nome do personagem"
                          className="min-h-[38px] flex-1 rounded-lg border border-sky-400/70 bg-[#090e16] px-2.5 text-sm font-semibold text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleConfirmRename}
                          aria-label="Salvar novo nome"
                          className="flex h-[38px] items-center gap-1 rounded-lg bg-emerald-500 px-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                        >
                          <Check className="h-4 w-4" />
                          Salvar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(null);
                            setRenameError(null);
                          }}
                          aria-label="Cancelar renomeação"
                          className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-slate-700 bg-[#090e16] text-slate-300 hover:text-white"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      {renameError && (
                        <p className="mt-1 text-[11px] font-semibold text-rose-400">
                          {renameError}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-white">
                        {inspectedCharacter.name}
                      </h3>
                      <button
                        type="button"
                        onClick={handleStartRename}
                        aria-label={`Renomear ${inspectedCharacter.name}`}
                        title="Renomear personagem"
                        className="flex min-h-[28px] items-center gap-1 rounded-md border border-slate-700 bg-[#090e16] px-2 text-[11px] font-semibold text-sky-300 hover:border-sky-400/70 hover:text-white"
                      >
                        <Pencil className="h-3 w-3" />
                        Renomear
                      </button>
                      <span
                        className="rounded border px-2 py-0.5 text-[11px] font-bold"
                        style={{
                          borderColor: `${inspectedElemDef.color}65`,
                          color: inspectedElemDef.color,
                        }}
                      >
                        {inspectedElemDef.name}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {inspectedEvolved ? 'Evoluído' : 'Recém-criado'}
                      </span>
                    </div>
                  )}
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    Forte contra{' '}
                    <strong className="text-emerald-300">
                      {inspectedElemDef.strongAgainst
                        ? ELEMENT_CATALOG[inspectedElemDef.strongAgainst].name
                        : '—'}
                    </strong>{' '}
                    (+32%) · Fraco contra{' '}
                    <strong className="text-rose-300">
                      {inspectedElemDef.weakAgainst
                        ? ELEMENT_CATALOG[inspectedElemDef.weakAgainst].name
                        : '—'}
                    </strong>{' '}
                    (-18%)
                  </div>
                </div>
              </div>

              <div className="font-mono-nums text-right">
                <div className="text-xs font-bold text-amber-300">
                  Nível {inspectedCharacter.characterLevel}
                </div>
                <div className="text-[11px] text-slate-400">
                  XP {inspectedCharacter.characterXp}/{inspectedXpReq}
                </div>
              </div>
            </div>

            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-xs bg-slate-900">
              <div
                className="h-full transition-[width] duration-200"
                style={{
                  width: `${inspectedXpPct}%`,
                  backgroundColor: inspectedElemDef.color,
                }}
              />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div className="rounded-lg border border-slate-800 bg-[#090e16] p-2.5">
                <div className="text-[11px] text-slate-400">Fragmentos</div>
                <div className="font-mono-nums mt-0.5 font-bold text-cyan-300">
                  {inspectedCharacter.saveData.fragments}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090e16] p-2.5">
                <div className="text-[11px] text-slate-400">Armas / Poderes</div>
                <div className="font-mono-nums mt-0.5 font-bold text-slate-100">
                  {inspectedCharacter.saveData.unlockedWeapons.length}A ·{' '}
                  {inspectedCharacter.saveData.unlockedPowers.length}P
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090e16] p-2.5">
                <div className="text-[11px] text-slate-400">Melhorias Perm.</div>
                <div className="font-mono-nums mt-0.5 font-bold text-amber-300">
                  {inspectedStatTotal} níveis
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090e16] p-2.5">
                <div className="text-[11px] text-slate-400">Recordes</div>
                <div className="font-mono-nums mt-0.5 font-bold text-emerald-300">
                  {formatTime(inspectedCharacter.saveData.records.bestTime)} ·{' '}
                  {inspectedCharacter.saveData.records.bestKills} ab.
                </div>
              </div>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={inspectedCharacter.id === activeCharacter.id}
                onClick={() => onSelectCharacter(inspectedCharacter.id)}
                className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-bold whitespace-nowrap transition-colors ${
                  inspectedCharacter.id === activeCharacter.id
                    ? 'border border-amber-400/40 bg-amber-500/10 text-amber-300'
                    : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                }`}
              >
                <UserCheck className="h-4 w-4 shrink-0" />
                {inspectedCharacter.id === activeCharacter.id
                  ? 'Personagem Ativo'
                  : 'Selecionar para Jogar'}
              </button>

              {confirmDeleteId === inspectedCharacter.id ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="min-h-[44px] rounded-lg border border-slate-700 bg-[#090e16] px-3 text-xs font-semibold text-slate-200 whitespace-nowrap"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteCharacter(inspectedCharacter.id);
                      setConfirmDeleteId(null);
                    }}
                    className="min-h-[44px] rounded-lg bg-rose-600 px-3 text-xs font-bold text-white whitespace-nowrap hover:bg-rose-500"
                  >
                    Confirmar Remoção
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={store.characters.length <= 1}
                  onClick={() => setConfirmDeleteId(inspectedCharacter.id)}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-3.5 text-xs font-bold whitespace-nowrap transition-colors ${
                    store.characters.length <= 1
                      ? 'border-slate-800 bg-slate-900/50 text-slate-600'
                      : 'border-rose-900/70 bg-rose-950/30 text-rose-300 hover:bg-rose-950/60'
                  }`}
                >
                  <Trash2 className="h-4 w-4 shrink-0" />
                  Remover
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Create New Character */}
        <form
          onSubmit={handleCreateSubmit}
          className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0e1521]/95 p-4 lg:col-span-5 [@media(max-height:460px)]:p-3"
        >
          <div className="space-y-3">
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Criar Novo Personagem
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Novos personagens começam do zero no nível 1, com arsenal, fragmentos e registros próprios.
              </p>
            </div>

            <div>
              <label
                htmlFor="character-name-input"
                className="block text-xs font-semibold text-slate-300"
              >
                Nome do Sentinela
              </label>
              <input
                id="character-name-input"
                type="text"
                maxLength={24}
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                placeholder="Ex: Kael da Vigília"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-700 bg-[#090e16] px-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              {nameError && (
                <p className="mt-1 text-xs font-semibold text-rose-400">
                  {nameError}
                </p>
              )}
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-300">
                Elemento Permanente (4 Elementos Disponíveis)
              </div>
              <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                {SELECTABLE_ELEMENT_IDS.map((eid) => {
                  const el = ELEMENT_CATALOG[eid];
                  const selected = newElement === eid;
                  return (
                    <button
                      key={eid}
                      type="button"
                      onClick={() => setNewElement(eid)}
                      className={`flex flex-col rounded-lg border p-2.5 text-left transition-colors ${
                        selected
                          ? 'bg-[#141f31]'
                          : 'border-slate-800 bg-[#090e16] hover:border-slate-600'
                      }`}
                      style={
                        selected ? { borderColor: el.color } : undefined
                      }
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="flex items-center gap-1.5 text-xs font-bold"
                          style={{ color: el.color }}
                        >
                          <ElementIcon id={eid} className="h-4 w-4 shrink-0" />
                          {el.name}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          &gt; {el.strongAgainst ? ELEMENT_CATALOG[el.strongAgainst].shortName : ''} · &lt;{' '}
                          {el.weakAgainst ? ELEMENT_CATALOG[el.weakAgainst].shortName : ''}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-slate-300">
                        {el.tagline}. Afinidade (+8% a +44%) em armas e poderes de {el.name}.
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primordial Medo Exclusion Explanation */}
            <div className="rounded-lg border border-slate-200/35 bg-slate-100/10 p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>Medo — Força Primordial</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-200">
                O <strong className="text-white">Medo</strong> não pode ser escolhido como elemento inicial de personagem. Seus poderes surgem durante as expedições, são neutros contra todos os outros elementos e amplificam poderes paranormais.
              </p>
            </div>
          </div>

          <button
            type="submit"
            className="font-display mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-sky-400/60 bg-sky-500 px-4 text-sm font-bold text-slate-950 whitespace-nowrap transition-colors hover:bg-sky-400"
          >
            <Plus className="h-4 w-4 shrink-0" />
            Criar Personagem
          </button>
        </form>
      </div>
    </div>
  );
};
