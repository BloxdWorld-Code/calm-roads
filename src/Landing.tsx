import React from 'react';
import { Play, Compass, Sparkles, Keyboard, Disc } from 'lucide-react';
import { VehicleType } from './utils/procedural';
import { BiomeType } from './utils/biomes';

interface LandingProps {
  selectedVehicle: VehicleType;
  selectedBiome: BiomeType;
  controlMode: 'keyboard' | 'touch';
  onSelectVehicle: (v: VehicleType) => void;
  onSelectBiome: (b: BiomeType) => void;
  onSelectControlMode: (m: 'keyboard' | 'touch') => void;
  onStartPlay: () => void;
}

export const Landing: React.FC<LandingProps> = ({
  selectedVehicle,
  selectedBiome,
  controlMode,
  onSelectVehicle,
  onSelectBiome,
  onSelectControlMode,
  onStartPlay,
}) => {
  const vehicles: Array<{ id: VehicleType; label: string }> = [
    { id: 'coupe', label: 'Grand Coupe' },
    { id: 'van', label: 'Camper Van' },
    { id: 'pickup', label: 'Classic Pickup' },
  ];

  const biomes: Array<{ id: BiomeType; label: string }> = [
    { id: 'auto', label: 'Endless Journey' },
    { id: 'forest', label: 'Alpine Forest' },
    { id: 'desert', label: 'Red Canyon' },
    { id: 'snow', label: 'Snowy Tundra' },
   { id: 'city', label: 'Metro City' },
  ];

  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-between bg-gradient-to-b from-black/50 via-black/25 to-black/70 backdrop-blur-[2px] p-6 sm:p-8 text-white select-none overflow-y-auto">
      {/* Top Version & Tag Pill */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 mt-1">
        <span className="px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[11px] font-medium tracking-widest uppercase">
          v0.2.1 Live
        </span>
        <div className="flex items-center gap-1.5 text-xs uppercase tracking-[0.25em] text-white/80">
          <Sparkles size={13} className="text-amber-300" />
          <span>Procedural 3D Zen Driving</span>
        </div>
      </div>

      {/* Center Hero & Pre-Drive Setup */}
      <div className="flex flex-col items-center text-center max-w-lg my-auto py-4">
        <h1 className="text-5xl sm:text-6xl font-extralight tracking-[0.28em] uppercase drop-shadow-lg">
          Calm Roads
        </h1>
        <p className="mt-3 text-sm text-white/80 font-light tracking-wide leading-relaxed">
          An endless procedural highway through golden valleys, red canyons, and snowy peaks. No timers. No traffic. Just drive.
        </p>

        {/* v0.2.1 Release Notes Pill */}
        <div className="mt-4 px-4 py-2 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-[11px] text-white/85 tracking-wide">
          <span className="text-amber-300 font-medium">New in v0.2.1:</span> 4-Wheel Hill Suspension • Q/E Blinkers • Live Mini-Map • Zen Photo Mode • Pedals &amp; Wheel Controls
        </div>

        {/* Quick Setup Selectors */}
        <div className="mt-6 flex flex-col gap-2.5 w-full max-w-md">
          {/* Vehicle Selector */}
          <div className="flex justify-center gap-1.5 bg-black/45 backdrop-blur-md p-1.5 rounded-2xl border border-white/15">
            {vehicles.map((v) => (
              <button
                key={v.id}
                onClick={() => onSelectVehicle(v.id)}
                className={`flex-1 py-2 px-3 rounded-xl text-xs tracking-wider transition ${
                  selectedVehicle === v.id
                    ? 'bg-white text-slate-900 font-medium shadow'
                    : 'text-white/75 hover:text-white hover:bg-white/10'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          {/* Biome Selector */}
          <div className="flex flex-wrap justify-center gap-1.5 bg-black/45 backdrop-blur-md p-1.5 rounded-2xl border border-white/15">
            {biomes.map((b) => (
              <button
                key={b.id}
                onClick={() => onSelectBiome(b.id)}
                className={`py-1.5 px-3 rounded-xl text-xs tracking-wider transition ${
                  selectedBiome === b.id
                    ? 'bg-white/25 text-white border border-white/30'
                    : 'text-white/70 hover:text-white hover:bg-white/10'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          {/* Control Input Selector */}
          <div className="flex justify-center gap-1.5 bg-black/45 backdrop-blur-md p-1.5 rounded-2xl border border-white/15">
            <button
              onClick={() => onSelectControlMode('keyboard')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs tracking-wider transition ${
                controlMode === 'keyboard'
                  ? 'bg-white/25 text-white border border-white/30'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              <Keyboard size={14} />
              <span>Keyboard</span>
            </button>
            <button
              onClick={() => onSelectControlMode('touch')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs tracking-wider transition ${
                controlMode === 'touch'
                  ? 'bg-white/25 text-white border border-white/30'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              <Disc size={14} />
              <span>Pedals &amp; Wheel</span>
            </button>
          </div>
        </div>

        {/* Begin Drive Button -> /play */}
        <button
          onClick={onStartPlay}
          className="mt-7 group flex items-center gap-3 bg-white text-slate-950 hover:bg-amber-100 px-9 py-4 rounded-full text-sm font-medium tracking-[0.2em] uppercase shadow-xl transition-all hover:scale-105 active:scale-95 cursor-pointer"
        >
          <Play size={16} className="fill-slate-950 transition-transform group-hover:translate-x-0.5" />
          <span>Begin Drive</span>
        </button>
      </div>

      {/* Bottom Controls Hint */}
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-white/70 tracking-wider">
        <span><strong className="text-white font-medium">WASD / Arrows</strong> Drive</span>
        <span><strong className="text-white font-medium">Q / E</strong> Blinkers</span>
        <span><strong className="text-white font-medium">P</strong> Photo Mode</span>
        <span><strong className="text-white font-medium">R</strong> Reset Road</span>
        <span className="flex items-center gap-1"><Compass size={13} /> Auto-Cruise</span>
      </div>
    </div>
  );
};
