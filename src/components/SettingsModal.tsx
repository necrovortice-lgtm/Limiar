import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Gamepad2,
  HelpCircle,
  RotateCcw,
  ShieldCheck,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  CharacterStore,
  GameSettings,
  JoystickSizeOption,
} from '../game/progressionTypes';
import {
  exportCharacterStoreBackup,
  parseAndValidateBackupFile,
  type BackupValidationSummary,
} from '../game/storage';
import { PWAInstallButton } from './PWAInstallButton';
import { ScreenOrientationButton } from './ScreenOrientationButton';

interface SettingsModalProps {
  settings: GameSettings;
  characterStore: CharacterStore;
  activeCharacterName?: string;
  onToggleMute: () => void;
  onToggleDamageNumbers: () => void;
  onChangeMusicVolume: (volume: number) => void;
  onChangeSfxVolume: (volume: number) => void;
  onChangeJoystickSize: (size: JoystickSizeOption) => void;
  onChangeJoystickSensitivity: (sensitivity: number) => void;
  onImportBackup: (
    store: CharacterStore
  ) => { ok: true } | { ok: false; error: string };
  onOpenTutorial?: () => void;
  onResetSave: () => void;
  onClose: () => void;
}

const JOYSTICK_SIZE_OPTIONS: Array<{ id: JoystickSizeOption; label: string }> = [
  { id: 'compact', label: 'Compacto' },
  { id: 'normal', label: 'Padrão' },
  { id: 'large', label: 'Grande' },
];

function formatBackupDate(iso: string | null): string {
  if (!iso) return 'Data desconhecida';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return 'Data desconhecida';
  return dt.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  characterStore,
  activeCharacterName,
  onToggleMute,
  onToggleDamageNumbers,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onChangeJoystickSize,
  onChangeJoystickSensitivity,
  onImportBackup,
  onOpenTutorial,
  onResetSave,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [backupStatus, setBackupStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    store: CharacterStore;
    summary: BackupValidationSummary;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const musicPct = Math.round((settings.musicVolume ?? 0.45) * 100);
  const sfxPct = Math.round((settings.sfxVolume ?? 0.85) * 100);
  const joystickSize: JoystickSizeOption = settings.joystickSize ?? 'normal';
  const joystickSensPct = Math.round((settings.joystickSensitivity ?? 1) * 100);

  const handleExportBackup = () => {
    try {
      const jsonText = exportCharacterStoreBackup(characterStore);
      const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const link = document.createElement('a');
      link.href = url;
      link.download = `limiar-backup-${dateStr}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setBackupStatus({
        type: 'success',
        message: `Backup exportado com ${characterStore.characters.length} personagem(ns), armas, poderes e histórico completo.`,
      });
    } catch {
      setBackupStatus({
        type: 'error',
        message: 'Não foi possível gerar o arquivo de backup neste navegador.',
      });
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setPendingImport(null);
      setBackupStatus({
        type: 'error',
        message: 'Arquivo grande demais para um backup válido do LIMIAR.',
      });
      return;
    }

    try {
      const rawText = await file.text();
      const parsed = parseAndValidateBackupFile(rawText);
      if (!parsed.ok) {
        setPendingImport(null);
        setBackupStatus({ type: 'error', message: parsed.error });
        return;
      }
      setBackupStatus(null);
      setPendingImport({ store: parsed.store, summary: parsed.summary });
    } catch {
      setPendingImport(null);
      setBackupStatus({
        type: 'error',
        message: 'Erro ao ler o arquivo selecionado. Nenhuma alteração foi feita.',
      });
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    const result = onImportBackup(pendingImport.store);
    if (result.ok) {
      setBackupStatus({
        type: 'success',
        message: `Backup restaurado com sucesso (${pendingImport.summary.characterCount} personagem(ns) carregado(s)).`,
      });
      setPendingImport(null);
    } else {
      setBackupStatus({
        type: 'error',
        message: result.error,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#06090f]/82 p-3 sm:p-4 [@media(max-height:460px)]:p-2"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-heading"
    >
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-700/90 bg-[#101824] p-4 shadow-2xl sm:p-6 [@media(max-height:460px)]:max-h-[95dvh] [@media(max-height:460px)]:p-3.5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 [@media(max-height:460px)]:pb-2">
          <h2
            id="settings-heading"
            className="font-display text-lg font-bold text-white sm:text-xl"
          >
            Configurações
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-[#162131] text-slate-300 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3 [@media(max-height:460px)]:mt-2.5 [@media(max-height:460px)]:gap-2">
          {/* Audio & Visual */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="flex min-h-[46px] items-center justify-between rounded-lg border border-slate-700 bg-[#162131] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-sky-400/60 sm:text-sm"
            >
              <span className="flex items-center gap-2">
                {settings.muted ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-sky-400" />
                )}
                Áudio Geral
              </span>
              <span className="font-mono-nums text-xs font-bold text-sky-300">
                {settings.muted ? 'MUDO' : 'ATIVO'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleDamageNumbers}
              className="flex min-h-[46px] items-center justify-between rounded-lg border border-slate-700 bg-[#162131] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-sky-400/60 sm:text-sm"
            >
              <span>Números de Dano</span>
              <span className="font-mono-nums text-xs font-bold text-sky-300">
                {settings.showDamageNumbers ? 'VISÍVEL' : 'OCULTO'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-700 bg-[#162131] px-3.5 py-2.5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-200">
                <span>Volume da Música</span>
                <span className="font-mono-nums font-bold text-sky-300">
                  {musicPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={musicPct}
                onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                aria-label="Volume da Música"
                className="mt-1.5 h-2 w-full cursor-pointer accent-sky-400"
              />
            </div>

            <div className="rounded-lg border border-slate-700 bg-[#162131] px-3.5 py-2.5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-200">
                <span>Volume dos Efeitos</span>
                <span className="font-mono-nums font-bold text-amber-300">
                  {sfxPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={sfxPct}
                onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
                aria-label="Volume dos Efeitos"
                className="mt-1.5 h-2 w-full cursor-pointer accent-amber-400"
              />
            </div>
          </div>

          {/* Mobile Controls */}
          <div className="rounded-lg border border-slate-700/90 bg-[#131d2c] p-3">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-200">
              <Gamepad2 className="h-4 w-4 text-sky-400" />
              <span>Controles Móveis & Tela</span>
            </div>

            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <div className="text-[11px] font-medium text-slate-300">
                  Tamanho do Joystick
                </div>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {JOYSTICK_SIZE_OPTIONS.map((opt) => {
                    const active = joystickSize === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeJoystickSize(opt.id)}
                        className={`min-h-[38px] rounded-md border px-2 text-[11px] font-bold transition-colors ${
                          active
                            ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                            : 'border-slate-700 bg-[#0d141f] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
                  <span>Sensibilidade do Analógico</span>
                  <span className="font-mono-nums font-bold text-sky-300">
                    {joystickSensPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={75}
                  max={140}
                  step={5}
                  value={joystickSensPct}
                  onChange={(e) =>
                    onChangeJoystickSensitivity(Number(e.target.value) / 100)
                  }
                  aria-label="Sensibilidade do Joystick"
                  className="mt-2.5 h-2 w-full cursor-pointer accent-sky-400"
                />
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <ScreenOrientationButton fullWidth />
              <PWAInstallButton fullWidth />
            </div>
          </div>

          {/* Save Backup Export / Import */}
          <div className="rounded-lg border border-cyan-500/35 bg-[#0f1826] p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-200">
                <ShieldCheck className="h-4 w-4 text-cyan-400" />
                <span>Backup de Todos os Personagens (.json)</span>
              </div>
              <span className="font-mono-nums text-[11px] text-slate-400">
                {characterStore.characters.length} salvo(s)
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-slate-300">
              Exporte um arquivo seguro com todos os personagens, armas, poderes, fragmentos, Codex e configurações antes de trocar de aparelho ou reinstalar.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileSelected}
              className="hidden"
              aria-label="Selecionar arquivo de backup JSON"
            />

            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleExportBackup}
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-cyan-400/60 bg-cyan-500/18 px-3 text-xs font-bold text-cyan-100 hover:bg-cyan-500/28"
              >
                <Download className="h-4 w-4 shrink-0" />
                Exportar Backup
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-slate-600 bg-[#162131] px-3 text-xs font-bold text-slate-100 hover:border-amber-400/60"
              >
                <Upload className="h-4 w-4 shrink-0" />
                Importar Backup
              </button>
            </div>

            {pendingImport && (
              <div className="mt-2.5 rounded-lg border border-amber-400/60 bg-amber-950/35 p-3 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Confirmar Substituição Completa do Progresso</span>
                </div>
                <div className="mt-1.5 space-y-0.5 text-[11px] text-slate-200">
                  <div>
                    Personagens no arquivo:{' '}
                    <strong className="text-white">
                      {pendingImport.summary.characterCount}
                    </strong>{' '}
                    (Ativo:{' '}
                    <strong className="text-amber-200">
                      {pendingImport.summary.activeCharacterName}
                    </strong>
                    )
                  </div>
                  <div className="font-mono-nums text-slate-300">
                    Fragmentos totais: {pendingImport.summary.totalFragments} · Partidas:{' '}
                    {pendingImport.summary.totalRuns} ·{' '}
                    {formatBackupDate(pendingImport.summary.exportedAt)}
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] font-semibold text-amber-200">
                  Atenção: importar este backup substituirá TODOS os personagens e saves atuais neste dispositivo.
                </p>
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingImport(null)}
                    className="min-h-[40px] flex-1 rounded-lg border border-slate-700 bg-[#162131] px-3 text-xs font-semibold text-slate-200"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmImport}
                    className="min-h-[40px] flex-1 rounded-lg bg-amber-500 px-3 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    Substituir e Importar
                  </button>
                </div>
              </div>
            )}

            {backupStatus && (
              <div
                className={`mt-2.5 flex items-start gap-2 rounded-lg border px-3 py-2 text-[11px] font-semibold ${
                  backupStatus.type === 'success'
                    ? 'border-emerald-500/50 bg-emerald-950/35 text-emerald-200'
                    : 'border-rose-500/50 bg-rose-950/40 text-rose-200'
                }`}
              >
                {backupStatus.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                )}
                <span>{backupStatus.message}</span>
              </div>
            )}
          </div>

          {onOpenTutorial && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTutorial();
              }}
              className="flex min-h-[44px] items-center justify-between rounded-lg border border-sky-500/45 bg-[#132033] px-4 py-2 text-xs font-medium text-sky-200 hover:border-sky-400 sm:text-sm"
            >
              <span className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-sky-400" />
                Rever Tutorial
              </span>
              <span className="text-xs font-semibold text-sky-300">Guia 1.0</span>
            </button>
          )}

          {/* Reset Active Character */}
          <div className="border-t border-slate-800 pt-3">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-rose-900/70 bg-rose-950/35 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-950/60 sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                Resetar Progresso de {activeCharacterName ?? 'Personagem Ativo'}
              </button>
            ) : (
              <div className="rounded-lg border border-rose-800/80 bg-rose-950/40 p-3 text-center">
                <p className="text-xs text-rose-200">
                  Tem certeza? Fragmentos, armas e melhorias de{' '}
                  <strong>{activeCharacterName ?? 'este personagem'}</strong> serão zerados. Outros personagens salvos não serão afetados.
                </p>
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[40px] flex-1 rounded-lg border border-slate-700 bg-[#162131] px-3 text-xs font-semibold text-slate-200"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetSave();
                      setConfirmReset(false);
                    }}
                    className="min-h-[40px] flex-1 rounded-lg bg-rose-600 px-3 text-xs font-bold text-white hover:bg-rose-500"
                  >
                    Confirmar Reset
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

