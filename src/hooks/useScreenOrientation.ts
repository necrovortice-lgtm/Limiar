import { useCallback, useEffect, useRef, useState } from 'react';

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'landscape' | 'portrait' | 'any') => Promise<void>;
  unlock?: () => void;
};

export function useScreenOrientation() {
  const [isLandscape, setIsLandscape] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : true
  );
  const [isLockedLandscape, setIsLockedLandscape] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [orientationNotice, setOrientationNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const showNotice = useCallback((msg: string) => {
    setOrientationNotice(msg);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setOrientationNotice(null);
      noticeTimerRef.current = null;
    }, 4500);
  }, []);

  useEffect(() => {
    const syncState = () => {
      setIsLandscape(window.innerWidth > window.innerHeight);
      const fsActive = Boolean(document.fullscreenElement);
      setIsFullscreen(fsActive);
      if (!fsActive) {
        const type = window.screen?.orientation?.type ?? '';
        if (!type.startsWith('landscape')) {
          setIsLockedLandscape(false);
        }
      }
    };

    window.addEventListener('resize', syncState);
    window.addEventListener('orientationchange', syncState);
    document.addEventListener('fullscreenchange', syncState);

    return () => {
      window.removeEventListener('resize', syncState);
      window.removeEventListener('orientationchange', syncState);
      document.removeEventListener('fullscreenchange', syncState);
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const toggleLandscapeLock = useCallback(async () => {
    const orientationApi = window.screen?.orientation as LockableOrientation | undefined;

    if (isLockedLandscape) {
      try {
        orientationApi?.unlock?.();
      } catch {
        // Ignore unlock errors on unsupported browsers
      }
      if (document.fullscreenElement && document.exitFullscreen) {
        try {
          await document.exitFullscreen();
        } catch {
          // Ignore fullscreen exit failures
        }
      }
      setIsLockedLandscape(false);
      setOrientationNotice(null);
      return;
    }

    let enteredFullscreen = Boolean(document.fullscreenElement);
    if (!enteredFullscreen && document.documentElement?.requestFullscreen) {
      try {
        await document.documentElement.requestFullscreen();
        enteredFullscreen = true;
      } catch {
        // Fullscreen may be restricted in iOS Safari or preview iframes
      }
    }

    let locked = false;
    if (orientationApi?.lock) {
      try {
        await orientationApi.lock('landscape');
        locked = true;
      } catch {
        locked = false;
      }
    }

    if (locked) {
      setIsLockedLandscape(true);
      setOrientationNotice(null);
      window.dispatchEvent(new Event('resize'));
    } else if (enteredFullscreen) {
      setIsLockedLandscape(true);
      showNotice('Tela cheia ativada. Se necessário, gire o celular na horizontal.');
      window.dispatchEvent(new Event('resize'));
    } else {
      showNotice(
        'Gire seu celular na horizontal (ou instale o app) para jogar com a tela deitada.'
      );
    }
  }, [isLockedLandscape, showNotice]);

  return {
    isLandscape,
    isLockedLandscape,
    isFullscreen,
    orientationNotice,
    dismissNotice: () => setOrientationNotice(null),
    toggleLandscapeLock,
  };
}
