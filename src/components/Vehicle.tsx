import React, { useRef, useEffect, useState, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CameraMode,
  TimeOfDay,
  VehicleType,
  getRoadPoint,
  getRoadTangent,
  getTerrainHeight,
} from '../utils/procedural';
import { CamperVanBody, PickupTruckBody } from './Van';
import { TrafficCollider } from './Traffic';
import { soundEngine } from '../utils/sound';

export interface VirtualInputs {
  steer: number;
  throttle: boolean;
  brake: boolean;
}

interface VehicleProps {
  autoDrive: boolean;
  paused: boolean;
  cameraMode: CameraMode;
  timeOfDay: TimeOfDay;
  vehicleType: VehicleType;
  paintColor: string;
  virtualInputs: React.MutableRefObject<VirtualInputs>;
  collidersRef: React.MutableRefObject<Array<TrafficCollider>>;
  onUpdateTelemetry: (speedKmh: number, distanceKm: number, x: number, z: number, heading: number) => void;
}

export const Vehicle: React.FC<VehicleProps> = ({
  autoDrive,
  paused,
  cameraMode,
  timeOfDay,
  vehicleType,
  paintColor,
  virtualInputs,
  collidersRef,
  onUpdateTelemetry,
}) => {
  const carRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<(THREE.Group | null)[]>([]);
  const steerPivotRefs = useRef<(THREE.Group | null)[]>([]);
  const [braking, setBraking] = useState(false);
  const [blinkerMode, setBlinkerMode] = useState<'none' | 'left' | 'right'>('none');
  const [blinkOn, setBlinkOn] = useState(false);
  const { camera } = useThree();

  const leftLightTarget = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.position.set(-0.65, -0.4, -30);
    return obj;
  }, []);

  const rightLightTarget = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.position.set(0.65, -0.4, -30);
    return obj;
  }, []);

  const initialSpawn = useMemo(() => {
    const road = getRoadPoint(0);
    const tangent = getRoadTangent(0);
    const right = new THREE.Vector3(-tangent.z, 0, tangent.x);
    const lanePos = road.clone().addScaledVector(right, 2.2);
    return {
      pos: new THREE.Vector3(lanePos.x, lanePos.y + 0.52, 0),
      heading: Math.atan2(-tangent.x, -tangent.z),
    };
  }, []);

  const state = useRef({
    pos: initialSpawn.pos.clone(),
    heading: initialSpawn.heading,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    distance: 0,
    bounceVel: new THREE.Vector3(0, 0, 0),
    keys: { w: false, a: false, s: false, d: false, space: false },
  });
  useEffect(() => {
    if (blinkerMode === 'none') {
      setBlinkOn(false);
      return;
    }
    setBlinkOn(true);
    soundEngine.playBlinkerTick(true);
    let active = true;
    const interval = setInterval(() => {
      active = !active;
      setBlinkOn(active);
      soundEngine.playBlinkerTick(active);
    }, 420);
    return () => clearInterval(interval);
  }, [blinkerMode]);

  useEffect(() => {
    camera.position.set(
      state.current.pos.x + Math.sin(state.current.heading) * 6.8,
      state.current.pos.y + 2.0,
      state.current.pos.z + Math.cos(state.current.heading) * 6.8
    );
    camera.lookAt(
      state.current.pos.x - Math.sin(state.current.heading) * 12,
      state.current.pos.y + 0.65,
      state.current.pos.z - Math.cos(state.current.heading) * 12
    );

    const resetToRoad = () => {
      const z = state.current.pos.z;
      const roadCenter = getRoadPoint(z);
      const tangent = getRoadTangent(z);
      const right = new THREE.Vector3(-tangent.z, 0, tangent.x);
      const lanePos = roadCenter.clone().addScaledVector(right, 2.2);

      state.current.pos.set(lanePos.x, lanePos.y + 0.52, z);
      state.current.heading = Math.atan2(-tangent.x, -tangent.z);
      state.current.speed = 0;
      state.current.steerAngle = 0;
      state.current.bounceVel.set(0, 0, 0);
    };

    const setKey = (e: KeyboardEvent, val: boolean) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') state.current.keys.w = val;
      if (k === 's' || e.key === 'ArrowDown') state.current.keys.s = val;
      if (k === 'a' || e.key === 'ArrowLeft') state.current.keys.a = val;
      if (k === 'd' || e.key === 'ArrowRight') state.current.keys.d = val;
      if (e.code === 'Space') state.current.keys.space = val;
      if (k === 'r' && val) resetToRoad();
      if (k === 'q' && val) {
        soundEngine.init();
        setBlinkerMode((prev) => (prev === 'left' ? 'none' : 'left'));
      }
      if (k === 'e' && val) {
        soundEngine.init();
        setBlinkerMode((prev) => (prev === 'right' ? 'none' : 'right'));
      }
    };

    const down = (e: KeyboardEvent) => setKey(e, true);
    const up = (e: KeyboardEvent) => setKey(e, false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [camera]);

  useFrame((_, rawDelta) => {
    if (paused) return;

    const dt = Math.min(rawDelta, 0.05);
    const s = state.current;
    const vIn = virtualInputs.current;
    const maxSpeed = vehicleType === 'coupe' ? 36 : vehicleType === 'pickup' ? 32 : 29;

    if (autoDrive) {
      const lookAheadZ = s.pos.z - 16;
      const roadCenter = getRoadPoint(lookAheadZ);
      const tangent = getRoadTangent(lookAheadZ);
      const right = new THREE.Vector3(-tangent.z, 0, tangent.x);
      const targetPos = roadCenter.clone().addScaledVector(right, 2.4);

      const desiredHeading = Math.atan2(-(targetPos.x - s.pos.x), -(targetPos.z - s.pos.z));
      let diff = desiredHeading - s.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      s.steerAngle = THREE.MathUtils.lerp(s.steerAngle, THREE.MathUtils.clamp(diff * 2.5, -0.5, 0.5), dt * 6);
      s.speed = THREE.MathUtils.lerp(s.speed, 24, dt * 1.5);
      if (braking) setBraking(false);
    } else {
      const throttleActive = s.keys.w || vIn.throttle;
      const brakeActive = s.keys.s || s.keys.space || vIn.brake;
      if (brakeActive !== braking) setBraking(brakeActive);

      if (throttleActive) s.speed += 14.5 * dt;
      else if (s.keys.s || vIn.brake) s.speed -= 24 * dt;
      else s.speed *= Math.pow(0.86, dt);

      if (s.keys.space) s.speed *= Math.pow(0.12, dt);
      s.speed = THREE.MathUtils.clamp(s.speed, -10, maxSpeed);

      const keySteer = (s.keys.a ? 1 : 0) - (s.keys.d ? 1 : 0);
      const combinedSteer = Math.abs(vIn.steer) > 0.02 ? vIn.steer : keySteer;
      s.steerAngle = THREE.MathUtils.lerp(s.steerAngle, combinedSteer * 0.45, dt * 7);
    }
    const turnFactor = Math.min(Math.abs(s.speed) / 8, 1) * Math.sign(s.speed);
    s.heading += s.steerAngle * 1.65 * turnFactor * dt;

    s.pos.x += -Math.sin(s.heading) * s.speed * dt;
    s.pos.z += -Math.cos(s.heading) * s.speed * dt;

    // Elastic bounce-back momentum & decay
    s.pos.x += s.bounceVel.x * dt;
    s.pos.z += s.bounceVel.z * dt;
    s.bounceVel.multiplyScalar(Math.pow(0.03, dt));

    // Check collisions against AI traffic vehicles
    const playerRadius = 1.95;
    for (const ai of collidersRef.current) {
      const dx = s.pos.x - ai.x;
      const dz = s.pos.z - ai.z;
      const distSq = dx * dx + dz * dz;
      const minDist = playerRadius + ai.radius;

      if (distSq < minDist * minDist && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = minDist - dist;

        s.pos.x += nx * (overlap + 0.15);
        s.pos.z += nz * (overlap + 0.15);

        const forwardX = -Math.sin(s.heading);
        const forwardZ = -Math.cos(s.heading);
        const relVx = forwardX * s.speed - ai.vx;
        const relVz = forwardZ * s.speed - ai.vz;
        const impactSpeed = Math.abs(relVx * nx + relVz * nz);

        const bounceStrength = Math.max(impactSpeed * 0.85, 11);
        s.bounceVel.set(nx * bounceStrength, 0, nz * bounceStrength);
        s.speed *= -0.35;

        soundEngine.playCollisionBump(impactSpeed / 30);
      }
    }

    s.distance += Math.abs(s.speed) * dt;
    s.wheelSpin -= (s.speed * dt) / 0.36;

    // 4-Wheel Ground Contact Sampling
    const cosH = Math.cos(s.heading);
    const sinH = Math.sin(s.heading);
    const sampleWheelY = (lx: number, lz: number) => {
      const wx = s.pos.x + lx * cosH + lz * sinH;
      const wz = s.pos.z - lx * sinH + lz * cosH;
      return getTerrainHeight(wx, wz);
    };

    const yFL = sampleWheelY(-0.98, -1.45);
    const yFR = sampleWheelY(0.98, -1.45);
    const yRL = sampleWheelY(-0.98, 1.45);
    const yRR = sampleWheelY(0.98, 1.45);
    const yCenter = getTerrainHeight(s.pos.x, s.pos.z);

    const avgY = (yFL + yFR + yRL + yRR) * 0.25;
    const supportY = Math.max(avgY, yCenter);
    s.pos.y = THREE.MathUtils.lerp(s.pos.y, supportY + 0.52, dt * 24);

    const frontAvg = (yFL + yFR) * 0.5;
    const rearAvg = (yRL + yRR) * 0.5;
    const leftAvg = (yFL + yRL) * 0.5;
    const rightAvg = (yFR + yRR) * 0.5;

    const pitch = Math.atan2(frontAvg - rearAvg, 2.9);
    const terrainRoll = Math.atan2(leftAvg - rightAvg, 1.96);

    if (carRef.current) {
      carRef.current.position.copy(s.pos);
      carRef.current.rotation.set(pitch, s.heading, terrainRoll);
    }

    if (bodyRef.current) {
      bodyRef.current.rotation.z = THREE.MathUtils.lerp(
        bodyRef.current.rotation.z,
        -s.steerAngle * (s.speed / maxSpeed) * 0.14,
        dt * 8
      );
    }

    steerPivotRefs.current.forEach((pivot) => {
      if (pivot) pivot.rotation.y = s.steerAngle;
    });
    wheelRefs.current.forEach((wheel) => {
      if (wheel) wheel.rotation.x = s.wheelSpin;
    });

    if (cameraMode === 'chase') {
      const idealOffset = new THREE.Vector3(
        Math.sin(s.heading) * 7.2,
        vehicleType === 'van' ? 2.95 : 2.55,
        Math.cos(s.heading) * 7.2
      );
      const targetCamPos = s.pos.clone().add(idealOffset);
      const camGroundY = getTerrainHeight(targetCamPos.x, targetCamPos.z);
      targetCamPos.y = Math.max(targetCamPos.y, camGroundY + 1.85);

      camera.position.lerp(targetCamPos, dt * 9);
      camera.lookAt(
        s.pos.clone().add(new THREE.Vector3(-Math.sin(s.heading) * 12, 1.25, -Math.cos(s.heading) * 12))
      );
    } else if (cameraMode === 'hood') {
      const hoodHeight = vehicleType === 'van' ? 1.48 : 1.18;
      camera.position.copy(
        s.pos.clone().add(new THREE.Vector3(-Math.sin(s.heading) * 0.65, hoodHeight, -Math.cos(s.heading) * 0.65))
      );
      camera.lookAt(
        s.pos.clone().add(new THREE.Vector3(-Math.sin(s.heading) * 24, hoodHeight - 0.15, -Math.cos(s.heading) * 24))
      );
    }

    onUpdateTelemetry(Math.abs(Math.round(s.speed * 3.6)), s.distance / 1000, s.pos.x, s.pos.z, s.heading);
  });
  const headlightsOn = timeOfDay === 'night' || timeOfDay === 'sunset';
  const leftBlinkerLit = blinkerMode === 'left' && blinkOn;
  const rightBlinkerLit = blinkerMode === 'right' && blinkOn;

  const wheelConfigs = [
    { pos: [-0.98, 0.14, -1.38] as [number, number, number], front: true },
    { pos: [0.98, 0.14, -1.38] as [number, number, number], front: true },
    { pos: [-0.98, 0.14, 1.38] as [number, number, number], front: false },
    { pos: [0.98, 0.14, 1.38] as [number, number, number], front: false },
  ];

  return (
    <group ref={carRef}>
      <group ref={bodyRef}>
        {vehicleType === 'van' && (
          <CamperVanBody paintColor={paintColor} headlightsOn={headlightsOn} braking={braking} />
        )}
        {vehicleType === 'pickup' && (
          <PickupTruckBody paintColor={paintColor} headlightsOn={headlightsOn} braking={braking} />
        )}
        {vehicleType === 'coupe' && (
          <>
            <mesh position={[0, 0.34, 0]} castShadow>
              <boxGeometry args={[1.94, 0.44, 4.4]} />
              <meshStandardMaterial color={paintColor} metalness={0.75} roughness={0.18} />
            </mesh>
            <mesh position={[0, 0.48, -1.35]} rotation={[0.08, 0, 0]} castShadow>
              <boxGeometry args={[1.82, 0.22, 1.65]} />
              <meshStandardMaterial color={paintColor} metalness={0.75} roughness={0.18} />
            </mesh>
            <mesh position={[0, 0.92, 0.25]} castShadow>
              <boxGeometry args={[1.52, 0.12, 1.35]} />
              <meshStandardMaterial color={paintColor} metalness={0.75} roughness={0.18} />
            </mesh>
            <mesh position={[0, 0.74, -0.68]} rotation={[-0.68, 0, 0]}>
              <boxGeometry args={[1.56, 0.08, 0.92]} />
              <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} />
            </mesh>
            <mesh position={[0, 0.73, 1.28]} rotation={[0.58, 0, 0]}>
              <boxGeometry args={[1.54, 0.08, 1.15]} />
              <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} />
            </mesh>
            <mesh position={[0, 0.71, 0.28]}>
              <boxGeometry args={[1.58, 0.36, 1.75]} />
              <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} />
            </mesh>
            <mesh position={[0, 0.61, 2.08]} castShadow>
              <boxGeometry args={[1.76, 0.07, 0.24]} />
              <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
            </mesh>
            {[-0.68, 0.68].map((x, i) => (
              <mesh key={i} position={[x, 0.4, -2.21]}>
                <boxGeometry args={[0.38, 0.1, 0.04]} />
                <meshBasicMaterial color={headlightsOn ? '#fef08a' : '#e2e8f0'} />
              </mesh>
            ))}
            {[-0.68, 0.68].map((x, i) => (
              <mesh key={i} position={[x, 0.44, 2.21]}>
                <boxGeometry args={[0.46, 0.1, 0.04]} />
                <meshBasicMaterial color={braking ? '#ff2a2a' : '#dc2626'} />
              </mesh>
            ))}
          </>
        )}

        <mesh position={[-0.94, 0.42, -2.22]}>
          <boxGeometry args={[0.14, 0.1, 0.06]} />
          <meshBasicMaterial color={leftBlinkerLit ? '#fbbf24' : '#78350f'} />
        </mesh>
        <mesh position={[-0.94, 0.46, 2.22]}>
          <boxGeometry args={[0.14, 0.1, 0.06]} />
          <meshBasicMaterial color={leftBlinkerLit ? '#fbbf24' : '#78350f'} />
        </mesh>
        <mesh position={[0.94, 0.42, -2.22]}>
          <boxGeometry args={[0.14, 0.1, 0.06]} />
          <meshBasicMaterial color={rightBlinkerLit ? '#fbbf24' : '#78350f'} />
        </mesh>
        <mesh position={[0.94, 0.46, 2.22]}>
          <boxGeometry args={[0.14, 0.1, 0.06]} />
          <meshBasicMaterial color={rightBlinkerLit ? '#fbbf24' : '#78350f'} />
        </mesh>

        {headlightsOn && (
          <>
            <primitive object={leftLightTarget} />
            <primitive object={rightLightTarget} />
            <spotLight
              position={[-0.65, 0.5, -2.3]}
              target={leftLightTarget}
              angle={0.48}
              penumbra={0.5}
              intensity={140}
              distance={95}
              color="#fef9c3"
            />
            <spotLight
              position={[0.65, 0.5, -2.3]}
              target={rightLightTarget}
              angle={0.48}
              penumbra={0.5}
              intensity={140}
              distance={95}
              color="#fef9c3"
            />
          </>
        )}
      </group>

      {wheelConfigs.map((w, idx) => (
        <group
          key={idx}
          position={w.pos}
          ref={(el) => {
            if (w.front) steerPivotRefs.current[idx] = el;
          }}
        >
          <group
            ref={(el) => {
              wheelRefs.current[idx] = el;
            }}
          >
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.36, 0.36, 0.28, 20]} />
              <meshStandardMaterial color="#111827" roughness={0.85} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.23, 0.23, 0.29, 14]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
};
