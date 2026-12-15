import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getRoadPoint, getRoadTangent, TimeOfDay } from '../utils/procedural';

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
  bodyStyle: 'sedan' | 'suv' | 'coupe';
}

const CAR_COLORS = ['#e2e8f0', '#3b82f6', '#dc2626', '#d97706', '#0d9488', '#475569', '#1e293b'];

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
    const styles: Array<'sedan' | 'suv' | 'coupe'> = ['sedan', 'suv', 'coupe'];
    for (let i = 0; i < count; i++) {
      const oncoming = i % 2 === 1;
      list.push({
        zOffset: -45 - i * (density === 'busy' ? 58 : 115),
        laneOffset: oncoming ? -2.75 : 2.75,
        speed: oncoming ? -16 - (i % 4) * 2 : 14 + (i % 5) * 2.2,
        color: CAR_COLORS[i % CAR_COLORS.length],
        bodyStyle: styles[i % styles.length],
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
          {/* Main Lower Body */}
          <mesh position={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[1.94, 0.46, 4.38]} />
            <meshStandardMaterial color={ai.color} metalness={0.72} roughness={0.2} />
          </mesh>

          {/* Sculpted Hood */}
          <mesh position={[0, 0.5, -1.35]} rotation={[0.06, 0, 0]} castShadow>
            <boxGeometry args={[1.82, 0.2, 1.6]} />
            <meshStandardMaterial color={ai.color} metalness={0.72} roughness={0.2} />
          </mesh>

          {/* Roofline (Taller & Longer for SUV) */}
          <mesh position={[0, ai.bodyStyle === 'suv' ? 0.98 : 0.9, ai.bodyStyle === 'suv' ? 0.45 : 0.2]} castShadow>
            <boxGeometry args={[1.56, 0.12, ai.bodyStyle === 'suv' ? 2.45 : 1.45]} />
            <meshStandardMaterial color={ai.color} metalness={0.72} roughness={0.2} />
          </mesh>

          {/* Sloped Front Windshield */}
          <mesh position={[0, 0.74, -0.68]} rotation={[-0.64, 0, 0]}>
            <boxGeometry args={[1.58, 0.08, 0.92]} />
            <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} />
          </mesh>

          {/* Sloped Rear Window */}
          <mesh
            position={[0, 0.74, ai.bodyStyle === 'suv' ? 1.82 : 1.3]}
            rotation={[ai.bodyStyle === 'suv' ? 0.35 : 0.58, 0, 0]}
          >
            <boxGeometry args={[1.56, 0.08, 1.05]} />
            <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} />
          </mesh>

          {/* Tinted Side Cabin Glass */}
          <mesh position={[0, ai.bodyStyle === 'suv' ? 0.75 : 0.71, ai.bodyStyle === 'suv' ? 0.55 : 0.28]}>
            <boxGeometry args={[1.62, 0.38, ai.bodyStyle === 'suv' ? 2.65 : 1.8]} />
            <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} />
          </mesh>

          {/* Side Mirrors */}
          {[-1.02, 1.02].map((x, i) => (
            <mesh key={i} position={[x, 0.64, -0.45]}>
              <boxGeometry args={[0.18, 0.09, 0.14]} />
              <meshStandardMaterial color={ai.color} metalness={0.7} roughness={0.2} />
            </mesh>
          ))}

          {/* Front Grille & Bumpers */}
          <mesh position={[0, 0.28, -2.2]}>
            <boxGeometry args={[1.15, 0.22, 0.04]} />
            <meshStandardMaterial color="#090d16" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.16, -2.21]}>
            <boxGeometry args={[1.96, 0.12, 0.1]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.16, 2.21]}>
            <boxGeometry args={[1.96, 0.12, 0.1]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>

          {/* LED Headlights */}
          {[-0.68, 0.68].map((x, i) => (
            <mesh key={i} position={[x, 0.42, -2.2]}>
              <boxGeometry args={[0.36, 0.11, 0.04]} />
              <meshBasicMaterial color={lightsOn ? '#fef08a' : '#e2e8f0'} />
            </mesh>
          ))}

          {/* LED Taillights */}
          {[-0.68, 0.68].map((x, i) => (
            <mesh key={i} position={[x, 0.44, 2.2]}>
              <boxGeometry args={[0.42, 0.11, 0.04]} />
              <meshBasicMaterial color="#ef4444" />
            </mesh>
          ))}

          {/* 4 Realistic Wheels + Alloy Rims */}
          {wheelPositions.map(([wx, wy, wz], wIdx) => (
            <group key={wIdx} position={[wx, wy, wz]}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.36, 0.36, 0.28, 18]} />
                <meshStandardMaterial color="#111827" roughness={0.85} />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.22, 0.22, 0.29, 12]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
};
