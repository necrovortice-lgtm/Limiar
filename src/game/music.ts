import type { RegionId } from './progressionTypes';

export type MusicThemeId =
  | 'title'
  | 'lobby'
  | RegionId
  | 'boss'
  | 'victory'
  | 'defeat';

interface ThemePattern {
  tempoMs: number;
  bassNotes: number[];
  padNotes: number[];
  leadNotes: number[];
  waveBass: OscillatorType;
  waveLead: OscillatorType;
  filterCutoff: number;
}

const THEME_PATTERNS: Record<MusicThemeId, ThemePattern> = {
  title: {
    tempoMs: 640,
    bassNotes: [110, 110, 87.31, 98],
    padNotes: [220, 261.63, 196, 220],
    leadNotes: [220, 261.63, 329.63, 293.66],
    waveBass: 'triangle',
    waveLead: 'sine',
    filterCutoff: 950,
  },
  lobby: {
    tempoMs: 680,
    bassNotes: [130.81, 130.81, 98, 110],
    padNotes: [261.63, 293.66, 246.94, 261.63],
    leadNotes: [261.63, 329.63, 392, 329.63],
    waveBass: 'triangle',
    waveLead: 'sine',
    filterCutoff: 1100,
  },
  ruinas_esquecidas: {
    tempoMs: 510,
    bassNotes: [110, 110, 123.47, 98],
    padNotes: [220, 261.63, 246.94, 196],
    leadNotes: [220, 293.66, 329.63, 261.63],
    waveBass: 'triangle',
    waveLead: 'triangle',
    filterCutoff: 1200,
  },
  floresta_corrompida: {
    tempoMs: 490,
    bassNotes: [98, 110, 87.31, 98],
    padNotes: [196, 220, 174.61, 207.65],
    leadNotes: [196, 246.94, 293.66, 220],
    waveBass: 'triangle',
    waveLead: 'sine',
    filterCutoff: 1050,
  },
  complexo_abandonado: {
    tempoMs: 420,
    bassNotes: [110, 110, 146.83, 130.81],
    padNotes: [220, 277.18, 293.66, 261.63],
    leadNotes: [220, 277.18, 329.63, 440],
    waveBass: 'sawtooth',
    waveLead: 'triangle',
    filterCutoff: 1400,
  },
  terras_do_abismo: {
    tempoMs: 440,
    bassNotes: [82.41, 82.41, 92.5, 73.42],
    padNotes: [164.81, 185, 196, 146.83],
    leadNotes: [164.81, 196, 233.08, 185],
    waveBass: 'sawtooth',
    waveLead: 'triangle',
    filterCutoff: 980,
  },
  terras_vulcanicas: {
    tempoMs: 395,
    bassNotes: [87.31, 98, 87.31, 77.78],
    padNotes: [174.61, 196, 207.65, 155.56],
    leadNotes: [174.61, 220, 261.63, 207.65],
    waveBass: 'sawtooth',
    waveLead: 'sawtooth',
    filterCutoff: 1350,
  },
  dimensao_fraturada: {
    tempoMs: 405,
    bassNotes: [123.47, 110, 146.83, 98],
    padNotes: [246.94, 293.66, 311.13, 220],
    leadNotes: [246.94, 311.13, 369.99, 293.66],
    waveBass: 'triangle',
    waveLead: 'sine',
    filterCutoff: 1450,
  },
  boss: {
    tempoMs: 315,
    bassNotes: [82.41, 82.41, 98, 73.42],
    padNotes: [164.81, 196, 233.08, 174.61],
    leadNotes: [329.63, 392, 466.16, 440],
    waveBass: 'sawtooth',
    waveLead: 'sawtooth',
    filterCutoff: 1650,
  },
  victory: {
    tempoMs: 560,
    bassNotes: [130.81, 146.83, 164.81, 196],
    padNotes: [261.63, 329.63, 392, 523.25],
    leadNotes: [523.25, 659.25, 783.99, 1046.5],
    waveBass: 'triangle',
    waveLead: 'sine',
    filterCutoff: 1600,
  },
  defeat: {
    tempoMs: 760,
    bassNotes: [98, 87.31, 82.41, 73.42],
    padNotes: [196, 174.61, 164.81, 146.83],
    leadNotes: [293.66, 261.63, 220, 196],
    waveBass: 'sine',
    waveLead: 'sine',
    filterCutoff: 720,
  },
};

export interface ExternalMusicProvider {
  onThemeChange?: (theme: MusicThemeId, bossPhase: 1 | 2 | 3) => void;
  onVolumeChange?: (volume: number, muted: boolean) => void;
}

class ProceduralMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private volume = 0.45;
  private muted = false;
  private currentTheme: MusicThemeId = 'title';
  private bossPhase: 1 | 2 | 3 = 1;
  private stepIndex = 0;
  private timerId: number | null = null;
  private running = false;
  private pausedForBackground = false;
  private wasRunningBeforeBg = false;
  private externalProvider: ExternalMusicProvider | null = null;

  public registerExternalProvider(provider: ExternalMusicProvider | null) {
    this.externalProvider = provider;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (!this.filterNode) {
      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.value = 1200;
    }
    if (!this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.22;
      this.filterNode.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (!this.pausedForBackground && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlockAndStart() {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    this.pausedForBackground = false;
    this.ensureContext();
    if (!this.running) {
      this.running = true;
      this.scheduleNextTick();
    }
  }

  public suspendForBackground() {
    if (!this.pausedForBackground) {
      this.wasRunningBeforeBg = this.running || this.wasRunningBeforeBg;
    }
    this.pausedForBackground = true;
    this.running = false;
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  public resumeFromBackground(shouldResumePlayback = true) {
    this.pausedForBackground = false;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume * 0.22,
        this.ctx.currentTime,
        0.06
      );
    }
    if (shouldResumePlayback && this.wasRunningBeforeBg) {
      this.wasRunningBeforeBg = false;
      this.ensureContext();
      if (!this.running) {
        this.running = true;
        this.scheduleNextTick();
      }
    }
  }

  public setTheme(theme: MusicThemeId, bossPhase: 1 | 2 | 3 = 1) {
    const changed = this.currentTheme !== theme || this.bossPhase !== bossPhase;
    this.currentTheme = theme;
    this.bossPhase = bossPhase;
    if (!changed) return;

    this.externalProvider?.onThemeChange?.(theme, bossPhase);

    if (this.ctx && this.masterGain && this.filterNode) {
      const now = this.ctx.currentTime;
      const targetGain = this.muted || this.pausedForBackground ? 0 : this.volume * 0.22;
      const pat = THEME_PATTERNS[theme] ?? THEME_PATTERNS.lobby;
      this.filterNode.frequency.setTargetAtTime(pat.filterCutoff, now, 0.25);
      // Smooth duck-and-swell crossfade without harsh cut
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(targetGain * 0.35, now, 0.08);
      this.masterGain.gain.setTargetAtTime(targetGain, now + 0.14, 0.18);
    }

    if (this.running && !this.pausedForBackground) {
      this.restartLoop();
    }
  }

  public getTheme(): MusicThemeId {
    return this.currentTheme;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted || this.pausedForBackground ? 0 : this.volume * 0.22,
        this.ctx.currentTime,
        0.04
      );
    }
    this.externalProvider?.onVolumeChange?.(this.volume, this.muted);
  }

  public getVolume(): number {
    return this.volume;
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        mute || this.pausedForBackground ? 0 : this.volume * 0.22,
        this.ctx.currentTime,
        0.04
      );
    }
    this.externalProvider?.onVolumeChange?.(this.volume, this.muted);
  }

  public stop() {
    this.running = false;
    this.wasRunningBeforeBg = false;
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private restartLoop() {
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.running && !this.pausedForBackground) {
      this.scheduleNextTick();
    }
  }

  private scheduleNextTick() {
    if (!this.running || this.pausedForBackground || typeof window === 'undefined') return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    const pat = THEME_PATTERNS[this.currentTheme] ?? THEME_PATTERNS.lobby;
    const tempoScale =
      this.currentTheme === 'boss'
        ? this.bossPhase === 3
          ? 0.76
          : this.bossPhase === 2
            ? 0.87
            : 1
        : 1;
    const intervalMs = Math.max(175, Math.round(pat.tempoMs * tempoScale));

    this.playStep(pat);
    this.stepIndex = (this.stepIndex + 1) % 8;

    this.timerId = window.setTimeout(() => {
      this.scheduleNextTick();
    }, intervalMs);
  }

  private playStep(pat: ThemePattern) {
    if (this.muted || this.pausedForBackground || this.volume <= 0.01) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.filterNode) return;

    const now = ctx.currentTime;
    const bassFreq = pat.bassNotes[this.stepIndex % pat.bassNotes.length];
    const padFreq = pat.padNotes[Math.floor(this.stepIndex / 2) % pat.padNotes.length];
    const leadFreq = pat.leadNotes[Math.floor(this.stepIndex / 2) % pat.leadNotes.length];

    // 1. Warm low ambient pulse
    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = pat.waveBass;
    bassOsc.frequency.setValueAtTime(bassFreq, now);
    bassGain.gain.setValueAtTime(0.001, now);
    bassGain.gain.linearRampToValueAtTime(0.22, now + 0.04);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    bassOsc.connect(bassGain);
    bassGain.connect(this.filterNode);
    bassOsc.start(now);
    bassOsc.stop(now + 0.46);

    // 2. Subtle atmospheric harmonic pad on measure boundaries
    if (this.stepIndex % 4 === 0) {
      const padOsc = ctx.createOscillator();
      const padGain = ctx.createGain();
      padOsc.type = 'sine';
      padOsc.frequency.setValueAtTime(padFreq, now);
      padGain.gain.setValueAtTime(0.001, now);
      padGain.gain.linearRampToValueAtTime(0.08, now + 0.14);
      padGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      padOsc.connect(padGain);
      padGain.connect(this.filterNode);
      padOsc.start(now);
      padOsc.stop(now + 0.92);
    }

    // 3. Melodic motif on alternate beats (more intense in Boss Phases 2-3)
    if (
      this.stepIndex % 2 === 0 ||
      (this.currentTheme === 'boss' && this.bossPhase >= 2)
    ) {
      const leadOsc = ctx.createOscillator();
      const leadGain = ctx.createGain();
      leadOsc.type = pat.waveLead;
      const pitchShift =
        this.currentTheme === 'boss' && this.bossPhase === 3 ? 1.122 : 1;
      leadOsc.frequency.setValueAtTime(leadFreq * pitchShift, now);
      leadGain.gain.setValueAtTime(0.001, now);
      leadGain.gain.linearRampToValueAtTime(
        this.currentTheme === 'victory' ? 0.14 : 0.11,
        now + 0.03
      );
      leadGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      leadOsc.connect(leadGain);
      leadGain.connect(this.filterNode);
      leadOsc.start(now);
      leadOsc.stop(now + 0.38);
    }
  }
}

export const musicEngine = new ProceduralMusicEngine();
