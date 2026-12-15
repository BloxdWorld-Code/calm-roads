import React, { useRef, useEffect, useState } from 'react';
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

  const state = useRef({
    pos: new THREE.Vector3(0, 0.5, 0),
    heading: 0,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    distance: 0,
    keys: { w: false, a: false, s: false, d: false, space: false },
  });

  useEffect(() => {
    const setKey = (e: KeyboardEvent, val: boolean) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') state.current.keys.w = val;
      if (k === 's' || e.key === 'ArrowDown') state.current.keys.s = val;
      if (k === 'a' || e.key === 'ArrowLeft') state.current.keys.a = val;
      if (k === 'd' || e.key === 'ArrowRight') state.current.keys.d = val;
      if (e.code === 'Space') state.current.keys.space = val;
    };
    const down = (e: KeyboardEvent) => setKey(e, true);
    const up = (e: KeyboardEvent) => setKey(e, false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const s = state.current;
    const maxSpeed = 34;

    if (autoDrive) {
      const lookAheadZ = s.pos.z - 15;
      const roadCenter = getRoadPoint(lookAheadZ);
      const tangent = getRoadTangent(lookAheadZ);
      const right = new THREE.Vector3(-tangent.z, 0, tangent.x);
      const targetPos = roadCenter.clone().addScaledVector(right, 2.4);

      const desiredHeading = Math.atan2(-(targetPos.x - s.pos.x), -(targetPos.z - s.pos.z));
      let diff = desiredHeading - s.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      s.steerAngle = THREE.MathUtils.lerp(s.steerAngle, THREE.MathUtils.clamp(diff * 2.5, -0.5, 0.5), dt * 6);
      s.speed = THREE.MathUtils.lerp(s.speed, 23, dt * 1.5);
      if (braking) setBraking(false);
    } else {
      const isBrakingNow = s.keys.s || s.keys.space;
      if (isBrakingNow !== braking) setBraking(isBrakingNow);

      if (s.keys.w) s.speed += 14 * dt;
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

    // Ground & Pitch alignment
    const groundY = getTerrainHeight(s.pos.x, s.pos.z);
    s.pos.y = THREE.MathUtils.lerp(s.pos.y, groundY + 0.45, dt * 18);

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
        -s.steerAngle * (s.speed / maxSpeed) * 0.15,
        dt * 8
      );
    }

    // Animate Steering & Wheel Spin
    steerPivotRefs.current.forEach((pivot) => {
      if (pivot) pivot.rotation.y = s.steerAngle;
    });
    wheelRefs.current.forEach((wheel) => {
      if (wheel) wheel.rotation.x = s.wheelSpin;
    });

    // Camera tracking
    if (cameraMode === 'chase') {
      const idealOffset = new THREE.Vector3(
        Math.sin(s.heading) * 7.2,
        2.65,
        Math.cos(s.heading) * 7.2
      );
      camera.position.lerp(s.pos.clone().add(idealOffset), dt * 8);
      camera.lookAt(
        s.pos.clone().add(new THREE.Vector3(-Math.sin(s.heading) * 11, 1.15, -Math.cos(s.heading) * 11))
      );
    } else if (cameraMode === 'hood') {
      camera.position.copy(
        s.pos.clone().add(new THREE.Vector3(-Math.sin(s.heading) * 0.55, 1.15, -Math.cos(s.heading) * 0.55))
      );
      camera.lookAt(
        s.pos.clone().add(new THREE.Vector3(-Math.sin(s.heading) * 22, 0.95, -Math.cos(s.heading) * 22))
      );
    }

    onUpdateTelemetry(Math.abs(Math.round(s.speed * 3.6)), s.distance / 1000, s.pos.z);
  });

  const headlightsOn = timeOfDay === 'night' || timeOfDay === 'sunset';

  return (
    <group ref={carRef}>
      <group ref={bodyRef}>
        {/* Metallic Grand Tourer Body */}
        <mesh position={[0, 0.35, 0]} castShadow>
          <boxGeometry args={[1.92, 0.52, 4.35]} />
          <meshStandardMaterial color="#f1f5f9" metalness={0.72} roughness={0.2} />
        </mesh>

        {/* Tinted Glass Cabin */}
        <mesh position={[0, 0.82, 0.2]} castShadow>
          <boxGeometry args={[1.64, 0.48, 2.15]} />
          <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.1} />
        </mesh>

        {/* Side Mirrors */}
        <mesh position={[-1.02, 0.65, -0.55]}>
          <boxGeometry args={[0.18, 0.1, 0.14]} />
          <meshStandardMaterial color="#f1f5f9" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[1.02, 0.65, -0.55]}>
          <boxGeometry args={[0.18, 0.1, 0.14]} />
          <meshStandardMaterial color="#f1f5f9" metalness={0.7} roughness={0.2} />
        </mesh>

        {/* Headlights */}
        {[-0.66, 0.66].map((x, i) => (
          <mesh key={i} position={[x, 0.38, -2.18]}>
            <boxGeometry args={[0.36, 0.13, 0.05]} />
            <meshBasicMaterial color={headlightsOn ? '#fef08a' : '#e2e8f0'} />
          </mesh>
        ))}

        {/* Dynamic Brake / Tail Lights */}
        {[-0.66, 0.66].map((x, i) => (
          <mesh key={i} position={[x, 0.42, 2.18]}>
            <boxGeometry args={[0.42, 0.13, 0.05]} />
            <meshBasicMaterial color={braking ? '#ff2a2a' : '#991b1b'} />
          </mesh>
        ))}

        {headlightsOn && (
          <spotLight
            position={[0, 0.6, -2.1]}
            target-position={[0, 0, -28]}
            angle={0.58}
            penumbra={0.55}
            intensity={140}
            distance={95}
            color="#fef9c3"
          />
        )}
      </group>

      {/* 4 Wheels with Front Steering Pivots */}
      {[
        { pos: [-0.96, 0.14, -1.35] as [number, number, number], front: true },
        { pos: [0.96, 0.14, -1.35] as [number, number, number], front: true },
        { pos: [-0.96, 0.14, 1.35] as [number, number, number], front: false },
        { pos: [0.96, 0.14, 1.35] as [number, number, number], front: false },
      ].map((w, idx) => (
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
              <cylinderGeometry args={[0.36, 0.36, 0.28, 18]} />
              <meshStandardMaterial color="#111827" roughness={0.85} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.21, 0.21, 0.29, 12]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
};

