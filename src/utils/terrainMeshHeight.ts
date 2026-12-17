import * as THREE from 'three';
import { getRoadPoint, getTerrainHeight } from './procedural';

const CHUNK_WIDTH = 1800;
const CHUNK_LENGTH = 200;
const SEGMENTS_X = 140;
const SEGMENTS_Z = 60;


const STEP_X = CHUNK_WIDTH / SEGMENTS_X;   // 11.25m
const STEP_Z = CHUNK_LENGTH / SEGMENTS_Z; // 3.333m

// Matches the exact vertex height of the rendered WorldGenerator terrain mesh
export function getRenderedGroundHeight(x: number, z: number): number {
  const roadCenter = getRoadPoint(z);
  const distFromRoad = Math.abs(x - roadCenter.x);

  // Asphalt ribbon sits at roadCenter.y + 0.04
  if (distFromRoad <= 6.6) {
    return roadCenter.y + 0.04;
  }

  // Snap to the exact grid cell used by WorldGenerator's PlaneGeometry
  const localX = x - roadCenter.x;
  const gx0 = Math.floor(localX / STEP_X) * STEP_X;
  const gx1 = gx0 + STEP_X;

  const gz0 = Math.floor(z / STEP_Z) * STEP_Z;
  const gz1 = gz0 + STEP_Z;

  const tx = THREE.MathUtils.clamp((localX - gx0) / STEP_X, 0, 1);
  const tz = THREE.MathUtils.clamp((z - gz0) / STEP_Z, 0, 1);

  const rc0 = getRoadPoint(gz0).x;
  const rc1 = getRoadPoint(gz1).x;

  const h00 = getTerrainHeight(rc0 + gx0, gz0);
  const h10 = getTerrainHeight(rc0 + gx1, gz0);
  const h01 = getTerrainHeight(rc1 + gx0, gz1);
  const h11 = getTerrainHeight(rc1 + gx1, gz1);

  // Bilinear interpolation across the rendered terrain quad
  const h0 = THREE.MathUtils.lerp(h00, h10, tx);
  const h1 = THREE.MathUtils.lerp(h01, h11, tx);
  const meshY = THREE.MathUtils.lerp(h0, h1, tz);

  // Also never let ground height be lower than exact analytical height
  return Math.max(meshY, getTerrainHeight(x, z));
}
