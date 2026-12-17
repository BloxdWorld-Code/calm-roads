import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sky, Stars } from '@react-three/drei';
import {
  Sun,
  Sunset,
  Moon,
  CloudRain,
  CloudFog,
  Sparkles,
  Compass,
  Video,
  Volume2,
  VolumeX,
  Car,
  Trees,
  Home,
  Camera,
  Map,
  Settings,
  Keyboard,
  Disc,
  Lightbulb,
  FolderHeart,
  Aperture,
  Wrench,
  Trophy,
} from 'lucide-react';
import * as THREE from 'three';
import { WorldGenerator } from './components/WorldGenerator';
import { Vehicle, VirtualInputs, SpawnOverride } from './components/Vehicle';
import { MiniMap, TouchControls } from './components/ControlsOverlay';
import { Traffic, TrafficDensity, TrafficCollider } from './components/Traffic';
import { SaveHubModal } from './components/SaveHubModal';
import { Garage } from './components/Garage';
import { AchievementToastTracker, AchievementsModal } from './components/Achievements';
import { Landing } from './Landing';
import { CameraMode, GameState, TimeOfDay, VehicleType, WeatherType } from './utils/procedural';
import { BiomeType, getActiveBiome } from './utils/biomes';
import {
  AudioMix,
  CarCustomization,
  DEFAULT_CAR_CUSTOMIZATION,
  WorldSave,
  getUrlWorldSlug,
  getWorld,
  normalizeSlug,
  savePhoto,
  saveWorld,
  setUrlWorldSlug,
} from './utils/db';
import { soundEngine } from './utils/sound';
const PAINT_COLORS = [
  { name: 'Glacier White', hex: '#f8fafc' },
  { name: 'Sunset Copper', hex: '#ea580c' },
  { name: 'Sage Teal', hex: '#0d9488' },
  { name: 'Alpine Blue', hex: '#2563eb' },
  { name: 'Sunburst Gold', hex: '#eab308' },
  { name: 'Obsidian', hex: '#1e293b' },
];

const RainSystem: React.FC<{ carZ: number }> = ({ carZ }) => {
  const ref = useRef<THREE.Points>(null);
  const count = 2800;

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 140;
      arr[i * 3 + 1] = Math.random() * 45;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 140;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (!ref.current) return;
    const pos = ref.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] -= 48 * delta;
      if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 45;
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
    ref.current.position.z = carZ;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#cbd5e1" size={0.18} transparent opacity={0.55} />
    </points>
  );
};
const Atmosphere: React.FC<{ timeOfDay: TimeOfDay; weather: WeatherType; carZ: number }> = ({
  timeOfDay,
  weather,
  carZ,
}) => {
  const env = useMemo(() => {
    if (timeOfDay === 'sunset') {
      return {
        sunPos: [100, 7, -100] as [number, number, number],
        ambient: 0.55,
        dirIntensity: 1.9,
        dirColor: '#fb923c',
        fogColor: weather === 'foggy' ? '#9a5b46' : '#c26d53',
      };
    }
    if (timeOfDay === 'night') {
      return {
        sunPos: [-50, -20, -100] as [number, number, number],
        ambient: 0.3,
        dirIntensity: 0.4,
        dirColor: '#60a5fa',
        fogColor: '#090d16',
      };
    }
    return {
      sunPos: [60, 80, -60] as [number, number, number],
      ambient: 0.65,
      dirIntensity: 2.2,
      dirColor: '#fffbeb',
      fogColor: weather === 'foggy' ? '#cbd5e1' : '#bae6fd',
    };
  }, [timeOfDay, weather]);

  const fogDensity = weather === 'foggy' ? 0.014 : weather === 'rain' ? 0.0085 : 0.0032;

  return (
    <>
      <color attach="background" args={[env.fogColor]} />
      <fogExp2 attach="fog" args={[env.fogColor, fogDensity]} />
      <ambientLight intensity={env.ambient} />
      <hemisphereLight args={['#fde68a', '#334155', 0.45]} />
      <directionalLight
        position={[env.sunPos[0], env.sunPos[1], carZ + env.sunPos[2]]}
        intensity={env.dirIntensity}
        color={env.dirColor}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      {timeOfDay !== 'night' ? (
        <Sky
          sunPosition={env.sunPos}
          turbidity={weather === 'clear' ? 4 : 10}
          rayleigh={timeOfDay === 'sunset' ? 3.2 : 1}
        />
      ) : (
        <Stars radius={220} depth={50} count={4500} factor={4} fade />
      )}
      {weather === 'rain' && <RainSystem carZ={carZ} />}
    </>
  );
};
export function App() {
  const [isPlaying, setIsPlaying] = useState(() =>
    window.location.pathname.includes('/play') || window.location.hash === '#/play'
  );
  const [worldSlug, setWorldSlug] = useState<string>(() => getUrlWorldSlug() || '@zen-drive');
  const [worldName, setWorldName] = useState<string>('Zen Drive');
  const [audioMix, setAudioMix] = useState<AudioMix>({ master: 0.6, engine: 1.0, rain: 1.0 });
  const [customization, setCustomization] = useState<CarCustomization>(DEFAULT_CAR_CUSTOMIZATION);
  const [spawnOverride, setSpawnOverride] = useState<SpawnOverride | null>(null);
  const [showSaveHub, setShowSaveHub] = useState(false);
  const [showGarage, setShowGarage] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [achievementToasts, setAchievementToasts] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('calm-roads-show-toasts');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [photoFlash, setPhotoFlash] = useState(false);

  const [carPose, setCarPose] = useState({ x: 0, z: 0, heading: 0 });
  const [muted, setMuted] = useState(false);
  const [photoMode, setPhotoMode] = useState(false);
  const [showMiniMap, setShowMiniMap] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [controlMode, setControlMode] = useState<'keyboard' | 'touch'>(() =>
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard'
  );
  const [traffic, setTraffic] = useState<TrafficDensity>('light');
  const [headlightsOn, setHeadlightsOn] = useState(true);

  const virtualInputs = useRef<VirtualInputs>({
    steer: 0,
    throttle: false,
    brake: false,
  });

  const collidersRef = useRef<Array<TrafficCollider>>([]);

  const [gameState, setGameState] = useState<GameState>({
    speed: 0,
    distance: 0,
    autoDrive: false,
    timeOfDay: 'sunset',
    weather: 'clear',
    cameraMode: 'chase',
    vehicle: 'coupe',
    paintColor: '#f8fafc',
    biome: 'auto',
  });
  const applyWorldSave = useCallback((w: WorldSave) => {
    setWorldSlug(w.slug);
    setWorldName(w.name);
    setTraffic(w.traffic);
    setAudioMix(w.audio);
    soundEngine.setMix(w.audio.master, w.audio.engine, w.audio.rain);
    setHeadlightsOn(w.timeOfDay === 'night' || w.timeOfDay === 'sunset');
    if (w.customization) {
      setCustomization(w.customization);
    } else {
      setCustomization((prev) => ({ ...prev, paintColor: w.paintColor }));
    }
    setGameState((prev) => ({
      ...prev,
      biome: w.biome,
      timeOfDay: w.timeOfDay,
      weather: w.weather,
      vehicle: w.vehicle,
      paintColor: w.customization?.paintColor || w.paintColor,
      distance: w.distance,
    }));
    setCarPose({ x: w.posX, z: w.posZ, heading: w.heading });
    setSpawnOverride({
      key: `${w.slug}-${Date.now()}`,
      x: w.posX,
      z: w.posZ,
      heading: w.heading,
      distance: w.distance,
    });
  }, []);

  useEffect(() => {
    const initialSlug = getUrlWorldSlug() || '@zen-drive';
    setUrlWorldSlug(initialSlug, isPlaying);
    getWorld(initialSlug).then((saved) => {
      if (saved) applyWorldSave(saved);
    });
  }, []);

  const buildCurrentWorldSave = useCallback(
    (overrideSlug?: string, overrideName?: string): WorldSave => ({
      slug: normalizeSlug(overrideSlug || worldSlug),
      name: overrideName || worldName,
      updatedAt: Date.now(),
      biome: gameState.biome,
      timeOfDay: gameState.timeOfDay,
      weather: gameState.weather,
      traffic,
      vehicle: gameState.vehicle,
      paintColor: customization.paintColor,
      customization,
      posX: carPose.x,
      posZ: carPose.z,
      heading: carPose.heading,
      distance: gameState.distance,
      audio: audioMix,
    }),
    [worldSlug, worldName, gameState, traffic, customization, carPose, audioMix]
  );

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      saveWorld(buildCurrentWorldSave()).catch(() => {});
    }, 3000);
    return () => clearInterval(timer);
  }, [isPlaying, buildCurrentWorldSave]);
  useEffect(() => {
    const onPopState = () => {
      setIsPlaying(window.location.pathname.includes('/play') || window.location.hash === '#/play');
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key.toLowerCase() === 'p') {
        setPhotoMode((prev) => !prev);
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (isPlaying && !photoMode) {
      soundEngine.update(gameState.speed, gameState.weather === 'rain');
    } else if (photoMode) {
      soundEngine.update(0, gameState.weather === 'rain');
    }
  }, [gameState.weather, gameState.speed, isPlaying, photoMode]);

  const enterPlayMode = () => {
    soundEngine.init();
    soundEngine.setMix(audioMix.master, audioMix.engine, audioMix.rain);
    setUrlWorldSlug(worldSlug, true);
    setIsPlaying(true);
  };

  const exitToLanding = () => {
    saveWorld(buildCurrentWorldSave()).catch(() => {});
    setUrlWorldSlug(worldSlug, false);
    setPhotoMode(false);
    setIsPlaying(false);
  };

  const handleCapturePhoto = async () => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    setPhotoFlash(true);
    setTimeout(() => setPhotoFlash(false), 220);
    await savePhoto({
      id: `photo-${Date.now()}`,
      worldSlug,
      biome: getActiveBiome(gameState.biome, carPose.z).label,
      createdAt: Date.now(),
      dataUrl,
    });
  };
  const handleTelemetry = useCallback((speed: number, distance: number, x: number, z: number, heading: number) => {
    setCarPose((prev) => {
      if (Math.abs(prev.z - z) < 2 && Math.abs(prev.x - x) < 2 && Math.abs(prev.heading - heading) < 0.05) {
        return prev;
      }
      return { x, z, heading };
    });
    setGameState((prev) => {
      if (prev.speed === speed && Math.abs(prev.distance - distance) < 0.05) return prev;
      return { ...prev, speed, distance };
    });
  }, []);

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    soundEngine.setMuted(nextMuted);
  };

  const cycleCamera = () => {
    const order: Array<CameraMode> = ['chase', 'hood', 'cockpit', 'orbit'];
    setGameState((prev) => ({
      ...prev,
      cameraMode: order[(order.indexOf(prev.cameraMode) + 1) % order.length],
    }));
  };

  const cycleVehicle = () => {
    const order: Array<VehicleType> = ['coupe', 'van', 'pickup'];
    setGameState((prev) => ({
      ...prev,
      vehicle: order[(order.indexOf(prev.vehicle) + 1) % order.length],
    }));
  };

  const cycleBiome = () => {
    const order: Array<BiomeType> = ['auto', 'forest', 'desert', 'snow', 'city'];
    setGameState((prev) => ({
      ...prev,
      biome: order[(order.indexOf(prev.biome) + 1) % order.length],
    }));
  };

  const times: Array<TimeOfDay> = ['morning', 'sunset', 'night'];
  const weathers: Array<WeatherType> = ['clear', 'foggy', 'rain'];
  const trafficLevels: Array<TrafficDensity> = ['off', 'light', 'busy'];
  return (
    <div className="relative w-full h-full select-none font-sans text-white">
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ preserveDrawingBuffer: true }}
        camera={{ fov: 60, near: 0.15, far: 1800, position: [0, 3, 8] }}
      >
        <Atmosphere timeOfDay={gameState.timeOfDay} weather={gameState.weather} carZ={carPose.z} />
        <WorldGenerator
          carZ={carPose.z}
          selectedBiome={gameState.biome}
          weather={gameState.weather}
          timeOfDay={gameState.timeOfDay}
        />
        <Traffic
          carZ={carPose.z}
          density={traffic}
          paused={photoMode}
          timeOfDay={gameState.timeOfDay}
          collidersRef={collidersRef}
        />
        <Vehicle
          autoDrive={!isPlaying || gameState.autoDrive}
          paused={photoMode}
          cameraMode={isPlaying && !photoMode ? gameState.cameraMode : 'chase'}
          timeOfDay={gameState.timeOfDay}
          selectedBiome={gameState.biome}
          headlightsOn={headlightsOn}
          onToggleHeadlights={() => setHeadlightsOn((prev) => !prev)}
          vehicleType={gameState.vehicle}
          paintColor={customization.paintColor}
          customization={customization}
          spawnOverride={spawnOverride}
          virtualInputs={virtualInputs}
          collidersRef={collidersRef}
          onUpdateTelemetry={handleTelemetry}
        />
        {isPlaying && (gameState.cameraMode === 'orbit' || photoMode) && <OrbitControls />}
      </Canvas>

      {photoFlash && <div className="pointer-events-none fixed inset-0 z-50 bg-white/80 transition-opacity" />}
      <Garage
        isOpen={showGarage}
        onClose={() => setShowGarage(false)}
        vehicleType={gameState.vehicle}
        customization={customization}
        onChangeVehicle={(vehicle) => setGameState((p) => ({ ...p, vehicle }))}
        onChangeCustomization={(next) => {
          setCustomization(next);
          setGameState((p) => ({ ...p, paintColor: next.paintColor }));
        }}
      />

      <AchievementsModal
        isOpen={showAchievements}
        onClose={() => setShowAchievements(false)}
        distanceKm={gameState.distance}
      />

      {isPlaying && (
        <AchievementToastTracker
          distanceKm={gameState.distance}
          speedKmh={gameState.speed}
          timeOfDay={gameState.timeOfDay}
          weather={gameState.weather}
          cameraMode={gameState.cameraMode}
          activeBiomeId={getActiveBiome(gameState.biome, carPose.z).id}
          showToasts={achievementToasts}
        />
      )}

      <SaveHubModal
        isOpen={showSaveHub}
        onClose={() => setShowSaveHub(false)}
        activeWorld={buildCurrentWorldSave()}
        onLoadWorld={(w) => {
          applyWorldSave(w);
          setUrlWorldSlug(w.slug, isPlaying);
        }}
        onCreateOrSaveWorld={async (slug, name) => {
          const fresh = buildCurrentWorldSave(slug, name);
          await saveWorld(fresh);
          setWorldSlug(slug);
          setWorldName(name);
          setUrlWorldSlug(slug, isPlaying);
        }}
        onApplyGaragePreset={(vehicle, paintColor) => {
          setGameState((p) => ({ ...p, vehicle, paintColor }));
          setCustomization((prev) => ({ ...prev, paintColor }));
        }}
        onUpdateAudioMix={(mix) => {
          setAudioMix(mix);
          soundEngine.init();
          soundEngine.setMix(mix.master, mix.engine, mix.rain);
        }}
      />
      {!isPlaying && (
        <Landing
          selectedVehicle={gameState.vehicle}
          selectedBiome={gameState.biome}
          controlMode={controlMode}
          onSelectVehicle={(vehicle) => setGameState((p) => ({ ...p, vehicle }))}
          onSelectBiome={(biome) => setGameState((p) => ({ ...p, biome }))}
          onSelectControlMode={setControlMode}
          onStartPlay={enterPlayMode}
        />
      )}

      {isPlaying && photoMode && (
        <div className="fixed bottom-6 right-6 z-30 flex items-center gap-2.5">
          <button
            onClick={handleCapturePhoto}
            className="flex items-center gap-2 bg-white text-slate-950 hover:bg-amber-100 px-5 py-2.5 rounded-full text-xs font-medium tracking-wider uppercase shadow-lg transition"
          >
            <Aperture size={15} />
            <span>Snap Photo</span>
          </button>
          <button
            onClick={() => setPhotoMode(false)}
            className="flex items-center gap-2 bg-black/55 hover:bg-black/75 backdrop-blur-md px-4 py-2.5 rounded-full border border-white/20 text-xs tracking-wider uppercase transition"
          >
            <Camera size={14} />
            <span>Exit (P)</span>
          </button>
        </div>
      )}

      {isPlaying && !photoMode && (
        <>
          {(gameState.cameraMode === 'hood' || gameState.cameraMode === 'cockpit') && gameState.weather === 'rain' && (
            <div
              className="pointer-events-none fixed inset-0 z-10 opacity-45"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 18% 24%, rgba(255,255,255,0.45) 1px, transparent 2px), radial-gradient(circle at 82% 35%, rgba(255,255,255,0.4) 1.5px, transparent 3px), radial-gradient(circle at 12% 68%, rgba(255,255,255,0.35) 1px, transparent 3px), radial-gradient(circle at 88% 72%, rgba(255,255,255,0.4) 1px, transparent 2.5px), linear-gradient(175deg, rgba(255,255,255,0.06) 0%, transparent 40%, rgba(255,255,255,0.05) 100%)',
                backgroundSize: '180px 220px, 210px 260px, 160px 200px, 190px 240px, 100% 100%',
              }}
            />
          )}

          {controlMode === 'touch' && (
            <TouchControls
              onSteerChange={(steer) => {
                virtualInputs.current.steer = steer;
              }}
              onThrottleChange={(throttle) => {
                soundEngine.init();
                virtualInputs.current.throttle = throttle;
              }}
              onBrakeChange={(brake) => {
                virtualInputs.current.brake = brake;
              }}
            />
          )}
          <div
            className={`pointer-events-none fixed inset-0 flex flex-col justify-between mobile-safe-hud sm:p-6 ${
              controlMode === 'touch' ? 'pb-44 sm:pb-48' : ''
            }`}
          >
            <div className="flex flex-wrap lg:flex-nowrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <button
                  onClick={exitToLanding}
                  className="pointer-events-auto p-2.5 rounded-2xl bg-black/35 hover:bg-black/50 backdrop-blur-md border border-white/15 transition"
                  title="Back to Title Screen"
                >
                  <Home size={18} />
                </button>
                <div>
                  <div className="flex items-center gap-2.5">
                    <h1 className="text-xl sm:text-2xl font-light tracking-widest uppercase drop-shadow">
                      Calm Roads
                    </h1>
                    <button
                      onClick={() => setShowSaveHub(true)}
                      className="pointer-events-auto px-2.5 py-0.5 rounded-full bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-200 text-xs font-medium tracking-wider transition"
                      title="Manage Saved Worlds & Photos"
                    >
                      {worldSlug}
                    </button>
                  </div>
                  <p className="hidden md:block text-xs text-white/75 tracking-wider mt-0.5">
                    WASD / Arrows • L Lights • Q/E Blinkers • P Photo Mode • R Reset
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-end gap-3">
                <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2 bg-black/35 backdrop-blur-md p-1.5 sm:p-2 rounded-2xl border border-white/15">
                          <div
            className={`pointer-events-none fixed inset-0 flex flex-col justify-between mobile-safe-hud sm:p-6 ${
              controlMode === 'touch' ? 'pb-44 sm:pb-48' : ''
            }`}
          >
            <div className="flex flex-wrap lg:flex-nowrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <button
                  onClick={exitToLanding}
                  className="pointer-events-auto p-2.5 rounded-2xl bg-black/35 hover:bg-black/50 backdrop-blur-md border border-white/15 transition"
                  title="Back to Title Screen"
                >
                  <Home size={18} />
                </button>
                <div>
                  <div className="flex items-center gap-2.5">
                    <h1 className="text-xl sm:text-2xl font-light tracking-widest uppercase drop-shadow">
                      Calm Roads
                    </h1>
                    <button
                      onClick={() => setShowSaveHub(true)}
                      className="pointer-events-auto px-2.5 py-0.5 rounded-full bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-200 text-xs font-medium tracking-wider transition"
                      title="Manage Saved Worlds & Photos"
                    >
                      {worldSlug}
                    </button>
                  </div>
                  <p className="hidden md:block text-xs text-white/75 tracking-wider mt-0.5">
                    WASD / Arrows • L Lights • Q/E Blinkers • P Photo Mode • R Reset
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-end gap-3">
                <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 bg-black/35 backdrop-blur-md p-1.5 sm:p-2 rounded-2xl border border-white/15">
                  {times.map((t) => (
                    <button
                      key={t}
                      onClick={() => {
                        setGameState((p) => ({ ...p, timeOfDay: t }));
                        setHeadlightsOn(t === 'night' || t === 'sunset');
                      }}
                      className={`p-2 rounded-xl transition ${gameState.timeOfDay === t ? 'bg-white/25' : 'hover:bg-white/10'}`}
                      title={t}
                    >
                      {t === 'morning' && <Sun size={18} />}
                      {t === 'sunset' && <Sunset size={18} />}
                      {t === 'night' && <Moon size={18} />}
                    </button>
                  ))}

                  <div className="w-px h-5 bg-white/15 mx-0.5" />

                  {weathers.map((w) => (
                    <button
                      key={w}
                      onClick={() => setGameState((p) => ({ ...p, weather: w }))}
                      className={`p-2 rounded-xl transition ${gameState.weather === w ? 'bg-white/25' : 'hover:bg-white/10'}`}
                      title={w}
                    >
                      {w === 'clear' && <Sparkles size={18} />}
                      {w === 'foggy' && <CloudFog size={18} />}
                      {w === 'rain' && <CloudRain size={18} />}
                    </button>
                  ))}

                  <div className="w-px h-5 bg-white/15 mx-0.5" />

                  <button
                    onClick={() => setShowAchievements(true)}
                    className="p-2 rounded-xl hover:bg-white/10 text-amber-200 transition"
                    title="Driver Achievements & Milestones"
                  >
                    <Trophy size={18} />
                  </button>

                  <button
                    onClick={() => setShowGarage(true)}
                    className="p-2 rounded-xl hover:bg-white/10 text-amber-200 transition"
                    title="Tuning Garage & Car Customizer"
                  >
                    <Wrench size={18} />
                  </button>

                  <button
                    onClick={() => setShowSaveHub(true)}
                    className="p-2 rounded-xl hover:bg-white/10 text-amber-200 transition"
                    title="Saved Worlds & Photo Gallery"
                  >
                    <FolderHeart size={18} />
                  </button>

                  <button
                    onClick={() => setHeadlightsOn((prev) => !prev)}
                    className={`p-2 rounded-xl transition ${
                      headlightsOn ? 'bg-amber-400/30 text-amber-200' : 'hover:bg-white/10'
                    }`}
                    title="Toggle Headlights (L)"
                  >
                    <Lightbulb size={18} />
                  </button>

                  <button
                    onClick={() => setShowMiniMap((prev) => !prev)}
                    className={`p-2 rounded-xl transition ${showMiniMap ? 'bg-white/25' : 'hover:bg-white/10'}`}
                    title="Toggle Mini-Map"
                  >
                    <Map size={18} />
                  </button>

                  <button
                    onClick={() => setPhotoMode(true)}
                    className="p-2 rounded-xl hover:bg-white/10 transition"
                    title="Zen Photo Mode (P)"
                  >
                    <Camera size={18} />
                  </button>

                  <button
                    onClick={toggleMute}
                    className={`p-2 rounded-xl transition ${muted ? 'bg-rose-500/35 text-rose-200' : 'hover:bg-white/10'}`}
                    title={muted ? 'Unmute Sound' : 'Mute Sound'}
                  >
                    {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                  </button>

                  <button
                    onClick={() => setShowSettings((prev) => !prev)}
                    className={`p-2 rounded-xl transition ${showSettings ? 'bg-white/25' : 'hover:bg-white/10'}`}
                    title="Settings"
                  >
                    <Settings size={18} />
                  </button>
                </div>


                  {times.map((t) => (
                    <button
                      key={t}
                      onClick={() => {
                        setGameState((p) => ({ ...p, timeOfDay: t }));
                        setHeadlightsOn(t === 'night' || t === 'sunset');
                      }}
                      className={`p-2 rounded-xl transition ${gameState.timeOfDay === t ? 'bg-white/25' : 'hover:bg-white/10'}`}
                      title={t}
                    >
                      {t === 'morning' && <Sun size={18} />}
                      {t === 'sunset' && <Sunset size={18} />}
                      {t === 'night' && <Moon size={18} />}
                    </button>
                  ))}

                  <div className="w-px h-5 bg-white/15 mx-0.5" />

                  {weathers.map((w) => (
                    <button
                      key={w}
                      onClick={() => setGameState((p) => ({ ...p, weather: w }))}
                      className={`p-2 rounded-xl transition ${gameState.weather === w ? 'bg-white/25' : 'hover:bg-white/10'}`}
                      title={w}
                    >
                      {w === 'clear' && <Sparkles size={18} />}
                      {w === 'foggy' && <CloudFog size={18} />}
                      {w === 'rain' && <CloudRain size={18} />}
                    </button>
                  ))}

                  <div className="w-px h-5 bg-white/15 mx-0.5" />

                  <button
                    onClick={() => setShowAchievements(true)}
                    className="p-2 rounded-xl hover:bg-white/10 text-amber-200 transition"
                    title="Driver Achievements & Milestones"
                  >
                    <Trophy size={18} />
                  </button>

                  <button
                    onClick={() => setShowGarage(true)}
                    className="p-2 rounded-xl hover:bg-white/10 text-amber-200 transition"
                    title="Tuning Garage & Car Customizer"
                  >
                    <Wrench size={18} />
                  </button>

                  <button
                    onClick={() => setShowSaveHub(true)}
                    className="p-2 rounded-xl hover:bg-white/10 text-amber-200 transition"
                    title="Saved Worlds & Photo Gallery"
                  >
                    <FolderHeart size={18} />
                  </button>

                  <button
                    onClick={() => setHeadlightsOn((prev) => !prev)}
                    className={`p-2 rounded-xl transition ${
                      headlightsOn ? 'bg-amber-400/30 text-amber-200' : 'hover:bg-white/10'
                    }`}
                    title="Toggle Headlights (L)"
                  >
                    <Lightbulb size={18} />
                  </button>

                  <button
                    onClick={() => setShowMiniMap((prev) => !prev)}
                    className={`p-2 rounded-xl transition ${showMiniMap ? 'bg-white/25' : 'hover:bg-white/10'}`}
                    title="Toggle Mini-Map"
                  >
                    <Map size={18} />
                  </button>

                  <button
                    onClick={() => setPhotoMode(true)}
                    className="p-2 rounded-xl hover:bg-white/10 transition"
                    title="Zen Photo Mode (P)"
                  >
                    <Camera size={18} />
                  </button>

                  <button
                    onClick={toggleMute}
                    className={`p-2 rounded-xl transition ${muted ? 'bg-rose-500/35 text-rose-200' : 'hover:bg-white/10'}`}
                    title={muted ? 'Unmute Sound' : 'Mute Sound'}
                  >
                    {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                  </button>

                  <button
                    onClick={() => setShowSettings((prev) => !prev)}
                    className={`p-2 rounded-xl transition ${showSettings ? 'bg-white/25' : 'hover:bg-white/10'}`}
                    title="Settings"
                  >
                    <Settings size={18} />
                  </button>
                </div>
                {showSettings && (
                  <div className="pointer-events-auto bg-black/55 backdrop-blur-md p-3 rounded-2xl border border-white/15 shadow-xl flex flex-col gap-2 w-56">
                    <span className="text-[11px] uppercase tracking-widest text-white/60 px-1">
                      Driving Controls
                    </span>
                    <button
                      onClick={() => setControlMode('keyboard')}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition ${
                        controlMode === 'keyboard' ? 'bg-white text-slate-950 font-medium' : 'hover:bg-white/10'
                      }`}
                    >
                      <Keyboard size={15} />
                      <span>Keyboard (WASD / Arrows)</span>
                    </button>
                    <button
                      onClick={() => setControlMode('touch')}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition ${
                        controlMode === 'touch' ? 'bg-white text-slate-950 font-medium' : 'hover:bg-white/10'
                      }`}
                    >
                      <Disc size={15} />
                      <span>Pedals &amp; Steering Wheel</span>
                    </button>

                    <span className="text-[11px] uppercase tracking-widest text-white/60 px-1 mt-1.5">
                      Road Traffic
                    </span>
                    <div className="flex gap-1.5">
                      {trafficLevels.map((level) => (
                        <button
                          key={level}
                          onClick={() => setTraffic(level)}
                          className={`flex-1 py-1.5 rounded-xl text-xs capitalize transition ${
                            traffic === level ? 'bg-white text-slate-950 font-medium' : 'bg-white/10 hover:bg-white/20'
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>

                    <span className="text-[11px] uppercase tracking-widest text-white/60 px-1 mt-1.5">
                      Achievement Toasts
                    </span>
                    <button
                      onClick={() => {
                        const next = !achievementToasts;
                        setAchievementToasts(next);
                        try {
                          localStorage.setItem('calm-roads-show-toasts', String(next));
                        } catch {}
                      }}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs transition ${
                        achievementToasts ? 'bg-white text-slate-950 font-medium' : 'bg-white/10 hover:bg-white/20'
                      }`}
                    >
                      <span>Unlock Popups (Silent)</span>
                      <span>{achievementToasts ? 'ON' : 'OFF'}</span>
                    </button>
                  </div>
                )}

                {showMiniMap && <MiniMap carX={carPose.x} carZ={carPose.z} carHeading={carPose.heading} />}
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="bg-black/35 backdrop-blur-md px-4 py-2.5 sm:px-5 sm:py-3 rounded-2xl border border-white/15 flex items-baseline gap-4 sm:gap-6">
                <div>
                  <span className="text-2xl sm:text-3xl font-light tabular-nums">{gameState.speed}</span>
                  <span className="text-xs text-white/70 ml-1">KM/H</span>
                </div>
                <div>
                  <span className="text-lg sm:text-xl font-light tabular-nums">{gameState.distance.toFixed(1)}</span>
                  <span className="text-xs text-white/70 ml-1">KM</span>
                </div>
                <div className="hidden sm:block border-l border-white/15 pl-5">
                  <span className="text-xs uppercase tracking-widest text-amber-200/90">
                    {getActiveBiome(gameState.biome, carPose.z).label}
                  </span>
                </div>
              </div>

              <div className="pointer-events-auto flex flex-wrap gap-2">
                <button
                  onClick={cycleBiome}
                  className="flex items-center gap-1.5 bg-black/35 hover:bg-black/50 backdrop-blur-md px-3 py-2 sm:px-4 sm:py-3 rounded-2xl border border-white/15 text-xs sm:text-sm transition"
                >
                  <Trees size={16} />
                  <span className="capitalize">Biome: {gameState.biome}</span>
                </button>

                <button
                  onClick={cycleVehicle}
                  className="flex items-center gap-1.5 bg-black/35 hover:bg-black/50 backdrop-blur-md px-3 py-2 sm:px-4 sm:py-3 rounded-2xl border border-white/15 text-xs sm:text-sm transition"
                >
                  <Car size={16} />
                  <span className="capitalize">{gameState.vehicle}</span>
                </button>

                <button
                  onClick={cycleCamera}
                  className="flex items-center gap-1.5 bg-black/35 hover:bg-black/50 backdrop-blur-md px-3 py-2 sm:px-4 sm:py-3 rounded-2xl border border-white/15 text-xs sm:text-sm transition"
                >
                  <Video size={16} />
                  <span className="capitalize">{gameState.cameraMode}</span>
                </button>

                <button
                  onClick={() => {
                    soundEngine.init();
                    setGameState((p) => ({ ...p, autoDrive: !p.autoDrive }));
                  }}
                  className={`flex items-center gap-1.5 backdrop-blur-md px-4 py-2 sm:px-5 sm:py-3 rounded-2xl border text-xs sm:text-sm transition ${
                    gameState.autoDrive
                      ? 'bg-emerald-500/40 border-emerald-300/50 text-white'
                      : 'bg-black/35 hover:bg-black/50 border-white/15 text-white/85'
                  }`}
                >
                  <Compass size={16} />
                  <span>{gameState.autoDrive ? 'Auto-Drive ON' : 'Auto-Drive'}</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default App;
