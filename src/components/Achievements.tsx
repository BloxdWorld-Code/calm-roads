import React, { useEffect, useState } from 'react';
import { Trophy, X, CheckCircle2, Lock } from 'lucide-react';
import { BiomeType } from '../utils/biomes';
import { CameraMode, TimeOfDay, WeatherType } from '../utils/procedural';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  badge: string;
}

export const ACHIEVEMENTS: Array<AchievementDef> = [
  { id: 'first-km', title: 'First Mile', description: 'Drive your first 1 km on Calm Roads.', badge: '🚗' },
  { id: 'ten-km', title: 'Sunday Cruiser', description: 'Reach 10 km on your odometer.', badge: '🛣️' },
  { id: 'fifty-km', title: '50+ KM Rider', description: 'Log 50 km across open highways.', badge: '🏅' },
  { id: 'hundred-km', title: '100 KM Explorer', description: 'Reach 100 km of endless exploration.', badge: '🏆' },
  { id: 'speed-120', title: 'Highway Breeze', description: 'Reach 120 km/h on the open road.', badge: '💨' },
  { id: 'night-owl', title: 'Night Owl', description: 'Cruise through the darkness at Night.', badge: '🌙' },
  { id: 'rain-dancer', title: 'Rain Dancer', description: 'Drive through a peaceful rainstorm.', badge: '🌧️' },
  { id: 'cockpit-driver', title: 'In the Driver’s Seat', description: 'Experience the road from Cockpit view.', badge: '🎛️' },
  { id: 'visit-forest', title: 'Alpine Wanderer', description: 'Explore the Alpine Forest biome.', badge: '🌲' },
  { id: 'visit-desert', title: 'Canyon Drifter', description: 'Explore the Red Canyon biome.', badge: '🏜️' },
  { id: 'visit-snow', title: 'Frost Runner', description: 'Explore the Snowy Tundra biome.', badge: '❄️' },
  { id: 'visit-city', title: 'Neon Voyager', description: 'Drive through the Metro City skyline.', badge: '🏙️' },
];

const STORAGE_KEY = 'calm-roads-unlocked-achievements';

export function getUnlockedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? new Set(JSON.parse(raw) as Array<string>) : new Set();
  } catch {
    return new Set();
  }
}

function saveUnlockedIds(ids: Set<string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage quota issues
  }
}

interface AchievementTrackerProps {
  distanceKm: number;
  speedKmh: number;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  cameraMode: CameraMode;
  activeBiomeId: Exclude<BiomeType, 'auto'>;
  showToasts: boolean;
}

export const AchievementToastTracker: React.FC<AchievementTrackerProps> = ({
  distanceKm,
  speedKmh,
  timeOfDay,
  weather,
  cameraMode,
  activeBiomeId,
  showToasts,
}) => {
  const [toastQueue, setToastQueue] = useState<Array<AchievementDef>>([]);

  useEffect(() => {
    const unlocked = getUnlockedIds();
    const newlyUnlocked: Array<AchievementDef> = [];

    const check = (id: string, condition: boolean) => {
      if (condition && !unlocked.has(id)) {
        unlocked.add(id);
        const def = ACHIEVEMENTS.find((a) => a.id === id);
        if (def) newlyUnlocked.push(def);
      }
    };

    check('first-km', distanceKm >= 1);
    check('ten-km', distanceKm >= 10);
    check('fifty-km', distanceKm >= 50);
    check('hundred-km', distanceKm >= 100);
    check('speed-120', speedKmh >= 120);
    check('night-owl', timeOfDay === 'night' && speedKmh >= 15);
    check('rain-dancer', weather === 'rain' && speedKmh >= 15);
    check('cockpit-driver', cameraMode === 'cockpit');
    check('visit-forest', activeBiomeId === 'forest');
    check('visit-desert', activeBiomeId === 'desert');
    check('visit-snow', activeBiomeId === 'snow');
    check('visit-city', activeBiomeId === 'city');

    if (newlyUnlocked.length > 0) {
      saveUnlockedIds(unlocked);
      if (showToasts) {
        setToastQueue((prev) => [...prev, ...newlyUnlocked]);
      }
    }
  }, [distanceKm, speedKmh, timeOfDay, weather, cameraMode, activeBiomeId, showToasts]);

  // Auto-dismiss current silent toast after 4.2 seconds
  useEffect(() => {
    if (toastQueue.length === 0) return;
    const timer = setTimeout(() => {
      setToastQueue((prev) => prev.slice(1));
    }, 4200);
    return () => clearTimeout(timer);
  }, [toastQueue]);

  if (!showToasts || toastQueue.length === 0) return null;
  const current = toastQueue[0];

  return (
    <div className="pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-50 transition-all duration-300">

      <div className="flex items-center gap-3.5 bg-slate-900/90 backdrop-blur-md border border-amber-300/50 px-5 py-3 rounded-2xl shadow-2xl text-white">
        <span className="text-2xl">{current.badge}</span>
        <div>
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-amber-300 font-semibold">
            <Trophy size={12} />
            <span>Achievement Unlocked</span>
          </div>
          <p className="text-sm font-medium">{current.title}</p>
          <p className="text-xs text-white/70">{current.description}</p>
        </div>
      </div>
    </div>
  );
};
interface AchievementsModalProps {
  isOpen: boolean;
  onClose: () => void;
  distanceKm: number;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  isOpen,
  onClose,
  distanceKm,
}) => {
  if (!isOpen) return null;

  const unlocked = getUnlockedIds();
  const unlockedCount = ACHIEVEMENTS.filter((a) => unlocked.has(a.id)).length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-md p-4 text-white">
      <div className="w-full max-w-2xl bg-slate-900/95 border border-white/15 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Trophy size={18} className="text-amber-300" />
            <div>
              <h2 className="text-lg font-light tracking-widest uppercase">Driver Milestones</h2>
              <p className="text-xs text-white/60">
                {unlockedCount} / {ACHIEVEMENTS.length} Unlocked • Current Trip: {distanceKm.toFixed(1)} km
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10 transition">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const isUnlocked = unlocked.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`flex items-start gap-3 p-3.5 rounded-2xl border transition ${
                  isUnlocked
                    ? 'bg-amber-400/15 border-amber-300/40'
                    : 'bg-white/5 border-white/10 opacity-60'
                }`}
              >
                <span className="text-2xl mt-0.5">{isUnlocked ? ach.badge : '🔒'}</span>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{ach.title}</p>
                    {isUnlocked ? (
                      <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                    ) : (
                      <Lock size={13} className="text-white/40 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-white/65 mt-0.5">{ach.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
