import React, { useRef, useState } from 'react';
import { getRoadPoint } from '../utils/procedural';

interface MiniMapProps {
  carX: number;
  carZ: number;
  carHeading: number;
}

export const MiniMap: React.FC<MiniMapProps> = ({ carX, carZ, carHeading }) => {
  // Sample 320m of road ahead to draw a smooth SVG curve relative to the car
  const points: Array<string> = [];
  const scale = 0.34;
  const cx = 64;
  const cy = 104;

  for (let d = -20; d <= 300; d += 16) {
    const sampleZ = carZ - d;
    const pt = getRoadPoint(sampleZ);
    const dx = pt.x - carX;
    const dz = pt.z - carZ;

    // Rotate into car's local heading frame
    const cos = Math.cos(-carHeading);
    const sin = Math.sin(-carHeading);
    const localX = dx * cos - dz * sin;
    const localZ = dx * sin + dz * cos;

    const svgX = cx + localX * scale;
    const svgY = cy + localZ * scale;
    points.push(`${svgX.toFixed(1)},${svgY.toFixed(1)}`);
  }

  return (
    <div className="bg-black/40 backdrop-blur-md p-2 rounded-2xl border border-white/15 shadow-lg">
      <svg width="128" height="128" viewBox="0 0 128 128" className="overflow-hidden rounded-xl">
        <rect width="128" height="128" fill="rgba(15, 23, 42, 0.45)" />
        {/* Road outer stroke */}
        <polyline
          points={points.join(' ')}
          fill="none"
          stroke="rgba(255,255,255,0.25)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Road center line */}
        <polyline
          points={points.join(' ')}
          fill="none"
          stroke="#facc15"
          strokeWidth="2"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />
        {/* Player Car Marker */}
        <polygon points="64,97 59,109 64,106 69,109" fill="#38bdf8" />
      </svg>
    </div>
  );
};

interface TouchControlsProps {
  onSteerChange: (steer: number) => void;
  onThrottleChange: (active: boolean) => void;
  onBrakeChange: (active: boolean) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onSteerChange,
  onThrottleChange,
  onBrakeChange,
}) => {
  const wheelRef = useRef<HTMLDivElement>(null);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [gasPressed, setGasPressed] = useState(false);
  const [brakePressed, setBrakePressed] = useState(false);

  const updateWheelFromPointer = (clientX: number, clientY: number) => {
    if (!wheelRef.current) return;
    const rect = wheelRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const angleRad = Math.atan2(clientX - centerX, -(clientY - centerY));
    const clampedDeg = Math.max(-110, Math.min(110, (angleRad * 180) / Math.PI));
    setWheelAngle(clampedDeg);
    // Negative steer is right, positive steer is left in Vehicle.tsx
    onSteerChange(-clampedDeg / 110);
  };

  const resetWheel = () => {
    setWheelAngle(0);
    onSteerChange(0);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-10 flex items-end justify-between px-6 sm:px-10">
      {/* Interactive Rotary Steering Wheel */}
      <div
        ref={wheelRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateWheelFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0) updateWheelFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={resetWheel}
        onPointerCancel={resetWheel}
        className="pointer-events-auto relative w-32 h-32 rounded-full bg-black/40 backdrop-blur-md border-4 border-white/30 shadow-2xl flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
        style={{ transform: `rotate(${wheelAngle}deg)` }}
      >
        {/* Top Center Alignment Stripe */}
        <div className="absolute top-0 w-2 h-3.5 bg-amber-400 rounded-b" />
        {/* Steering Wheel Spokes */}
        <div className="w-full h-2.5 bg-white/25" />
        <div className="absolute bottom-2 w-2.5 h-12 bg-white/25" />
        <div className="w-10 h-10 rounded-full bg-slate-900 border-2 border-white/30 flex items-center justify-center text-[9px] tracking-widest text-white/70">
          CALM
        </div>
      </div>

      {/* Brake & Gas Pedals */}
      <div className="pointer-events-auto flex items-end gap-4 touch-none">
        {/* Brake Pedal */}
        <button
          onPointerDown={() => {
            setBrakePressed(true);
            onBrakeChange(true);
          }}
          onPointerUp={() => {
            setBrakePressed(false);
            onBrakeChange(false);
          }}
          onPointerLeave={() => {
            setBrakePressed(false);
            onBrakeChange(false);
          }}
          className={`w-16 h-20 rounded-2xl border backdrop-blur-md flex flex-col items-center justify-center transition-transform ${
            brakePressed
              ? 'scale-95 bg-rose-500/50 border-rose-300'
              : 'bg-black/40 border-white/20 hover:bg-black/55'
          }`}
        >
          <span className="text-[10px] tracking-widest uppercase text-white/80">Brake</span>
        </button>

        {/* Gas Pedal */}
        <button
          onPointerDown={() => {
            setGasPressed(true);
            onThrottleChange(true);
          }}
          onPointerUp={() => {
            setGasPressed(false);
            onThrottleChange(false);
          }}
          onPointerLeave={() => {
            setGasPressed(false);
            onThrottleChange(false);
          }}
          className={`w-16 h-28 rounded-2xl border backdrop-blur-md flex flex-col items-center justify-center transition-transform ${
            gasPressed
              ? 'scale-95 bg-emerald-500/50 border-emerald-300'
              : 'bg-black/40 border-white/20 hover:bg-black/55'
          }`}
        >
          <span className="text-[10px] tracking-widest uppercase text-white/80">Gas</span>
        </button>
      </div>
    </div>
  );
};
