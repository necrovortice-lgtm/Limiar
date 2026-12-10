import React from 'react';
import {
  CloudFog,
  Eye,
  Flame,
  Gauge,
  Link2,
  Pause,
  Skull,
  Sparkles,
  Sword,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { FixedSkillId } from '../game/elementalSkills';
import { ELEMENT_CATALOG } from '../game/elements';
import type { JoystickSizeOption } from '../game/progressionTypes';
import type { HUDState } from '../game/types';
import { VirtualJoystick } from './VirtualJoystick';

interface GameHUDProps {
  hud: HUDState;
  joystickSize?: JoystickSizeOption;
  joystickSensitivity?: number;
  onJoystickMove: (nx: number, ny: number) => void;
  onTriggerFixedSkill: (slot: 0 | 1) => void;
  onPause: () => void;
  onToggleMute: () => void;
}

function formatTime(seconds: number): string {
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function renderFixedSkillIcon(id: FixedSkillId, color: string) {
  const cls = 'relative z-10 h-6 w-6 sm:h-7 sm:w-7';
  const style = { color };
  switch (id) {
    case 'vinculo_sangue':
      return <Link2 className={cls} style={style} />;
    case 'garra_sangue':
      return <Sword className={cls} style={style} />;
    case 'decadencia':
      return <CloudFog className={cls} style={style} />;
    case 'velocidade_mortal':
      return <Gauge className={cls} style={style} />;
    case 'teleporte_sombras':
      return <Eye className={cls} style={style} />;
    case 'controle_mental':
      return <Sparkles className={cls} style={style} />;
    case 'eco_dolor':
      return <Flame className={cls} style={style} />;
    case 'bencao_maldita':
    default:
      return <Zap className={cls} style={style} />;
  }
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  joystickSize = 'normal',
  joystickSensitivity = 1,
  onJoystickMove,
  onTriggerFixedSkill,
  onPause,
  onToggleMute,
}) => {
  const hpPercent = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const xpPercent = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));
  const bossHpPercent = hud.boss
    ? Math.max(0, Math.min(100, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100))
    : 0;
  const bossShieldPercent = hud.boss
    ? Math.max(0, Math.min(100, (hud.boss.shield / Math.max(1, hud.boss.maxHp)) * 100))
    : 0;

  const activeBuffs: Array<{ label: string; color: string }> = [];
  if (hud.shield > 0) activeBuffs.push({ label: `Proteção ${hud.shield}`, color: '#fb7185' });
  if (hud.tempRegenActive) activeBuffs.push({ label: 'Regen', color: '#4ade80' });
  if (hud.curseActive) activeBuffs.push({ label: 'Lâmina', color: '#fbbf24' });
  if (hud.cinerariaActive) activeBuffs.push({ label: 'Cinerária', color: '#f8fafc' });
  if (hud.coincidenceActive) activeBuffs.push({ label: 'Sorte', color: '#38bdf8' });

  const bossElementDef = hud.boss ? ELEMENT_CATALOG[hud.boss.element ?? 'medo'] : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Top XP Bar + Perimeter Status Strip */}
      <div className="w-full">
        {/* Full-width top XP bar */}
        <div className="relative h-2.5 w-full border-b border-slate-800 bg-[#090d14] sm:h-3">
          <div
            className="h-full bg-gradient-to-r from-sky-600 via-cyan-400 to-amber-300 transition-[width] duration-150"
            style={{ width: `${xpPercent}%` }}
          />
        </div>

        {/* Upper HUD Strip: Sentinel status (left) + Survival timer/kills (center/right) */}
        <div className="flex items-start justify-between gap-2 px-3 pt-1.5 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:grid sm:grid-cols-[1fr_auto_1fr] sm:px-5 sm:pt-2.5 [@media(max-height:460px)]:pt-1">
          {/* Left: Character, Level & HP readout (compact, no weapon/power icon rows) */}
          <div className="flex max-w-[52vw] flex-col items-start sm:max-w-xs sm:justify-self-start">
            <div className="flex flex-col gap-0.5 rounded-lg border border-slate-800/90 bg-[#0d131d]/88 px-2.5 py-1 sm:gap-1 sm:px-3 sm:py-1.5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-0.5 text-[10px] sm:pb-1 sm:text-[11px]">
                <span className="truncate font-semibold text-slate-200">
                  {hud.characterName} · Nv.{hud.characterLevel}
                </span>
                <span
                  className="shrink-0 font-bold"
                  style={{ color: ELEMENT_CATALOG[hud.playerElement].color }}
                >
                  {ELEMENT_CATALOG[hud.playerElement].name}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2.5 text-xs sm:gap-3 sm:text-sm">
                <span className="font-display whitespace-nowrap font-bold text-sky-300">
                  Nível {hud.level}
                </span>
                <span
                  className={`font-mono-nums whitespace-nowrap text-xs font-semibold ${
                    hpPercent > 35 ? 'text-emerald-300' : 'text-rose-400'
                  }`}
                >
                  Vida {hud.hp}/{hud.maxHp}
                </span>
              </div>
              {activeBuffs.length > 0 && (
                <div className="font-mono-nums flex flex-wrap items-center gap-x-1.5 text-[10px] font-semibold">
                  {activeBuffs.map((bf, bIdx) => (
                    <React.Fragment key={bf.label}>
                      {bIdx > 0 && (
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                      )}
                      <span style={{ color: bf.color }}>{bf.label}</span>
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Center: Survival Timer, Kills & Region */}
          <div className="flex shrink-0 flex-col items-center gap-0.5 sm:gap-1 sm:justify-self-center">
            <div className="flex items-center gap-2.5 rounded-lg border border-slate-800/90 bg-[#0d131d]/88 px-3 py-1 sm:gap-5 sm:px-5 sm:py-1.5">
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-medium text-slate-400 sm:text-xs">
                  Tempo
                </span>
                <span className="font-mono-nums text-sm font-bold leading-tight text-slate-100 sm:text-lg [@media(max-height:460px)]:text-sm">
                  {formatTime(hud.elapsedTime)}
                </span>
              </div>

              <div className="h-6 w-px bg-slate-700/80" aria-hidden="true" />

              <div className="flex items-center gap-1.5">
                <Skull className="h-4 w-4 text-amber-400 sm:h-5 sm:w-5" />
                <div className="flex flex-col">
                  <span className="text-[10px] font-medium text-slate-400 sm:text-xs">
                    Derrotados
                  </span>
                  <span className="font-mono-nums text-sm font-bold leading-tight text-amber-300 sm:text-base [@media(max-height:460px)]:text-sm">
                    {hud.kills}
                  </span>
                </div>
              </div>
            </div>
            <span className="hidden text-[11px] font-medium text-slate-300/85 sm:inline [@media(max-height:460px)]:hidden">
              {hud.regionName} · {hud.difficultyName}
              {hud.endlessMode ? ' · Infinito' : ''}
            </span>
            {hud.endlessMode && hud.endless && (
              <div className="font-mono-nums flex flex-wrap items-center justify-center gap-x-1.5 text-[10px] font-medium text-cyan-200/95 sm:text-[11px]">
                <span>Estágio {hud.endless.stage}</span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span
                  className={
                    hud.endless.bossApproachingSoon
                      ? 'font-bold text-amber-300'
                      : 'text-slate-300'
                  }
                >
                  {hud.boss
                    ? `Ciclo ${hud.boss.endlessCycle ?? hud.endless.bossesDefeated + 1}`
                    : `Chefe em ${formatTime(hud.endless.nextBossInSeconds)}`}
                </span>
              </div>
            )}
          </div>

          <div className="hidden sm:block" aria-hidden="true" />
        </div>

        {/* Lower-Upper Band: Centered Boss Bar / Events + Right-Edge Vertical Pause & Mute */}
        <div className="relative mt-1.5 w-full px-3 sm:mt-2 sm:px-5 [@media(max-height:460px)]:mt-1">
          {/* Right-Edge Compact Vertical Utility Stack (Pause above Audio, icon-only, 44px touch targets) */}
          <div className="pointer-events-auto absolute right-2.5 top-0 z-20 flex flex-col items-center gap-1.5 sm:right-5 sm:gap-2">
            <button
              type="button"
              onClick={onPause}
              aria-label="Pausar jogo"
              title="Pausar"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-700/85 bg-[#0d131d]/84 text-slate-200 transition-colors hover:border-amber-400/60 hover:text-white active:scale-95"
            >
              <Pause className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={hud.muted ? 'Ativar som' : 'Silenciar som'}
              title={hud.muted ? 'Ativar som' : 'Silenciar som'}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-700/85 bg-[#0d131d]/84 text-slate-200 transition-colors hover:border-sky-400/60 hover:text-white active:scale-95"
            >
              {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>

          {/* Centered Upper Boss Bar (compact, right below top HUD strip, clear of right-edge controls) */}
          {hud.boss && (
            <div className="mx-auto w-full max-w-[calc(100%-7.25rem)] sm:max-w-md">
              <div
                className="rounded-lg border bg-[#0d121b]/94 px-3 py-1.5 shadow-lg sm:px-3.5 sm:py-2 [@media(max-height:460px)]:py-1"
                style={{ borderColor: `${hud.boss.auraColor}80` }}
              >
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <div className="min-w-0 truncate">
                    <span className="font-display font-bold text-white">
                      {hud.boss.name}
                    </span>
                    {bossElementDef && (
                      <span
                        className="ml-1.5 text-[10px] font-bold sm:text-[11px]"
                        style={{ color: bossElementDef.color }}
                      >
                        · {bossElementDef.name}
                      </span>
                    )}
                    {hud.boss.endlessCycle && (
                      <span className="font-mono-nums ml-1.5 text-[10px] font-bold text-cyan-300 sm:text-[11px]">
                        Ciclo {hud.boss.endlessCycle}
                      </span>
                    )}
                    <span
                      className="ml-1.5 text-[10px] font-semibold sm:text-[11px]"
                      style={{ color: hud.boss.auraColor }}
                    >
                      · Fase {hud.boss.phase}
                    </span>
                  </div>
                  <span className="font-mono-nums shrink-0 text-[10px] font-semibold text-rose-300 sm:text-[11px]">
                    {hud.boss.hp}/{hud.boss.maxHp}
                    {hud.boss.shield > 0 && (
                      <span className="ml-1 text-sky-300">+{hud.boss.shield}</span>
                    )}
                  </span>
                </div>

                {/* Health bar with explicit 35% and 70% Phase Transition Markers */}
                <div className="relative mt-1 h-2.5 w-full overflow-hidden rounded-sm bg-slate-900">
                  <div
                    className="h-full transition-[width] duration-150"
                    style={{
                      width: `${bossHpPercent}%`,
                      backgroundColor: hud.boss.auraColor,
                    }}
                  />
                  {hud.boss.shield > 0 && (
                    <div
                      className="absolute inset-y-0 left-0 bg-sky-400/55 transition-[width] duration-150"
                      style={{ width: `${bossShieldPercent}%` }}
                    />
                  )}
                  <div
                    className="pointer-events-none absolute inset-y-0 w-0.5 bg-slate-950/90"
                    style={{ left: '35%' }}
                    aria-hidden="true"
                  />
                  <div
                    className="pointer-events-none absolute inset-y-0 w-0.5 bg-slate-950/90"
                    style={{ left: '70%' }}
                    aria-hidden="true"
                  />
                </div>

                {(hud.boss.activeAttackName ||
                  hud.boss.activeEventName ||
                  hud.boss.isVulnerable ||
                  hud.boss.shield > 0) && (
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                    {hud.boss.isVulnerable ? (
                      <span className="font-bold text-emerald-300">
                        Vulnerável (+25% dano)
                      </span>
                    ) : hud.boss.activeAttackName ? (
                      <span className="font-semibold text-amber-300">
                        Preparando: {hud.boss.activeAttackName}
                      </span>
                    ) : (
                      <span className="truncate text-slate-400">
                        {hud.boss.phaseName.split('·')[0].trim()} · {hud.boss.difficultyName}
                      </span>
                    )}
                    <div className="flex items-center gap-2">
                      {hud.boss.shield > 0 && (
                        <span className="font-semibold text-sky-300">Escudo</span>
                      )}
                      {hud.boss.activeEventName && (
                        <span className="font-semibold text-cyan-300">
                          {hud.boss.activeEventName}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Boss Intro Presentation Card (non-blocking, translucent fade) */}
          {hud.bossIntro && (
            <div
              className="mx-auto mt-2 w-full max-w-[calc(100%-7.25rem)] transition-opacity duration-200 sm:max-w-md"
              style={{ opacity: Math.max(0, Math.min(1, hud.bossIntroOpacity ?? 1)) }}
            >
              <div
                className="rounded-lg border bg-[#0b111b]/45 px-4 py-2 text-center shadow-lg backdrop-blur-[2px]"
                style={{ borderColor: `${hud.bossIntro.accentColor}70` }}
              >
                <div
                  className="text-[10px] font-bold tracking-widest uppercase sm:text-[11px]"
                  style={{ color: hud.bossIntro.accentColor }}
                >
                  {hud.bossIntro.category}
                  {hud.bossIntro.cycleLabel ? ` · ${hud.bossIntro.cycleLabel}` : ''}
                </div>
                <div className="font-display mt-0.5 text-base font-bold text-white sm:text-lg">
                  {hud.bossIntro.name}
                </div>
                <div className="text-[11px] text-slate-200/90 sm:text-xs">
                  {hud.bossIntro.title}
                </div>
              </div>
            </div>
          )}

          {/* Active World Event Card (translucent fade) */}
          {hud.worldEvent && (
            <div
              className="mx-auto mt-2 w-full max-w-[calc(100%-7.25rem)] transition-opacity duration-200 sm:max-w-md"
              style={{ opacity: Math.max(0, Math.min(1, hud.worldEventOpacity ?? 1)) }}
            >
              <div
                className="rounded-lg border bg-[#0d131d]/45 px-3.5 py-2 shadow-lg backdrop-blur-[2px]"
                style={{ borderColor: `${hud.worldEvent.accentColor}66` }}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className="font-display truncate font-bold"
                    style={{ color: hud.worldEvent.accentColor }}
                  >
                    {hud.worldEvent.name}
                  </span>
                  <span className="font-mono-nums shrink-0 font-bold text-slate-100">
                    {Math.ceil(hud.worldEvent.timeRemaining)}s
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-200/90">
                  {hud.worldEvent.objectiveText}
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-xs bg-slate-950/80">
                  <div
                    className="h-full transition-[width] duration-150"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(
                          100,
                          (hud.worldEvent.timeRemaining /
                            Math.max(1, hud.worldEvent.maxTime)) *
                            100
                        )
                      )}%`,
                      backgroundColor: hud.worldEvent.accentColor,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Transient Event / Boss Banner (translucent fade) */}
          {(hud.bannerText || hud.arenaEventBanner) && (
            <div className="mx-auto mt-2 flex max-w-[calc(100%-7.25rem)] flex-col items-center gap-1.5 sm:max-w-lg">
              {hud.bannerText && (
                <div
                  className="w-fit max-w-full rounded-lg border border-amber-400/45 bg-[#101722]/45 px-3.5 py-1.5 text-center shadow-lg backdrop-blur-[2px] transition-opacity duration-200"
                  style={{ opacity: Math.max(0, Math.min(1, hud.bannerOpacity ?? 1)) }}
                >
                  <span className="font-display text-xs font-bold tracking-wide text-amber-300 sm:text-sm">
                    {hud.bannerText}
                  </span>
                </div>
              )}
              {hud.arenaEventBanner && (
                <div
                  className="w-fit max-w-full rounded-lg border border-cyan-400/45 bg-[#0d1726]/45 px-3.5 py-1 text-center shadow-lg backdrop-blur-[2px] transition-opacity duration-200"
                  style={{
                    opacity: Math.max(0, Math.min(1, hud.arenaEventBannerOpacity ?? 1)),
                  }}
                >
                  <span className="text-[11px] font-bold tracking-wide text-cyan-200 sm:text-xs">
                    {hud.arenaEventBanner}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Touch Controls Row */}
      <div className="flex items-end justify-between px-3 pb-3 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-5 [@media(max-height:460px)]:pb-1.5">
        <VirtualJoystick
          onVectorChange={onJoystickMove}
          size={joystickSize}
          sensitivity={joystickSensitivity}
        />

        <div className="pointer-events-auto flex items-end gap-2.5 pb-1 pr-1 sm:gap-3.5">
          {hud.fixedSkills.slice(0, 2).map((skill, idx) => {
            const slot = (idx === 1 ? 1 : 0) as 0 | 1;
            const keyHint = slot === 0 ? 'Q' : 'E';
            const unlimited = Boolean(skill.unlimitedUses || hud.endlessMode);
            const depleted = !unlimited && skill.usesLeft <= 0;
            const isActive = skill.activeTimer > 0;
            const onCooldown = skill.cooldownTimer > 0 && !depleted;
            const cooldownRatio =
              skill.maxCooldown > 0
                ? Math.max(0, Math.min(1, skill.cooldownTimer / skill.maxCooldown))
                : 0;
            const durationRatio =
              skill.maxDuration > 0
                ? Math.max(0, Math.min(1, skill.activeTimer / skill.maxDuration))
                : 0;
            const iconColor = depleted
              ? '#475569'
              : isActive || skill.ready
                ? skill.accentColor
                : '#94a3b8';

            return (
              <div key={skill.id} className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onTriggerFixedSkill(slot);
                  }}
                  disabled={!skill.ready}
                  aria-label={
                    unlimited
                      ? `Usar ${skill.name} (usos ilimitados)`
                      : `Usar ${skill.name} (${skill.usesLeft} de ${skill.maxUses} usos)`
                  }
                  title={`${skill.name} [${keyHint}]`}
                  style={
                    !depleted && (skill.ready || isActive)
                      ? {
                          borderColor: skill.accentColor,
                          boxShadow: isActive
                            ? `0 0 22px ${skill.accentColor}99`
                            : `0 0 16px ${skill.accentColor}55`,
                        }
                      : undefined
                  }
                  className={`relative flex h-16 w-16 touch-none flex-col items-center justify-center overflow-hidden rounded-full border-2 transition-transform duration-100 active:scale-95 sm:h-20 sm:w-20 [@media(max-height:460px)]:h-15 [@media(max-height:460px)]:w-15 ${
                    depleted
                      ? 'cursor-not-allowed border-slate-800 bg-slate-950/75 text-slate-500 opacity-45'
                      : skill.ready
                        ? 'bg-[#0e1b2c]/90 text-white hover:bg-[#13253b]'
                        : 'border-slate-700 bg-slate-900/85 text-slate-300'
                  }`}
                >
                  {/* Cooldown fill overlay */}
                  {onCooldown && (
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0"
                      style={{
                        height: `${(1 - cooldownRatio) * 100}%`,
                        backgroundColor: `${skill.accentColor}2e`,
                      }}
                    />
                  )}

                  {/* Active duration sweep */}
                  {isActive && (
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5"
                      style={{
                        width: `${durationRatio * 100}%`,
                        backgroundColor: skill.accentColor,
                      }}
                    />
                  )}

                  {/* Remaining uses badge (∞ in Endless Mode) */}
                  <span
                    className={`font-mono-nums relative z-10 text-[9px] font-bold leading-none sm:text-[10px] ${
                      depleted
                        ? 'text-slate-500'
                        : unlimited
                          ? 'text-cyan-200'
                          : 'text-slate-200'
                    }`}
                  >
                    {unlimited ? '∞' : `${skill.usesLeft}/${skill.maxUses}`}
                  </span>

                  <div className="my-0.5 flex items-center justify-center">
                    {renderFixedSkillIcon(skill.id, iconColor)}
                  </div>

                  <span className="font-mono-nums relative z-10 max-w-[58px] truncate text-[9px] font-bold leading-none sm:max-w-[70px] sm:text-[10px]">
                    {depleted
                      ? 'Esgot.'
                      : isActive
                        ? `${skill.activeTimer.toFixed(1)}s`
                        : onCooldown
                          ? `${skill.cooldownTimer.toFixed(1)}s`
                          : skill.shortName}
                  </span>
                </button>

                <span className="max-w-[82px] truncate text-center text-[10px] font-semibold text-slate-200/90 sm:max-w-[96px] sm:text-[11px] [@media(max-height:460px)]:hidden">
                  [{keyHint}] {skill.shortName}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
