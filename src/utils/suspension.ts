import * as THREE from 'three';
import { getRoadPoint } from './procedural';
import { getRenderedGroundHeight } from './terrainMeshHeight';

export interface SuspensionResult {
  chassisY: number;
  pitch: number;
  roll: number;
  wheelDropOffsets: [number, number, number, number];
}

const TIRE_RADIUS = 0.36;
const BASE_WHEEL_LOCAL_Y = 0.14;

export function solveVehicleSuspension(
  posX: number,
  posZ: number,
  heading: number
): SuspensionResult {
  const fwdX = -Math.sin(heading);
  const fwdZ = -Math.cos(heading);
  const rightX = Math.cos(heading);
  const rightZ = -Math.sin(heading);

  const roadCenter = getRoadPoint(posZ);
  const distFromCenter = Math.abs(posX - roadCenter.x);
  const offRoadBlend = THREE.MathUtils.smoothstep(distFromCenter, 6.2, 8.0);

  const aheadRoad = getRoadPoint(posZ + fwdZ * 2.5);
  const behindRoad = getRoadPoint(posZ - fwdZ * 2.5);
  const roadGroundY = roadCenter.y + 0.04;
  const roadChassisY = roadGroundY + (TIRE_RADIUS - BASE_WHEEL_LOCAL_Y);
  // Fixed: behind - ahead so +X Euler rotation pitches the -Z nose DOWN on downhills
  const roadPitch = Math.atan2(behindRoad.y - aheadRoad.y, 5.0);

  if (offRoadBlend <= 0.001) {
    return {
      chassisY: roadChassisY,
      pitch: roadPitch,
      roll: 0,
      wheelDropOffsets: new Array(4).fill(0) as [number, number, number, number],
    };
  }

  const sampleTire = (rightOff: number, fwdOff: number) =>
    getRenderedGroundHeight(
      posX + rightX * rightOff + fwdX * fwdOff,
      posZ + rightZ * rightOff + fwdZ * fwdOff
    );

  const yFL = sampleTire(-0.98, 1.38);
  const yFR = sampleTire(0.98, 1.38);
  const yRL = sampleTire(-0.98, -1.38);
  const yRR = sampleTire(0.98, -1.38);
  const yBelly = getRenderedGroundHeight(posX, posZ);

  const frontAvg = (yFL + yFR) * 0.5;
  const rearAvg = (yRL + yRR) * 0.5;
  const leftAvg = (yFL + yRL) * 0.5;
  const rightAvg = (yFR + yRR) * 0.5;

  // Fixed: rearAvg - frontAvg matches Three.js +X rotation sign
  const offPitch = THREE.MathUtils.clamp(Math.atan2(rearAvg - frontAvg, 2.76), -0.58, 0.58);
  const offRoll = THREE.MathUtils.clamp(Math.atan2(rightAvg - leftAvg, 1.96), -0.58, 0.58);

  const maxTireGround = Math.max(yFL, yFR, yRL, yRR, yBelly + 0.06);
  const avgTireGround = (yFL + yFR + yRL + yRR) * 0.25;
  const supportGround = THREE.MathUtils.lerp(avgTireGround, maxTireGround, 0.65);

  const offChassisY = supportGround + (TIRE_RADIUS - BASE_WHEEL_LOCAL_Y) + 0.02;

  const chassisY = THREE.MathUtils.lerp(roadChassisY, offChassisY, offRoadBlend);
  const pitch = THREE.MathUtils.lerp(roadPitch, offPitch, offRoadBlend);
  const roll = THREE.MathUtils.lerp(0, offRoll, offRoadBlend);

  const wheelGrounds = [yFL, yFR, yRL, yRR];
  const wheelDropOffsets = wheelGrounds.map((wg) => {
    const delta = wg - supportGround;
    return THREE.MathUtils.clamp(delta * offRoadBlend, -0.22, 0.18);
  }) as [number, number, number, number];

  return {
    chassisY,
    pitch,
    roll,
    wheelDropOffsets,
  };
}
