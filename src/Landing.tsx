import React from 'react';
import { Play, Compass, Sparkles } from 'lucide-react';
import { VehicleType } from './utils/procedural';
import { BiomeType } from './utils/biomes';

interface LandingProps {
  selectedVehicle: VehicleType;
  selectedBiome: BiomeType;
  onSelectVehicle: (v: VehicleType) => void;
  onSelectBiome: (b: BiomeType) => void;
  onStartPlay: () => void;
}

export const Landing: React.FC<LandingProps> = ({
  selectedVehicle,
  selectedBiome,
  onSelectVehicle,
  onSelectBiome,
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
  ];

  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-between bg-gradient-to-b from-black/45 via-black/25 to-black/65 backdrop-blur-[2px] p-8 text-white select-none">
      {/* Top Subtle Tag */}
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-white/75 mt-2">
        <Sparkles size={14} className="text-amber-300" />
        <span>Procedural 3D Zen Driving</span>
      </div>

      {/* Center Hero Title & Quick Setup */}
      <div className="flex flex-col items-center text-center max-w-lg">
        <h1 className="text-5xl sm:text-6xl font-extralight tracking-[0.28em] uppercase drop-shadow-lg">
          Calm Roads
        </h1>
        <p className="mt-3 text-sm sm:text-base text-white/80 font-light tracking-wide leading-relaxed">
          An endless procedural highway through golden valleys, red canyons, and snowy peaks. No timers. No traffic. Just drive.
        </p>

        {/* Quick Vehicle & Biome Selectors */}
        <div className="mt-8 flex flex-col gap-3 w-full max-w-sm">
          <div className="flex justify-center gap-1.5 bg-black/40 backdrop-blur-md p-1.5 rounded-2xl border border-white/15">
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

          <div className="flex flex-wrap justify-center gap-1.5 bg-black/40 backdrop-blur-md p-1.5 rounded-2xl border border-white/15">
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
        </div>

        {/* Begin Button -> navigates to /play */}
        <button
          onClick={onStartPlay}
          className="mt-8 group flex items-center gap-3 bg-white text-slate-950 hover:bg-amber-100 px-9 py-4 rounded-full text-sm font-medium tracking-[0.2em] uppercase shadow-xl transition-all hover:scale-105 active:scale-95 cursor-pointer"
        >
          <Play size={16} className="fill-slate-950 transition-transform group-hover:translate-x-0.5" />
          <span>Begin Drive</span>
        </button>
      </div>

      {/* Bottom Controls Hint */}
      <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-white/70 tracking-wider">
        <span><strong className="text-white font-medium">W A S D / Arrows</strong> Steer & Drive</span>
        <span><strong className="text-white font-medium">Space</strong> Brake</span>
        <span><strong className="text-white font-medium">R</strong> Reset to Road</span>
        <span className="flex items-center gap-1"><Compass size={13} /> Auto-Cruise Available</span>
      </div>
    </div>
  );
};
