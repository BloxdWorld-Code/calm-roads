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
} from 'lucide-react';
import * as THREE from 'three';
import { WorldGenerator } from './components/WorldGenerator';
import { Vehicle } from './components/Vehicle';
import { Landing } from './Landing';
import { CameraMode, GameState, TimeOfDay, VehicleType, WeatherType } from './utils/procedural';
import { BiomeType } from './utils/biomes';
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
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
  const [isPlaying, setIsPlaying] = useState(() =>
    window.location.pathname.endsWith('/play') || window.location.hash === '#/play'
  );
  const [carZ, setCarZ] = useState(0);
  const [muted, setMuted] = useState(false);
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

  useEffect(() => {
    const onPopState = () => {
      setIsPlaying(window.location.pathname.endsWith('/play') || window.location.hash === '#/play');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (isPlaying) {
      soundEngine.update(gameState.speed, gameState.weather === 'rain');
    }
  }, [gameState.weather, gameState.speed, isPlaying]);

  const enterPlayMode = () => {
    soundEngine.init();
    window.history.pushState({}, '', `${basePath}/play`);
    setIsPlaying(true);
  };

  const exitToLanding = () => {
    window.history.pushState({}, '', `${basePath}/`);
    setIsPlaying(false);
  };

  const handleTelemetry = useCallback((speed: number, distance: number, z: number) => {
    setCarZ(z);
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
    const order: Array<CameraMode> = ['chase', 'hood', 'orbit'];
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
    const order: Array<BiomeType> = ['auto', 'forest', 'desert', 'snow'];
    setGameState((prev) => ({
      ...prev,
      biome: order[(order.indexOf(prev.biome) + 1) % order.length],
    }));
  };

  const times: Array<TimeOfDay> = ['morning', 'sunset', 'night'];
  const weathers: Array<WeatherType> = ['clear', 'foggy', 'rain'];

  return (
    <div className="relative w-full h-full select-none font-sans text-white">
      {/* Live 3D World runs continuously behind both Landing and /play */}
      <Canvas shadows dpr={[1, 2]} camera={{ fov: 60, near: 0.2, far: 1000, position: [0, 3, 8] }}>
        <Atmosphere timeOfDay={gameState.timeOfDay} weather={gameState.weather} carZ={carZ} />
        <WorldGenerator carZ={carZ} selectedBiome={gameState.biome} />
        <Vehicle
          autoDrive={!isPlaying || gameState.autoDrive}
          cameraMode={isPlaying ? gameState.cameraMode : 'chase'}
          timeOfDay={gameState.timeOfDay}
          vehicleType={gameState.vehicle}
          paintColor={gameState.paintColor}
          onUpdateTelemetry={handleTelemetry}
        />
        {isPlaying && gameState.cameraMode === 'orbit' && <OrbitControls />}
      </Canvas>

      {/* Landing Overlay (/) */}
      {!isPlaying && (
        <Landing
          selectedVehicle={gameState.vehicle}
          selectedBiome={gameState.biome}
          onSelectVehicle={(vehicle) => setGameState((p) => ({ ...p, vehicle }))}
          onSelectBiome={(biome) => setGameState((p) => ({ ...p, biome }))}
          onStartPlay={enterPlayMode}
        />
      )}

      {/* Active Driving HUD (/play) */}
      {isPlaying && (
        <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-6">
          {/* Top Bar */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={exitToLanding}
                className="pointer-events-auto p-2.5 rounded-2xl bg-black/35 hover:bg-black/50 backdrop-blur-md border border-white/15 transition"
                title="Back to Title Screen"
              >
                <Home size={18} />
              </button>
              <div>
                <h1 className="text-2xl font-light tracking-widest uppercase drop-shadow">Calm Roads</h1>
                <p className="text-xs text-white/75 tracking-wider mt-0.5">
                  WASD / Arrows to Drive • Space to Brake • R to Reset Road
                </p>
              </div>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-2 bg-black/35 backdrop-blur-md p-2 rounded-2xl border border-white/15">
              {/* Paint Color Swatches */}
              <div className="flex items-center gap-1.5 px-1.5">
                {PAINT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    onClick={() => setGameState((p) => ({ ...p, paintColor: c.hex }))}
                    className={`w-4 h-4 rounded-full border transition-transform ${
                      gameState.paintColor === c.hex ? 'scale-125 border-white' : 'border-white/40 hover:scale-110'
                    }`}
                    style={{ backgroundColor: c.hex }}
                    title={c.name}
                  />
                ))}
              </div>

              <div className="w-px h-5 bg-white/15 mx-1" />

              {/* Time of Day */}
              {times.map((t) => (
                <button
                  key={t}
                  onClick={() => setGameState((p) => ({ ...p, timeOfDay: t }))}
                  className={`p-2 rounded-xl transition ${gameState.timeOfDay === t ? 'bg-white/25' : 'hover:bg-white/10'}`}
                  title={t}
                >
                  {t === 'morning' && <Sun size={18} />}
                  {t === 'sunset' && <Sunset size={18} />}
                  {t === 'night' && <Moon size={18} />}
                </button>
              ))}

              <div className="w-px h-5 bg-white/15 mx-1" />

              {/* Weather */}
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

              <div className="w-px h-5 bg-white/15 mx-1" />

              {/* Mute Button */}
              <button
                onClick={toggleMute}
                className={`p-2 rounded-xl transition ${muted ? 'bg-rose-500/35 text-rose-200' : 'hover:bg-white/10'}`}
                title={muted ? 'Unmute Sound' : 'Mute Sound'}
              >
                {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="bg-black/35 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/15 flex items-baseline gap-6">
              <div>
                <span className="text-3xl font-light tabular-nums">{gameState.speed}</span>
                <span className="text-xs text-white/70 ml-1">KM/H</span>
              </div>
              <div>
                <span className="text-xl font-light tabular-nums">{gameState.distance.toFixed(1)}</span>
                <span className="text-xs text-white/70 ml-1">KM</span>
              </div>
            </div>

            <div className="pointer-events-auto flex flex-wrap gap-2.5">
              <button
                onClick={cycleBiome}
                className="flex items-center gap-2 bg-black/35 hover:bg-black/50 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/15 text-sm transition"
              >
                <Trees size={16} />
                <span className="capitalize">Biome: {gameState.biome}</span>
              </button>

              <button
                onClick={cycleVehicle}
                className="flex items-center gap-2 bg-black/35 hover:bg-black/50 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/15 text-sm transition"
              >
                <Car size={16} />
                <span className="capitalize">{gameState.vehicle}</span>
              </button>

              <button
                onClick={cycleCamera}
                className="flex items-center gap-2 bg-black/35 hover:bg-black/50 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/15 text-sm transition"
              >
                <Video size={16} />
                <span className="capitalize">{gameState.cameraMode}</span>
              </button>

              <button
                onClick={() => {
                  soundEngine.init();
                  setGameState((p) => ({ ...p, autoDrive: !p.autoDrive }));
                }}
                className={`flex items-center gap-2 backdrop-blur-md px-5 py-3 rounded-2xl border text-sm transition ${
                  gameState.autoDrive
                    ? 'bg-emerald-500/40 border-emerald-300/50 text-white'
                    : 'bg-black/35 hover:bg-black/50 border-white/15 text-white/85'
                }`}
              >
                <Compass size={16} />
                <span>{gameState.autoDrive ? 'Auto-Drive ON' : 'Auto-Drive'}</span>
              </button>
                       </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
