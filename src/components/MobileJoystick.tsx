import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { computeJoystickVector } from '../museum/joystickMath';

interface MobileJoystickProps {
  onMove: (x: number, y: number) => void;
}

const MAX_RADIUS = 38;

export const MobileJoystick: React.FC<MobileJoystickProps> = ({ onMove }) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isActive, setIsActive] = useState(false);

  const resetStick = useCallback(() => {
    activePointerId.current = null;
    setIsActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onMove(0, 0);
  }, [onMove]);

  useEffect(() => {
    return () => {
      onMove(0, 0);
    };
  }, [onMove]);

  const updateFromClientPos = useCallback(
    (clientX: number, clientY: number) => {
      const pad = padRef.current;
      if (!pad) return;
      const rect = pad.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const result = computeJoystickVector(clientX - centerX, clientY - centerY, MAX_RADIUS, 0.12);
      setKnobOffset({ x: result.knobX, y: result.knobY });
      onMove(result.x, result.y);
    },
    [onMove]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (activePointerId.current !== null) return;
    activePointerId.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture
    }
    setIsActive(true);
    updateFromClientPos(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromClientPos(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }
    resetStick();
  };

  return (
    <div
      ref={padRef}
      role="application"
      aria-label="جواستیک حرکت در نمایشگاه"
      data-testid="mobile-joystick"
      data-active={isActive ? 'true' : 'false'}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      className={`pointer-events-auto relative flex h-28 w-28 touch-none select-none items-center justify-center rounded-full border shadow-2xl transition-colors ${
        isActive
          ? 'border-amber-400/65 bg-[#181513]/88'
          : 'border-amber-100/22 bg-[#181513]/78'
      }`}
    >
      {/* Subtle Inner Guide Ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-amber-200/15"
      />

      {/* Subtle Directional Guides */}
      <ChevronUp
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 h-3.5 w-3.5 text-stone-400/75"
      />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1.5 h-3.5 w-3.5 text-stone-400/75"
      />
      <ChevronLeft
        aria-hidden="true"
        className="pointer-events-none absolute left-1.5 h-3.5 w-3.5 text-stone-400/75"
      />
      <ChevronRight
        aria-hidden="true"
        className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-stone-400/75"
      />

      {/* Movable Analog Thumb Knob */}
      <div
        data-testid="mobile-joystick-knob"
        aria-hidden="true"
        style={{
          transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
        }}
        className={`pointer-events-none flex h-12 w-12 items-center justify-center rounded-full border-2 shadow-lg ${
          isActive
            ? 'border-amber-300 bg-amber-600/95'
            : 'border-amber-200/50 bg-[#2b2520]/95 transition-transform duration-150 ease-out'
        }`}
      >
        <div
          className={`h-3.5 w-3.5 rounded-full ${
            isActive ? 'bg-amber-100' : 'bg-amber-400/80'
          }`}
        />
      </div>
    </div>
  );
};
