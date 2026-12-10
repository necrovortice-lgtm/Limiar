import React, { useRef, useState } from 'react';
import type { JoystickSizeOption } from '../game/progressionTypes';

interface VirtualJoystickProps {
  onVectorChange: (nx: number, ny: number) => void;
  size?: JoystickSizeOption;
  sensitivity?: number;
}

const MAX_RADIUS = 44;

const SIZE_CLASSES: Record<
  JoystickSizeOption,
  { pad: string; ring: string; knob: string; tickTop: string; tickBottom: string; tickLeft: string; tickRight: string }
> = {
  compact: {
    pad: 'h-26 w-26 [@media(max-height:460px)]:h-22 [@media(max-height:460px)]:w-22',
    ring: 'h-20 w-20 [@media(max-height:460px)]:h-18 [@media(max-height:460px)]:w-18',
    knob: 'h-9 w-9 [@media(max-height:460px)]:h-8 [@media(max-height:460px)]:w-8',
    tickTop: 'top-3.5 [@media(max-height:460px)]:top-2.5',
    tickBottom: 'bottom-3.5 [@media(max-height:460px)]:bottom-2.5',
    tickLeft: 'left-3.5 [@media(max-height:460px)]:left-2.5',
    tickRight: 'right-3.5 [@media(max-height:460px)]:right-2.5',
  },
  normal: {
    pad: 'h-32 w-32 [@media(max-height:460px)]:h-24 [@media(max-height:460px)]:w-24',
    ring: 'h-24 w-24 [@media(max-height:460px)]:h-20 [@media(max-height:460px)]:w-20',
    knob: 'h-11 w-11 [@media(max-height:460px)]:h-9 [@media(max-height:460px)]:w-9',
    tickTop: 'top-5 [@media(max-height:460px)]:top-3',
    tickBottom: 'bottom-5 [@media(max-height:460px)]:bottom-3',
    tickLeft: 'left-5 [@media(max-height:460px)]:left-3',
    tickRight: 'right-5 [@media(max-height:460px)]:right-3',
  },
  large: {
    pad: 'h-38 w-38 [@media(max-height:460px)]:h-28 [@media(max-height:460px)]:w-28',
    ring: 'h-28 w-28 [@media(max-height:460px)]:h-23 [@media(max-height:460px)]:w-23',
    knob: 'h-13 w-13 [@media(max-height:460px)]:h-11 [@media(max-height:460px)]:w-11',
    tickTop: 'top-6 [@media(max-height:460px)]:top-3.5',
    tickBottom: 'bottom-6 [@media(max-height:460px)]:bottom-3.5',
    tickLeft: 'left-6 [@media(max-height:460px)]:left-3.5',
    tickRight: 'right-6 [@media(max-height:460px)]:right-3.5',
  },
};

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  onVectorChange,
  size = 'normal',
  sensitivity = 1,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const centerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const clampedSensitivity = Math.max(0.75, Math.min(1.4, sensitivity));
  const layout = SIZE_CLASSES[size] ?? SIZE_CLASSES.normal;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    const maxRadius = el ? Math.max(26, Math.round(el.clientWidth * 0.34)) : MAX_RADIUS;
    const dx = clientX - centerRef.current.x;
    const dy = clientY - centerRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);

    const kx = dist > 0.001 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 0.001 ? Math.sin(angle) * clamped : 0;

    setKnobOffset({ x: kx, y: ky });

    let nx = (kx / maxRadius) * clampedSensitivity;
    let ny = (ky / maxRadius) * clampedSensitivity;
    const mag = Math.hypot(nx, ny);
    if (mag > 1) {
      nx /= mag;
      ny /= mag;
    }
    onVectorChange(nx, ny);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();

    const el = padRef.current;
    if (!el) return;
    el.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;

    const rect = el.getBoundingClientRect();
    centerRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    setActive(true);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateFromClient(e.clientX, e.clientY);
  };

  const resetStick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    pointerIdRef.current = null;
    setActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onVectorChange(0, 0);
  };

  return (
    <div
      ref={padRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={resetStick}
      onPointerCancel={resetStick}
      aria-label="Joystick de movimentação"
      className={`pointer-events-auto relative flex touch-none items-center justify-center rounded-full ${layout.pad}`}
    >
      {/* Outer ring */}
      <div
        className={`flex items-center justify-center rounded-full border-2 transition-colors duration-150 ${layout.ring} ${
          active
            ? 'border-sky-400/75 bg-slate-900/65'
            : 'border-slate-400/30 bg-slate-900/40'
        }`}
      >
        {/* Crosshair ticks */}
        <div className={`pointer-events-none absolute h-2 w-0.5 bg-slate-400/30 ${layout.tickTop}`} />
        <div className={`pointer-events-none absolute h-2 w-0.5 bg-slate-400/30 ${layout.tickBottom}`} />
        <div className={`pointer-events-none absolute w-2 h-0.5 bg-slate-400/30 ${layout.tickLeft}`} />
        <div className={`pointer-events-none absolute w-2 h-0.5 bg-slate-400/30 ${layout.tickRight}`} />

        {/* Thumb knob */}
        <div
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
          className={`rounded-full border-2 shadow-lg transition-colors duration-100 ${layout.knob} ${
            active
              ? 'border-sky-200 bg-sky-500/85'
              : 'border-slate-300/60 bg-slate-700/80'
          }`}
        />
      </div>
    </div>
  );
};

