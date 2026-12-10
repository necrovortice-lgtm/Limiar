import React from 'react';
import { Maximize2, Minimize2, RotateCw } from 'lucide-react';
import { useScreenOrientation } from '../hooks/useScreenOrientation';

interface ScreenOrientationButtonProps {
  compact?: boolean;
  fullWidth?: boolean;
}

export const ScreenOrientationButton: React.FC<ScreenOrientationButtonProps> = ({
  compact = false,
  fullWidth = false,
}) => {
  const {
    isLandscape,
    isLockedLandscape,
    orientationNotice,
    dismissNotice,
    toggleLandscapeLock,
  } = useScreenOrientation();

  const label = isLockedLandscape
    ? 'Destravar Tela'
    : isLandscape
      ? 'Tela Cheia Horizontal'
      : 'Girar Tela Horizontal';

  const shortLabel = isLockedLandscape
    ? 'Destravar'
    : isLandscape
      ? 'Tela Cheia'
      : 'Horizontal';

  return (
    <>
      <button
        type="button"
        onClick={() => void toggleLandscapeLock()}
        aria-label={label}
        title="Alternar modo horizontal e tela cheia no celular"
        className={`flex items-center justify-center gap-2 rounded-lg border font-semibold whitespace-nowrap transition-colors active:scale-[0.98] ${
          isLockedLandscape
            ? 'border-amber-400/65 bg-amber-500/18 text-amber-200 hover:bg-amber-500/28'
            : 'border-slate-700/85 bg-[#101824]/92 text-slate-200 hover:border-sky-400/60 hover:text-white'
        } ${
          fullWidth
            ? 'min-h-[48px] w-full justify-between px-4 py-2.5 text-sm'
            : compact
              ? 'h-11 px-2.5 text-xs'
              : 'h-11 px-3 text-xs sm:text-sm'
        }`}
      >
        <span className="flex items-center gap-2">
          {isLockedLandscape ? (
            <Minimize2 className="h-4 w-4 shrink-0 text-amber-300" />
          ) : isLandscape ? (
            <Maximize2 className="h-4 w-4 shrink-0 text-sky-300" />
          ) : (
            <RotateCw className="h-4 w-4 shrink-0 text-sky-300" />
          )}
          <span>{compact && !fullWidth ? shortLabel : label}</span>
        </span>
        {fullWidth && (
          <span className="font-mono-nums text-xs font-bold text-sky-300">
            {isLockedLandscape ? 'TRAVADA' : isLandscape ? 'HORIZONTAL' : 'VERTICAL'}
          </span>
        )}
      </button>

      {orientationNotice && (
        <div
          role="status"
          onClick={dismissNotice}
          className="fixed bottom-4 left-1/2 z-50 w-[min(92vw,360px)] -translate-x-1/2 cursor-pointer rounded-xl border border-sky-400/50 bg-[#0d1624]/95 px-4 py-2.5 text-center text-xs font-medium text-sky-100 shadow-2xl"
        >
          {orientationNotice}
        </div>
      )}
    </>
  );
};
