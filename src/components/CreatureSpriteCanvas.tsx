import React, { useEffect, useRef, useState } from 'react';
import type { BossId } from '../game/progressionTypes';
import { getSpriteAtlas } from '../game/sprites';
import type { EnemyKind } from '../game/types';

interface CreatureSpriteCanvasProps {
  kind?: EnemyKind;
  bossId?: BossId;
  size?: number;
  animate?: boolean;
  frameOverride?: 0 | 1;
  alt?: string;
  className?: string;
}

export const CreatureSpriteCanvas: React.FC<CreatureSpriteCanvasProps> = ({
  kind,
  bossId,
  size = 96,
  animate = true,
  frameOverride,
  alt,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tickFrame, setTickFrame] = useState<0 | 1>(0);

  useEffect(() => {
    if (!animate || frameOverride !== undefined) {
      return;
    }
    const timer = window.setInterval(() => {
      setTickFrame((prev) => (prev === 0 ? 1 : 0));
    }, 420);
    return () => window.clearInterval(timer);
  }, [animate, frameOverride]);

  const activeFrame = frameOverride ?? (animate ? tickFrame : 0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const atlas = getSpriteAtlas();
    const frames = kind
      ? atlas.enemies[kind]?.frames
      : bossId
        ? atlas.bosses[bossId]?.frames
        : undefined;

    ctx.clearRect(0, 0, size, size);
    if (!frames) return;

    const src = frames[activeFrame] ?? frames[0];
    if (!src || src.width === 0 || src.height === 0) return;

    ctx.imageSmoothingEnabled = false;
    const maxDim = Math.max(src.width, src.height);
    const scale = Math.max(1, Math.floor((size - 8) / maxDim));
    const drawW = src.width * scale;
    const drawH = src.height * scale;
    const dx = Math.floor((size - drawW) / 2);
    const dy = Math.floor((size - drawH) / 2);

    ctx.drawImage(src, dx, dy, drawW, drawH);
  }, [kind, bossId, size, activeFrame]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      aria-label={alt}
      className={`pixelated block shrink-0 ${className}`}
    />
  );
};
