import React from 'react';
import * as THREE from 'three';

interface WheelProps {
  wheelRef: (el: THREE.Group | null) => void;
  steerRef?: (el: THREE.Group | null) => void;
  position: [number, number, number];
  isLeft: boolean;
}

export const Wheel: React.FC<WheelProps> = ({ wheelRef, steerRef, position, isLeft }) => {
  const spokeAngles = [0, (Math.PI * 2) / 5, (Math.PI * 4) / 5, (Math.PI * 6) / 5, (Math.PI * 8) / 5];
  const treadAngles = Array.from({ length: 12 }, (_, i) => (i * Math.PI * 2) / 12);
  const sideSign = isLeft ? -1 : 1;

  return (
    <group position={position} ref={steerRef}>
      {/* Non-spinning inner brake caliper */}
      <mesh position={[sideSign * -0.04, 0.1, -0.1]}>
        <boxGeometry args={[0.1, 0.14, 0.12]} />
        <meshStandardMaterial color="#dc2626" metalness={0.5} roughness={0.4} />
      </mesh>

      {/* Spinning Tire + 5-Spoke Alloy Rim Assembly */}
      <group ref={wheelRef}>
        {/* Rubber Tire Carcass (Radius 0.36, Width 0.28) */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.36, 0.36, 0.28, 24]} />
          <meshStandardMaterial color="#111827" roughness={0.88} />
        </mesh>

        {/* High-Contrast Tire Tread Blocks so spin is visible from above */}
        {treadAngles.map((angle, i) => (
          <mesh
            key={i}
            position={[0, Math.cos(angle) * 0.358, Math.sin(angle) * 0.358]}
            rotation={[angle, 0, 0]}
          >
            <boxGeometry args={[0.26, 0.018, 0.045]} />
            <meshStandardMaterial color="#1f2937" roughness={0.95} />
          </mesh>
        ))}

        {/* Dark Recessed Rim Barrel */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.245, 0.245, 0.285, 20]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
        </mesh>

        {/* Outer Silver Rim Lip (Rotated on Y so it sits flush with the tire face) */}
        <mesh position={[sideSign * 0.142, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.235, 0.018, 8, 24]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.15} />
        </mesh>

        {/* 5 High-Contrast Alloy Spokes */}
        {spokeAngles.map((angle, i) => (
          <mesh
            key={i}
            position={[sideSign * 0.138, Math.cos(angle) * 0.115, Math.sin(angle) * 0.115]}
            rotation={[angle, 0, 0]}
          >
            <boxGeometry args={[0.025, 0.21, 0.042]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.18} />
          </mesh>
        ))}

        {/* Center Hub Cap */}
        <mesh position={[sideSign * 0.145, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.055, 0.055, 0.03, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
};
