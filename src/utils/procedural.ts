import { createNoise2D } from 'simplex-noise';
import * as THREE from 'three';
import { BiomeType } from './biomes';

const noise2D = createNoise2D();

export type TimeOfDay = 'morning' | 'sunset' | 'night';
export type WeatherType = 'clear' | 'foggy' | 'rain';
export type CameraMode = 'chase' | 'hood' | 'orbit';
export type VehicleType = 'coupe' | 'van' | 'pickup';

export interface GameState {
  speed: number;
  distance: number;
  autoDrive: boolean;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  cameraMode: CameraMode;
  vehicle: VehicleType;
  paintColor: string;
  biome: BiomeType;
}

export function getRoadPoint(z: number): THREE.Vector3 {
  const x =
    Math.sin(z * 0.0022) * 155 +
    Math.cos(z * 0.0055) * 60 +
    noise2D(z * 0.001, 0) * 45;

  const y =
    Math.sin(z * 0.0028) * 20 +
    Math.cos(z * 0.0075) * 7 +
    noise2D(0, z * 0.0015) * 9;

  return new THREE.Vector3(x, y, z);
}

export function getRoadTangent(z: number): THREE.Vector3 {
  const p1 = getRoadPoint(z);
  const p2 = getRoadPoint(z - 1);
  return p2.sub(p1).normalize();
}

export function getTerrainHeight(x: number, z: number): number {
  const roadCenter = getRoadPoint(z);
  const distToRoad = Math.abs(x - roadCenter.x);
  const roadHalfWidth = 7.8;

  if (distToRoad < roadHalfWidth) {
    return roadCenter.y - 0.04;
  }

  const hillNoise =
    noise2D(x * 0.0038, z * 0.0038) * 38 +
    noise2D(x * 0.014, z * 0.014) * 9 +
    Math.abs(noise2D(x * 0.0014, z * 0.0014)) * 68;

  const blendFactor = THREE.MathUtils.smoothstep(distToRoad, roadHalfWidth, roadHalfWidth + 38);
  return THREE.MathUtils.lerp(roadCenter.y - 0.18, roadCenter.y + hillNoise - 5, blendFactor);
}

// Procedural PBR Asphalt Texture Generator (Zero external assets)
let cachedAsphaltTex: THREE.CanvasTexture | null = null;
export function getAsphaltTexture(): THREE.CanvasTexture {
  if (cachedAsphaltTex) return cachedAsphaltTex;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#25282c';
  ctx.fillRect(0, 0, 512, 512);

  // Mineral aggregate grain
  for (let i = 0; i < 45000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = 25 + Math.floor(Math.random() * 32);
    ctx.fillStyle = `rgb(${shade},${shade},${shade + 3})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle tire wear tracks
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0.25)');
  grad.addColorStop(0.28, 'rgba(0,0,0,0.4)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.03)');
  grad.addColorStop(0.72, 'rgba(0,0,0,0.4)');
  grad.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // White shoulder edge lines
  ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.fillRect(14, 0, 8, 512);
  ctx.fillRect(490, 0, 8, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  cachedAsphaltTex = tex;
  return tex;
}

