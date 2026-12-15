import React, { useRef, useEffect, useState, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CameraMode, TimeOfDay, getRoadPoint, getRoadTangent, getTerrainHeight } from '../utils/procedural';

interface VehicleProps {
  autoDrive: boolean;
  cameraMode: CameraMode;
  timeOfDay: TimeOfDay;
  onUpdateTelemetry: (speedKmh: number, distanceKm: number, z: number) => void;
}

export const Vehicle: React.FC<VehicleProps> = ({
  autoDrive,
  cameraMode,
  timeOfDay,
  onUpdateTelemetry,
}) => {
  const carRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<(THREE.Group | null)[]>([]);
  const steerPivotRefs = useRef<(THREE.Group | null)[]>([]);
  const [braking, setBraking] = useState(false);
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
      pos: new THREE.Vector3(lanePos.x, lanePos.y + 0.44, 0),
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
    keys: { w: false, a: false, s: false, d: false, space: false },
  });

  useEffect(() => {
    // Snap camera directly behind the car on frame 1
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

      state.current.pos.set(lanePos.x, lanePos.y + 0.44, z);
      state.current.heading = Math.atan2(-tangent.x, -tangent.z);
      state.current.speed = 0;
      state.current.steerAngle = 0;
    };

    const setKey = (e: KeyboardEvent, val: boolean) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') state.current.keys.w = val;
      if (k === 's' || e.key === 'ArrowDown') state.current.keys.s = val;
      if (k === 'a' || e.key === 'ArrowLeft') state.current.keys.a = val;
      if (k === 'd' || e.key === 'ArrowRight') state.current.keys.d = val;
      if (e.code === 'Space') state.current.keys.space = val;
      if (k === 'r' && val) resetToRoad();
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
    const dt = Math.min(rawDelta, 0.05);
    const s = state.current;
    const maxSpeed = 35;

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
      const isBrakingNow = s.keys.s || s.keys.space;
      if (isBrakingNow !== braking) setBraking(isBrakingNow);

      if (s.keys.w) s.speed += 14.5 * dt;
      else if (s.keys.s) s.speed -= 24 * dt;
      else s.speed *= Math.pow(0.86, dt);

      if (s.keys.space) s.speed *= Math.pow(0.12, dt);
      s.speed = THREE.MathUtils.clamp(s.speed, -10, maxSpeed);

      const targetSteer = (s.keys.a ? 1 : 0) - (s.keys.d ? 1 : 0);
      s.steerAngle = THREE.MathUtils.lerp(s.steerAngle, targetSteer * 0.45, dt * 7);
    }

    const turnFactor = Math.min(Math.abs(s.speed) / 8, 1) * Math.sign(s.speed);
    s.heading += s.steerAngle * 1.65 * turnFactor * dt;

    s.pos.x += -Math.sin(s.heading) * s.speed * dt;
    s.pos.z += -Math.cos(s.heading) * s.speed * dt;
    s.distance += Math.abs(s.speed) * dt;
    s.wheelSpin -= (s.speed * dt) / 0.36;

    const groundY = getTerrainHeight(s.pos.x, s.pos.z);
    s.pos.y = THREE.MathUtils.lerp(s.pos.y, groundY + 0.44, dt * 20);

    const frontSample = getTerrainHeight(
      s.pos.x - Math.sin(s.heading) * 2.1,
      s.pos.z - Math.cos(s.heading) * 2.1
    );
    const pitch = Math.atan2(frontSample - groundY, 2.1);

    if (carRef.current) {
      carRef.current.position.copy(s.pos);
      carRef.current.rotation.set(pitch, s.heading, 0);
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
        Math.sin(s.heading) * 6.8,
        2.45,
        Math.cos(s.heading) * 6.8
      );
      camera.position.lerp(s.pos.clone().add(idealOffset), dt * 8);
      camera.lookAt(
        s.pos.clone().add(new THREE.Vector3(-Math.sin(s.heading) * 12, 1.1, -Math.cos(s.heading) * 12))
      );
    } else if (cameraMode === 'hood') {
      camera.position.copy(
        s.pos.clone().add(new THREE.Vector3(-Math.sin(s.heading) * 0.45, 1.12, -Math.cos(s.heading) * 0.45))
      );
      camera.lookAt(
        s.pos.clone().add(new THREE.Vector3(-Math.sin(s.heading) * 24, 0.95, -Math.cos(s.heading) * 24))
      );
    }

    onUpdateTelemetry(Math.abs(Math.round(s.speed * 3.6)), s.distance / 1000, s.pos.z);
  });
  const headlightsOn = timeOfDay === 'night' || timeOfDay === 'sunset';

  const wheelConfigs = [
    { pos: [-0.96, 0.14, -1.35] as [number, number, number], front: true },
    { pos: [0.96, 0.14, -1.35] as [number, number, number], front: true },
    { pos: [-0.96, 0.14, 1.35] as [number, number, number], front: false },
    { pos: [0.96, 0.14, 1.35] as [number, number, number], front: false },
  ];

  return (
    <group ref={carRef}>
      <group ref={bodyRef}>
        <mesh position={[0, 0.34, 0]} castShadow>
          <boxGeometry args={[1.94, 0.44, 4.4]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.78} roughness={0.18} />
        </mesh>

        <mesh position={[0, 0.48, -1.35]} rotation={[0.08, 0, 0]} castShadow>
          <boxGeometry args={[1.82, 0.22, 1.65]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.78} roughness={0.18} />
        </mesh>

        <mesh position={[0, 0.92, 0.25]} castShadow>
          <boxGeometry args={[1.52, 0.12, 1.35]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.78} roughness={0.18} />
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

        <mesh position={[0, 0.26, -2.21]}>
          <boxGeometry args={[1.2, 0.22, 0.04]} />
          <meshStandardMaterial color="#090d16" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.14, -2.23]}>
          <boxGeometry args={[1.92, 0.06, 0.12]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} />
        </mesh>

        <mesh position={[0, 0.18, 2.21]}>
          <boxGeometry args={[1.65, 0.18, 0.05]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} />
        </mesh>
        {[-0.55, 0.55].map((x, i) => (
          <mesh key={i} position={[x, 0.17, 2.24]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.1, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.15} />
          </mesh>
        ))}

        {[-1.02, 1.02].map((x, i) => (
          <mesh key={i} position={[x, 0.64, -0.45]}>
            <boxGeometry args={[0.2, 0.09, 0.14]} />
            <meshStandardMaterial color="#f8fafc" metalness={0.78} roughness={0.18} />
          </mesh>
        ))}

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

        {headlightsOn && (
          <>
            <primitive object={leftLightTarget} />
            <primitive object={rightLightTarget} />
            <spotLight
              position={[-0.65, 0.45, -2.25]}
              target={leftLightTarget}
              angle={0.48}
              penumbra={0.5}
              intensity={140}
              distance={95}
              color="#fef9c3"
            />
            <spotLight
              position={[0.65, 0.45, -2.25]}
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
