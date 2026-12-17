import React, { useRef, useEffect, useState, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CameraMode,
  TimeOfDay,
  VehicleType,
  getRoadPoint,
  getRoadTangent,
} from '../utils/procedural';
import { BiomeType, getActiveBiome } from '../utils/biomes';
import { CamperVanBody, PickupTruckBody } from './Van';
import { SmoothCoupeBody } from './CarModels';
import { Wheel } from './Wheel';
import { LicensePlate } from './LicensePlate';
import { InteriorCockpit } from './InteriorCockpit';
import { DriftMarks, TireTrackEmitter } from './DriftMarks';
import { ExhaustSmoke } from './ExhaustSmoke';
import { solveVehicleSuspension } from '../utils/suspension';
import { CarCustomization, DEFAULT_CAR_CUSTOMIZATION } from '../utils/db';
import { TrafficCollider } from './Traffic';
import { soundEngine } from '../utils/sound';

export interface VirtualInputs {
  steer: number;
  throttle: boolean;
  brake: boolean;
}

export interface SpawnOverride {
  key: string;
  x: number;
  z: number;
  heading: number;
  distance: number;
}

interface VehicleProps {
  autoDrive: boolean;
  paused: boolean;
  cameraMode: CameraMode;
  timeOfDay: TimeOfDay;
  selectedBiome: BiomeType;
  headlightsOn: boolean;
  onToggleHeadlights: () => void;
  vehicleType: VehicleType;
  paintColor: string;
  customization?: CarCustomization;
  spawnOverride?: SpawnOverride | null;
  virtualInputs: React.MutableRefObject<VirtualInputs>;
  collidersRef: React.MutableRefObject<Array<TrafficCollider>>;
  onUpdateTelemetry: (speedKmh: number, distanceKm: number, x: number, z: number, heading: number) => void;
}

export const Vehicle: React.FC<VehicleProps> = ({
  autoDrive,
  paused,
  cameraMode,
  timeOfDay,
  selectedBiome,
  headlightsOn,
  onToggleHeadlights,
  vehicleType,
  paintColor,
  customization = DEFAULT_CAR_CUSTOMIZATION,
  spawnOverride,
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
  const [cockpitSteer, setCockpitSteer] = useState(0);
  const [cockpitSpeed, setCockpitSpeed] = useState(0);
  const { camera } = useThree();

  const toggleHeadlightsRef = useRef(onToggleHeadlights);
  toggleHeadlightsRef.current = onToggleHeadlights;

  const trackEmitterRef = useRef<TireTrackEmitter>({
    active: false,
    x: 0,
    z: 0,
    heading: 0,
    offRoad: false,
  });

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
      pos: new THREE.Vector3(lanePos.x, lanePos.y + 0.26, 0),
      heading: Math.atan2(-tangent.x, -tangent.z),
    };
  }, []);

  const state = useRef({
    pos: initialSpawn.pos.clone(),
    heading: initialSpawn.heading,
    camHeading: initialSpawn.heading,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    distance: 0,
    bounceVel: new THREE.Vector3(0, 0, 0),
    telemetryTimer: 0,
    keys: { w: false, a: false, s: false, d: false, space: false },
  });

  useEffect(() => {
    if (!spawnOverride) return;
    const susp = solveVehicleSuspension(spawnOverride.x, spawnOverride.z, spawnOverride.heading);
    state.current.pos.set(spawnOverride.x, susp.chassisY, spawnOverride.z);
    state.current.heading = spawnOverride.heading;
    state.current.camHeading = spawnOverride.heading;
    state.current.distance = spawnOverride.distance * 1000;
    state.current.speed = 0;
    state.current.bounceVel.set(0, 0, 0);
  }, [spawnOverride]);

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
      state.current.pos.x + Math.sin(state.current.heading) * 7.2,
      state.current.pos.y + 2.05,
      state.current.pos.z + Math.cos(state.current.heading) * 7.2
    );
    state.current.camHeading = state.current.heading;
    camera.lookAt(
      state.current.pos.x - Math.sin(state.current.heading) * 14,
      state.current.pos.y + 0.75,
      state.current.pos.z - Math.cos(state.current.heading) * 14
    );

    const resetToRoad = () => {
      const z = state.current.pos.z;
      const roadCenter = getRoadPoint(z);
      const tangent = getRoadTangent(z);
      const right = new THREE.Vector3(-tangent.z, 0, tangent.x);
      const lanePos = roadCenter.clone().addScaledVector(right, 2.2);

      state.current.pos.set(lanePos.x, lanePos.y + 0.26, z);
      state.current.heading = Math.atan2(-tangent.x, -tangent.z);
      state.current.camHeading = state.current.heading;
      state.current.speed = 0;
      state.current.steerAngle = 0;
      state.current.bounceVel.set(0, 0, 0);
    };

    const setKey = (e: KeyboardEvent, val: boolean) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') state.current.keys.w = val;
      if (k === 's' || e.key === 'ArrowDown') state.current.keys.s = val;
      if (k === 'a' || e.key === 'ArrowLeft') state.current.keys.a = val;
      if (k === 'd' || e.key === 'ArrowRight') state.current.keys.d = val;
      if (e.code === 'Space') state.current.keys.space = val;
      if (k === 'r' && val) resetToRoad();
      if (k === 'l' && val) toggleHeadlightsRef.current();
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
    const steerSmooth = 1 - Math.exp(-8 * dt);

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

      s.steerAngle = THREE.MathUtils.lerp(s.steerAngle, THREE.MathUtils.clamp(diff * 2.5, -0.5, 0.5), steerSmooth);
      s.speed = THREE.MathUtils.lerp(s.speed, 24, 1 - Math.exp(-1.5 * dt));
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
      s.steerAngle = THREE.MathUtils.lerp(s.steerAngle, combinedSteer * 0.45, steerSmooth);
    }
    const turnFactor = Math.min(Math.abs(s.speed) / 8, 1) * Math.sign(s.speed);
    s.heading += s.steerAngle * 1.65 * turnFactor * dt;

    s.pos.x += -Math.sin(s.heading) * s.speed * dt;
    s.pos.z += -Math.cos(s.heading) * s.speed * dt;

    const boundaryRoad = getRoadPoint(s.pos.z);
    const lateralOffset = s.pos.x - boundaryRoad.x;
    const maxLateral = 840;
    if (Math.abs(lateralOffset) > maxLateral) {
      const sideSign = Math.sign(lateralOffset);
      s.pos.x = boundaryRoad.x + sideSign * maxLateral;
      const impactSpeed = Math.abs(s.speed);
      s.bounceVel.set(-sideSign * Math.max(impactSpeed * 0.75, 10), 0, 0);
      s.speed *= -0.35;
      soundEngine.playCollisionBump(impactSpeed / 30);
    }

    s.pos.x += s.bounceVel.x * dt;
    s.pos.z += s.bounceVel.z * dt;
    s.bounceVel.multiplyScalar(Math.pow(0.03, dt));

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
    const effectiveRadius = 0.36 * customization.tireScale;
    s.wheelSpin -= (s.speed * dt) / effectiveRadius;

    const susp = solveVehicleSuspension(s.pos.x, s.pos.z, s.heading);
    const suspSmooth = 1 - Math.exp(-16 * dt);
    const tireLift = (customization.tireScale - 1) * 0.36;
    const targetChassisY = susp.chassisY + customization.rideHeight + tireLift;
    s.pos.y = THREE.MathUtils.lerp(s.pos.y, targetChassisY, suspSmooth);

    // Update #8 DriftMarks / Tire Track Emitter
    const distFromRoad = Math.abs(s.pos.x - getRoadPoint(s.pos.z).x);
    const isOffRoad = distFromRoad > 6.8;
    const isDrifting =
      Math.abs(s.speed) > 6 &&
      (isOffRoad || s.keys.space || (Math.abs(s.steerAngle) > 0.28 && Math.abs(s.speed) > 15));
    trackEmitterRef.current.active = isDrifting;
    trackEmitterRef.current.x = s.pos.x;
    trackEmitterRef.current.z = s.pos.z;
    trackEmitterRef.current.heading = s.heading;
    trackEmitterRef.current.offRoad = isOffRoad;

    if (carRef.current) {
      carRef.current.position.copy(s.pos);
      carRef.current.rotation.order = 'YXZ';
      carRef.current.rotation.y = s.heading;
      carRef.current.rotation.x = THREE.MathUtils.lerp(carRef.current.rotation.x, susp.pitch, suspSmooth);
      carRef.current.rotation.z = THREE.MathUtils.lerp(carRef.current.rotation.z, susp.roll, suspSmooth);
    }

    if (bodyRef.current) {
      bodyRef.current.rotation.z = THREE.MathUtils.lerp(
        bodyRef.current.rotation.z,
        -s.steerAngle * (s.speed / maxSpeed) * 0.14,
        1 - Math.exp(-8 * dt)
      );
    }

    steerPivotRefs.current.forEach((pivot, idx) => {
      if (pivot) {
        if (idx < 2) pivot.rotation.y = s.steerAngle;
        pivot.position.y = THREE.MathUtils.lerp(
          pivot.position.y,
          0.14 - customization.rideHeight + susp.wheelDropOffsets[idx],
          suspSmooth
        );
      }
    });
    wheelRefs.current.forEach((wheel) => {
      if (wheel) wheel.rotation.x = s.wheelSpin;
    });

    const headingSmooth = 1 - Math.exp(-7 * dt);
    let headingDiff = s.heading - s.camHeading;
    while (headingDiff > Math.PI) headingDiff -= Math.PI * 2;
    while (headingDiff < -Math.PI) headingDiff += Math.PI * 2;
    s.camHeading += headingDiff * headingSmooth;

    if (cameraMode === 'chase') {
      const boomDist = 7.2;
      const boomHeight = vehicleType === 'van' ? 2.45 : 2.05;

      camera.position.set(
        s.pos.x + Math.sin(s.camHeading) * boomDist,
        s.pos.y + boomHeight,
        s.pos.z + Math.cos(s.camHeading) * boomDist
      );
      camera.lookAt(
        s.pos.x - Math.sin(s.camHeading) * 14,
        s.pos.y + (vehicleType === 'van' ? 0.95 : 0.75),
        s.pos.z - Math.cos(s.camHeading) * 14
      );
    } else if (cameraMode === 'hood') {
      const hoodHeight = vehicleType === 'van' ? 1.48 : 1.18;
      camera.position.set(
        s.pos.x - Math.sin(s.heading) * 0.65,
        s.pos.y + hoodHeight,
        s.pos.z - Math.cos(s.heading) * 0.65
      );
      camera.lookAt(
        s.pos.x - Math.sin(s.heading) * 24,
        s.pos.y + hoodHeight - 0.15,
        s.pos.z - Math.cos(s.heading) * 24
      );
    } else if (cameraMode === 'cockpit' && carRef.current) {
      carRef.current.updateMatrixWorld(true);
      const eyeY = vehicleType === 'van' ? 1.38 : 1.12;
      const eyeZ = vehicleType === 'van' ? -0.22 : -0.12;
      const eyeLocal = new THREE.Vector3(-0.42, eyeY, eyeZ);
      const lookLocal = new THREE.Vector3(-0.42, eyeY - 0.12, -22);
      camera.position.copy(eyeLocal.applyMatrix4(carRef.current.matrixWorld));
      camera.lookAt(lookLocal.applyMatrix4(carRef.current.matrixWorld));
    }

    if (cameraMode === 'cockpit') {
      setCockpitSteer(s.steerAngle);
    }

    s.telemetryTimer += dt;
    if (s.telemetryTimer >= 0.25) {
      s.telemetryTimer = 0;
      const kmh = Math.abs(Math.round(s.speed * 3.6));
      setCockpitSpeed(kmh);
      onUpdateTelemetry(kmh, s.distance / 1000, s.pos.x, s.pos.z, s.heading);
    }
  });
  const leftBlinkerLit = blinkerMode === 'left' && blinkOn;
  const rightBlinkerLit = blinkerMode === 'right' && blinkOn;
  const activePaint = customization.paintColor || paintColor;
  const activeBiomeId = getActiveBiome(selectedBiome, state.current.pos.z).id;

  const wheelConfigs: Array<{ pos: [number, number, number] }> = [
    { pos: [-0.98, 0.14, -1.38] },
    { pos: [0.98, 0.14, -1.38] },
    { pos: [-0.98, 0.14, 1.38] },
    { pos: [0.98, 0.14, 1.38] },
  ];

  return (
    <>
      <DriftMarks emitterRef={trackEmitterRef} />
      <ExhaustSmoke
        carPos={state.current.pos}
        carHeading={state.current.heading}
        speedKmh={cockpitSpeed}
        vehicleType={vehicleType}
        biome={activeBiomeId}
        timeOfDay={timeOfDay}
      />

      <group ref={carRef}>
        <group ref={bodyRef}>
          {cameraMode !== 'cockpit' && (
            <>
              {vehicleType === 'van' && (
                <CamperVanBody paintColor={activePaint} headlightsOn={headlightsOn} braking={braking} />
              )}
              {vehicleType === 'pickup' && (
                <PickupTruckBody paintColor={activePaint} headlightsOn={headlightsOn} braking={braking} />
              )}
              {vehicleType === 'coupe' && (
                <SmoothCoupeBody
                  paintColor={activePaint}
                  accentColor={customization.accentColor}
                  finish={customization.finish}
                  headlightsOn={headlightsOn}
                  headlightColor={customization.headlightColor}
                  braking={braking}
                />
              )}
            </>
          )}

          {cameraMode === 'cockpit' && (
            <InteriorCockpit
              vehicleType={vehicleType}
              paintColor={activePaint}
              accentColor={customization.accentColor}
              steerAngle={cockpitSteer}
              speedKmh={cockpitSpeed}
              headlightsOn={headlightsOn}
            />
          )}

          <LicensePlate
            text={customization.plateText}
            position={vehicleType === 'van' ? [0, 0.45, 2.38] : [0, 0.42, 2.22]}
          />

          {customization.underglowColor !== 'none' && (
            <pointLight
              position={[0, 0.08, 0]}
              color={customization.underglowColor}
              intensity={8}
              distance={5}
            />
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
                color={customization.headlightColor}
              />
              <spotLight
                position={[0.65, 0.5, -2.3]}
                target={rightLightTarget}
                angle={0.48}
                penumbra={0.5}
                intensity={140}
                distance={95}
                color={customization.headlightColor}
              />
            </>
          )}
        </group>

        {wheelConfigs.map((w, idx) => (
          <Wheel
            key={idx}
            position={w.pos}
            isLeft={idx % 2 === 0}
            rimColor={customization.rimColor}
            tireScale={customization.tireScale}
            steerRef={(el) => {
              steerPivotRefs.current[idx] = el;
            }}
            wheelRef={(el) => {
              wheelRefs.current[idx] = el;
            }}
          />
        ))}
      </group>
    </>
  );
};
