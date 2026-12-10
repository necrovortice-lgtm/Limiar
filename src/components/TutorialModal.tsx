import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  Gamepad2,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';

interface TutorialModalProps {
  onComplete: () => void;
}

interface TutorialStep {
  title: string;
  subtitle: string;
  body: string;
  tip: string;
  accentColor: string;
  icon: React.FC<{ className?: string; style?: React.CSSProperties }>;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'O Santuário & Expedições',
    subtitle: 'Passo 1 de 6 · Base de Operações',
    body: 'No Santuário você pode caminhar livremente para conversar com o Ferreiro (armas e melhorias), o Ocultista (poderes), o Mercador (bênçãos e crônicas), treinar no Obelisco ou abrir o Portal de Expedição.',
    tip: 'Use as abas inferiores para gerenciar Personagens, Arsenal e Codex a qualquer momento.',
    accentColor: '#38bdf8',
    icon: Compass,
  },
  {
    title: 'Movimentação & Sobrevivência',
    subtitle: 'Passo 2 de 6 · Controles',
    body: 'Mova sua Sentinela com WASD ou Setas no teclado, ou com o Joystick virtual na tela. Mantenha distância de hordas e observe telegrafias vermelhas no chão antes dos ataques de chefes.',
    tip: 'Use obstáculos do mapa para quebrar linhas de perseguição em momentos críticos.',
    accentColor: '#4ade80',
    icon: Gamepad2,
  },
  {
    title: 'Combate Automático & Evolução',
    subtitle: 'Passo 3 de 6 · Gemas de XP',
    body: 'Suas armas equipadas e poderes disparam automaticamente contra ameaças próximas. Derrote inimigos, colete Gemas de XP e escolha 1 entre 3 cartas sempre que subir de nível.',
    tip: 'Você pode usar Rerrolagem durante a escolha de nível para buscar cartas melhores.',
    accentColor: '#f59e0b',
    icon: Swords,
  },
  {
    title: 'Círculos de Poder & Ascensão',
    subtitle: 'Passo 4 de 6 · Progressão em Partida',
    body: 'Armas e poderes iniciam no 1º Círculo e evoluem até o 4º Círculo conforme ganham níveis na partida. No nível máximo (6/6), cumprindo o requisito de parceria ou nível, despertam a Ascensão Suprema.',
    tip: 'Combine armas e poderes compatíveis para ativar Sinergias automáticas.',
    accentColor: '#c084fc',
    icon: Sparkles,
  },
  {
    title: 'Elementos, Afinidade & Medo',
    subtitle: 'Passo 5 de 6 · Ciclo Elemental',
    body: 'Sangue vence Conhecimento · Conhecimento vence Energia · Energia vence Morte · Morte vence Sangue (+32% em vantagem e -18% em desvantagem). Equipar itens do mesmo elemento do seu personagem concede bônus de afinidade.',
    tip: 'Poderes de Medo são neutros e progressivos: cada ativação na partida soma +10 de dano.',
    accentColor: '#f43f5e',
    icon: Flame,
  },
  {
    title: 'Habilidades Fixas & Modo Infinito',
    subtitle: 'Passo 6 de 6 · Domínio Final',
    body: 'Seu personagem carrega duas habilidades elementais ativas acionadas por Q/Espaço e E (ou pelos botões na tela). Derrote o Guardião ao final da região para abrir novas áreas ou entrar no Modo Infinito.',
    tip: 'Você pode criar vários personagens de elementos diferentes com progressos independentes.',
    accentColor: '#22d3ee',
    icon: Shield,
  },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({ onComplete }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const step = TUTORIAL_STEPS[stepIdx];
  const Icon = step.icon;
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TUTORIAL_STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#05080f]/86 p-3 sm:p-5 [@media(max-height:460px)]:p-2"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-heading"
    >
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-sky-500/50 bg-[#101824] p-5 shadow-2xl sm:p-6 [@media(max-height:460px)]:max-h-[95dvh] [@media(max-height:460px)]:p-3.5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5 [@media(max-height:460px)]:pb-2">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-[#0a111c] [@media(max-height:460px)]:h-9 [@media(max-height:460px)]:w-9"
              style={{ borderColor: `${step.accentColor}65` }}
            >
              <Icon className="h-5 w-5" style={{ color: step.accentColor }} />
            </div>
            <div>
              <div
                className="text-[11px] font-bold tracking-wider uppercase"
                style={{ color: step.accentColor }}
              >
                {step.subtitle}
              </div>
              <h2
                id="tutorial-heading"
                className="font-display text-lg font-bold text-white sm:text-xl [@media(max-height:460px)]:text-base"
              >
                {step.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onComplete}
            aria-label="Fechar tutorial"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#162131] text-slate-300 hover:text-white [@media(max-height:460px)]:h-9 [@media(max-height:460px)]:w-9"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 [@media(max-height:460px)]:mt-2.5 [@media(max-height:460px)]:space-y-2">
          <p className="text-sm leading-relaxed text-slate-200 [@media(max-height:460px)]:text-xs">{step.body}</p>
          <div className="rounded-lg border border-slate-800 bg-[#0b1017] px-3.5 py-2.5 text-xs leading-relaxed text-slate-300 [@media(max-height:460px)]:py-2">
            <strong style={{ color: step.accentColor }}>Dica:</strong> {step.tip}
          </div>
        </div>

        {/* Step Indicator */}
        <div className="mt-4 flex items-center justify-center gap-1.5">
          {TUTORIAL_STEPS.map((entry, idx) => (
            <button
              key={entry.title}
              type="button"
              onClick={() => setStepIdx(idx)}
              aria-label={`Ir para passo ${idx + 1}`}
              className={`h-2 rounded-full transition-all ${
                idx === stepIdx
                  ? 'w-7 bg-amber-400'
                  : idx < stepIdx
                    ? 'w-2.5 bg-sky-400/70'
                    : 'w-2.5 bg-slate-700'
              }`}
            />
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onComplete}
            className="min-h-[44px] rounded-lg border border-slate-700 bg-[#152030] px-3.5 text-xs font-semibold whitespace-nowrap text-slate-300 hover:border-slate-500 hover:text-white"
          >
            Pular Tutorial
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className="flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-700 bg-[#152030] px-3.5 text-xs font-semibold whitespace-nowrap text-slate-200 hover:border-slate-500"
              >
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </button>
            )}

            {!isLast ? (
              <button
                type="button"
                onClick={() =>
                  setStepIdx((i) => Math.min(TUTORIAL_STEPS.length - 1, i + 1))
                }
                className="font-display flex min-h-[44px] items-center gap-1 rounded-lg bg-amber-500 px-4 text-xs font-bold whitespace-nowrap text-slate-950 hover:bg-amber-400 sm:text-sm"
              >
                Próximo
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onComplete}
                className="font-display flex min-h-[44px] items-center gap-1.5 rounded-lg bg-emerald-500 px-4 text-xs font-bold whitespace-nowrap text-slate-950 hover:bg-emerald-400 sm:text-sm"
              >
                Concluir Tutorial
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
