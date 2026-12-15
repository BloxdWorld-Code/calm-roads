import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getRoadPoint, getRoadTangent, TimeOfDay } from '../utils/procedural';

export type TrafficDensity = 'off' | 'light' | 'busy';

interface TrafficProps {
  carZ: number;
  density: TrafficDensity;
  paused: boolean;
  timeOfDay: TimeOfDay;
}

interface AICar {
  zOffset: number;
  laneOffset: number; // +2.6 right lane (same direction), -2.6 left lane (oncoming)
  speed: number;
  color: string;
  isVan: boolean;
}

const CAR_COLORS = ['#94a3b8', '#3b82f6', '#ef4444', '#eab308', '#10b981', '#e2e8f0', '#64748b'];

export const Traffic: React.FC<TrafficProps> = ({ carZ, density, paused, timeOfDay }) => {
  const count = density === 'off' ? 0 : density === 'light' ? 6 : 14;
  const groupRefs = useRef<(THREE.Group | null)[]>([]);

  const cars = useMemo<Array<AICar>>(() => {
    const list: Array<AICar> = [];
    for (let i = 0; i < count; i++) {
      const oncoming = i % 2 === 1;
      list.push({
        zOffset: -45 - i * (density === 'busy' ? 55 : 110),
        laneOffset: oncoming ? -2.7 : 2.7,
        speed: oncoming ? -16 - (i % 4) * 2 : 14 + (i % 5) * 2.2,
        color: CAR_COLORS[i % CAR_COLORS.length],
        isVan: i % 3 === 0,
      });
    }
    return list;
  }, [count, density]);

  useFrame((_, rawDelta) => {
    if (paused || count === 0) return;
    const dt = Math.min(rawDelta, 0.05);
    const span = density === 'busy' ? 780 : 680;

    cars.forEach((ai, idx) => {
      ai.zOffset -= ai.speed * dt;

      // Recycle cars smoothly ahead or behind the player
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

      mesh.position.set(pos.x, pos.y + 0.45, pos.z);
      mesh.rotation.set(ai.laneOffset < 0 ? -pitch : pitch, heading, 0);
    });
  });

  if (count === 0) return null;
  const lightsOn = timeOfDay === 'night' || timeOfDay === 'sunset';

  return (
    <group>
      {cars.map((ai, idx) => (
        <group
          key={`${density}-${idx}`}
          ref={(el) => {
            groupRefs.current[idx] = el;
          }}
        >
          {/* Lower Body */}
          <mesh position={[0, ai.isVan ? 0.52 : 0.34, 0]} castShadow>
            <boxGeometry args={[1.95, ai.isVan ? 0.78 : 0.45, 4.3]} />
            <meshStandardMaterial color={ai.color} metalness={0.6} roughness={0.25} />
          </mesh>
          {/* Upper Cabin */}
          <mesh position={[0, ai.isVan ? 1.1 : 0.78, ai.isVan ? 0.1 : 0.2]} castShadow>
            <boxGeometry args={[1.7, ai.isVan ? 0.45 : 0.42, ai.isVan ? 3.7 : 2.0]} />
            <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.1} />
          </mesh>
          {/* Headlights */}
          {[-0.65, 0.65].map((x, i) => (
            <mesh key={i} position={[x, 0.4, -2.17]}>
              <boxGeometry args={[0.32, 0.12, 0.04]} />
              <meshBasicMaterial color={lightsOn ? '#fef08a' : '#e2e8f0'} />
            </mesh>
          ))}
          {/* Taillights */}
          {[-0.65, 0.65].map((x, i) => (
            <mesh key={i} position={[x, 0.42, 2.17]}>
              <boxGeometry args={[0.36, 0.12, 0.04]} />
              <meshBasicMaterial color="#ef4444" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};
