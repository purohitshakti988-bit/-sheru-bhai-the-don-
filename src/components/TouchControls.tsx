import React, { useRef, useState } from 'react';
import { Car, Flame, Music, Volume2, ArrowUp } from 'lucide-react';

interface TouchControlsProps {
  inVehicle: boolean;
  canEnterVehicle: boolean;
  onJoystick: (x: number, y: number) => void;
  onPunch: () => void;
  onJump: () => void;
  onDance: () => void;
  onVehicleToggle: () => void;
  onHorn: () => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  inVehicle,
  canEnterVehicle,
  onJoystick,
  onPunch,
  onJump,
  onDance,
  onVehicleToggle,
  onHorn,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxDist = 42;

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxDist) {
      dx = (dx / dist) * maxDist;
      dy = (dy / dist) * maxDist;
    }
    setKnob({ x: dx, y: dy });
    onJoystick(dx / maxDist, dy / maxDist);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between p-4 sm:p-6">
      {/* Left Virtual Analog Joystick */}
      <div
        ref={baseRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="pointer-events-auto touch-none-strict relative flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center rounded-full bg-[#16100b]/68 border-2 border-[#f5b727]/55"
        aria-label="Movement Joystick"
      >
        <div
          className="h-12 w-12 rounded-full bg-[#f5b727] border-2 border-[#fff8ee]/70 shadow-lg"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* Right Action Buttons */}
      <div className="pointer-events-auto grid grid-cols-2 gap-2.5">
        {!inVehicle ? (
          <>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onDance();
              }}
              className="touch-none-strict flex h-13 w-13 sm:h-14 sm:w-14 flex-col items-center justify-center rounded-full bg-[#16100b]/80 border border-[#ec4899]/75 text-[#fff8ee] active:scale-90 cursor-pointer"
              aria-label="Dance"
            >
              <Music className="h-5 w-5 text-[#f472b6]" />
              <span className="text-[10px] font-semibold">Dance</span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onJump();
              }}
              className="touch-none-strict flex h-13 w-13 sm:h-14 sm:w-14 flex-col items-center justify-center rounded-full bg-[#16100b]/80 border border-[#f5b727]/65 text-[#fff8ee] active:scale-90 cursor-pointer"
              aria-label="Jump"
            >
              <ArrowUp className="h-5 w-5 text-[#f5b727]" />
              <span className="text-[10px] font-semibold">Jump</span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onVehicleToggle();
              }}
              className={`touch-none-strict flex h-13 w-13 sm:h-14 sm:w-14 flex-col items-center justify-center rounded-full border text-[#fff8ee] active:scale-90 cursor-pointer ${
                canEnterVehicle
                  ? 'bg-[#16a34a] border-[#fff8ee]/70'
                  : 'bg-[#16100b]/60 border-white/20 opacity-50'
              }`}
              aria-label="Enter Vehicle"
            >
              <Car className="h-5 w-5" />
              <span className="text-[10px] font-semibold">Drive</span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onPunch();
              }}
              className="touch-none-strict flex h-15 w-15 sm:h-16 sm:w-16 flex-col items-center justify-center rounded-full bg-[#e11d48] border-2 border-[#fff8ee]/80 text-white active:scale-90 cursor-pointer shadow-lg"
              aria-label="Punch"
            >
              <Flame className="h-6 w-6" />
              <span className="text-[10px] font-bold">Punch</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onHorn();
              }}
              className="touch-none-strict flex h-14 w-14 flex-col items-center justify-center rounded-full bg-[#f5b727] border-2 border-[#fff8ee]/70 text-[#181109] active:scale-90 cursor-pointer"
              aria-label="Horn"
            >
              <Volume2 className="h-5 w-5" />
              <span className="text-[10px] font-bold">Horn</span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onVehicleToggle();
              }}
              className="touch-none-strict flex h-14 w-14 flex-col items-center justify-center rounded-full bg-[#16100b]/85 border-2 border-[#ef4444]/80 text-[#fff8ee] active:scale-90 cursor-pointer"
              aria-label="Exit Vehicle"
            >
              <Car className="h-5 w-5 text-[#f87171]" />
              <span className="text-[10px] font-bold">Exit</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
