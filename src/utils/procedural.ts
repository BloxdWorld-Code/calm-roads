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

// Deterministic infinite road curve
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

// Procedural PBR Asphalt Texture Generator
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

// Procedural Biome Terrain Textures (Grass Blades, Canyon Sand, Snow, City Concrete)
const biomeTextureCache: Record<string, THREE.CanvasTexture> = {};

export function getTerrainTexture(biomeId: 'forest' | 'desert' | 'snow' | 'city'): THREE.CanvasTexture {
  const buildingTexCache: Record<string, THREE.CanvasTexture> = {};

export function getCityBuildingTexture(isLit: boolean): THREE.CanvasTexture {
  const key = isLit ? 'lit' : 'day';
  if (buildingTexCache[key]) return buildingTexCache[key];

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Dark architectural steel/concrete facade
  ctx.fillStyle = isLit ? '#0f172a' : '#1e293b';
  ctx.fillRect(0, 0, 256, 512);

  const cols = 6;
  const rows = 18;
  const padX = 10;
  const padY = 8;
  const cellW = 256 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = c * cellW + padX * 0.5;
      const wy = r * cellH + padY * 0.5;
      const ww = cellW - padX;
      const wh = cellH - padY;

      if (isLit) {
        // Deterministic pseudo-random lit windows (warm gold, soft white, or dark)
        const hash = Math.sin(r * 12.9898 + c * 78.233) * 43758.5453;
        const rand = hash - Math.floor(hash);
        if (rand > 0.42) {
          ctx.fillStyle = rand > 0.82 ? '#fef08a' : '#fde68a';
        } else {
          ctx.fillStyle = '#1e293b';
        }
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.globalAlpha = 0.25;
      }

      ctx.fillRect(wx, wy, ww, wh);
      ctx.globalAlpha = 1.0;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  buildingTexCache[key] = tex;
  return tex;
}

  if (biomeTextureCache[biomeId]) return biomeTextureCache[biomeId];

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (biomeId === 'forest') {
    ctx.fillStyle = '#8b9b4b';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 1600; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 5 + Math.random() * 16;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(176, 190, 96, 0.25)' : 'rgba(84, 96, 42, 0.24)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const shades = ['#a3b458', '#6e7e38', '#bccb70', '#5a682c', '#90a04c'];
    for (let i = 0; i < 32000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const len = 4 + Math.random() * 8;
      const lean = (Math.random() - 0.5) * 4.5;
      ctx.strokeStyle = shades[i % shades.length];
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + lean, y - len);
      ctx.stroke();
    }
  } else if (biomeId === 'desert') {
    ctx.fillStyle = '#cf8552';
    ctx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 6) {
      ctx.strokeStyle = y % 12 === 0 ? 'rgba(242, 175, 120, 0.28)' : 'rgba(138, 72, 36, 0.24)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.04 + y * 0.1) * 2.5);
      }
      ctx.stroke();
    }

    for (let i = 0; i < 18000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,225,190,0.22)' : 'rgba(105,50,24,0.2)';
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (biomeId === 'snow') {
    ctx.fillStyle = '#e8eef5';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 1400; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 8 + Math.random() * 24;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255, 255, 255, 0.38)' : 'rgba(190, 210, 232, 0.28)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#526074';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
    ctx.lineWidth = 2;
    for (let g = 0; g <= 512; g += 64) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(512, g);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 18);
  tex.anisotropy = 8;
  biomeTextureCache[biomeId] = tex;
  return tex;
}
