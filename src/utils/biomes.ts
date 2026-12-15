import * as THREE from 'three';

export type BiomeType = 'auto' | 'forest' | 'desert' | 'snow' | 'city';

export interface BiomeConfig {
  id: Exclude<BiomeType, 'auto'>;
  label: string;
  shoulderColor: [number, number, number];
  groundColor: [number, number, number];
  peakColor: [number, number, number];
  foliageColor: [number, number, number];
  trunkColor: [number, number, number];
}

export const BIOMES: Record<Exclude<BiomeType, 'auto'>, BiomeConfig> = {
  forest: {
    id: 'forest',
    label: 'Alpine Forest',
    shoulderColor: [0.27, 0.31, 0.21],
    groundColor: [0.15, 0.29, 0.14],
    peakColor: [0.46, 0.47, 0.5],
    foliageColor: [0.08, 0.22, 0.11],
    trunkColor: [0.24, 0.14, 0.08],
  },
  desert: {
    id: 'desert',
    label: 'Red Canyon',
    shoulderColor: [0.58, 0.38, 0.24],
    groundColor: [0.72, 0.42, 0.23],
    peakColor: [0.52, 0.24, 0.15],
    foliageColor: [0.18, 0.36, 0.16],
    trunkColor: [0.42, 0.28, 0.18],
  },
  snow: {
    id: 'snow',
    label: 'Snowy Tundra',
    shoulderColor: [0.68, 0.74, 0.8],
    groundColor: [0.86, 0.9, 0.95],
    peakColor: [0.95, 0.97, 1.0],
    foliageColor: [0.78, 0.86, 0.9],
    trunkColor: [0.22, 0.16, 0.12],
  },
  city: {
    id: 'city',
    label: 'Metro City',
    shoulderColor: [0.34, 0.36, 0.39], // Concrete sidewalk
    groundColor: [0.18, 0.2, 0.23],   // Urban block
    peakColor: [0.24, 0.26, 0.3],
    foliageColor: [0.14, 0.28, 0.16],
    trunkColor: [0.25, 0.18, 0.12],
  },
};

export function getActiveBiome(selectedBiome: BiomeType, z: number): BiomeConfig {
  if (selectedBiome !== 'auto') {
    return BIOMES[selectedBiome];
  }
  const distanceKm = Math.abs(z) / 1000;
  const cycle = Math.floor(distanceKm / 1.4) % 4;
  if (cycle === 1) return BIOMES.desert;
  if (cycle === 2) return BIOMES.snow;
  if (cycle === 3) return BIOMES.city;
  return BIOMES.forest;
}

export function getBiomeColor(config: BiomeConfig, distToRoad: number, worldY: number, worldX: number): THREE.Color {
  const tint = (Math.sin(worldX * 0.05) + 1) * 0.025;
  if (distToRoad < 10.5) {
    return new THREE.Color(...config.shoulderColor);
  }
  if (worldY > 36) {
    return new THREE.Color(...config.peakColor);
  }
  return new THREE.Color(
    config.groundColor[0] + tint,
    config.groundColor[1] + tint,
    config.groundColor[2] + tint
  );
}
