import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getRoadPoint, getRoadTangent, TimeOfDay } from '../utils/procedural';
import { SmoothCoupeBody } from './CarModels';

export type TrafficDensity = 'off' | 'light' | 'busy';

export interface TrafficCollider {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
}

interface TrafficProps {
  carZ: number;
  density: TrafficDensity;
  paused: boolean;
  timeOfDay: TimeOfDay;
  collidersRef: React.MutableRefObject<Array<TrafficCollider>>;
}

interface AICar {
  zOffset: number;
  laneOffset: number;
  speed: number;
  color: string;
}

const CAR_COLORS = ['#f8fafc', '#3b82f6', '#dc2626', '#d97706', '#0d9488', '#64748b', '#1e293b'];

export const Traffic: React.FC<TrafficProps> = ({
  carZ,
  density,
  paused,
  timeOfDay,
  collidersRef,
}) => {
  const count = density === 'off' ? 0 : density === 'light' ? 6 : 14;
  const groupRefs = useRef<(THREE.Group | null)[]>([]);

  const cars = useMemo<Array<AICar>>(() => {
    const list: Array<AICar> = [];
    for (let i = 0; i < count; i++) {
      const oncoming = i % 2 === 1;
      list.push({
        zOffset: -45 - i * (density === 'busy' ? 58 : 115),
        laneOffset: oncoming ? -2.75 : 2.75,
        speed: oncoming ? -16 - (i % 4) * 2 : 14 + (i % 5) * 2.2,
        color: CAR_COLORS[i % CAR_COLORS.length],
      });
    }
    return list;
  }, [count, density]);

  useFrame((_, rawDelta) => {
    if (count === 0) {
      collidersRef.current = [];
      return;
    }
    if (paused) return;

    const dt = Math.min(rawDelta, 0.05);
    const span = density === 'busy' ? 780 : 680;
    const nextColliders: Array<TrafficCollider> = [];

    cars.forEach((ai, idx) => {
      ai.zOffset -= ai.speed * dt;

      if (ai.zOffset - carZ > 110) {
        ai.zOffset = carZ - span + Math.random() * 60;
      } else if (ai.zOffset - carZ < -span) {
        ai.zOffset = carZ + 90;
      }

      const mesh = groupRefs.current[idx];
      if (!mesh) return;

      const center = getRoadPoint(ai.zOffset);
      const tangent = getRoadTangent(ai.zOffset);
      const right = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      const pos = center.clone().addScaledVector(right, ai.laneOffset);

      const nextPt = getRoadPoint(ai.zOffset - 2);
      const pitch = Math.atan2(nextPt.y - center.y, 2);
      const baseHeading = Math.atan2(-tangent.x, -tangent.z);
      const heading = ai.laneOffset < 0 ? baseHeading + Math.PI : baseHeading;

      mesh.position.set(pos.x, pos.y + 0.44, pos.z);
      mesh.rotation.set(ai.laneOffset < 0 ? -pitch : pitch, heading, 0);

      nextColliders.push({
        x: pos.x,
        y: pos.y + 0.44,
        z: pos.z,
        vx: -Math.sin(heading) * Math.abs(ai.speed),
        vz: -Math.cos(heading) * Math.abs(ai.speed),
        radius: 2.05,
      });
    });

    collidersRef.current = nextColliders;
  });

  if (count === 0) return null;
  const lightsOn = timeOfDay === 'night' || timeOfDay === 'sunset';

  const wheelPositions: Array<[number, number, number]> = [
    [-0.96, 0.14, -1.36],
    [0.96, 0.14, -1.36],
    [-0.96, 0.14, 1.36],
    [0.96, 0.14, 1.36],
  ];

  return (
    <group>
      {cars.map((ai, idx) => (
        <group
          key={`${density}-${idx}`}
          ref={(el) => {
            groupRefs.current[idx] = el;
          }}
        >
          <SmoothCoupeBody paintColor={ai.color} headlightsOn={lightsOn} braking={false} />

          {wheelPositions.map(([wx, wy, wz], wIdx) => (
            <group key={wIdx} position={[wx, wy, wz]}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.36, 0.36, 0.28, 18]} />
                <meshStandardMaterial color="#111827" roughness={0.85} />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.23, 0.23, 0.29, 14]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.18} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
};
