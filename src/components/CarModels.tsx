import React, { useMemo } from 'react';
import * as THREE from 'three';

let cachedLoftedCoupe: THREE.BufferGeometry | null = null;

function getLoftedCoupeGeometry(): THREE.BufferGeometry {
  if (cachedLoftedCoupe) return cachedLoftedCoupe;

  // Cross-section stations along Z from front (-Z) to rear (+Z):
  // [z, bottomY, beltY, roofY, lowerHalfW, beltHalfW, roofHalfW]
  const stations: Array<[number, number, number, number, number, number, number]> = [
    [-2.22, 0.22, 0.42, 0.42, 0.72, 0.68, 0.0],  // Front nose tip
    [-1.95, 0.16, 0.54, 0.54, 0.94, 0.88, 0.0],  // Front bumper / fenders
    [-1.15, 0.16, 0.62, 0.62, 0.98, 0.92, 0.0],  // Hood cowl
    [-0.45, 0.16, 0.65, 0.96, 0.97, 0.91, 0.68], // Windshield top / front roof
    [0.45, 0.16, 0.66, 0.95, 0.98, 0.92, 0.66],  // Cabin roof rear
    [1.35, 0.16, 0.68, 0.74, 1.0, 0.93, 0.72],   // Fastback slope
    [2.05, 0.2, 0.64, 0.64, 0.92, 0.86, 0.0],    // Rear trunk deck
    [2.22, 0.26, 0.56, 0.56, 0.82, 0.76, 0.0],   // Rear fascia
  ];

  const ringPoints = (s: [number, number, number, number, number, number, number]): Array<[number, number, number]> => {
    const [z, botY, beltY, roofY, lowW, beltW, roofW] = s;
    const topW = roofW > 0 ? roofW : beltW * 0.88;
    const topY = roofW > 0 ? roofY : beltY + 0.02;
    return [
      [-lowW * 0.85, botY, z],          // 0: bottom-left
      [lowW * 0.85, botY, z],           // 1: bottom-right
      [lowW, (botY + beltY) * 0.5, z],  // 2: mid-right fender
      [beltW, beltY, z],                // 3: beltline-right
      [topW, topY, z],                  // 4: roof-right
      [-topW, topY, z],                 // 5: roof-left
      [-beltW, beltY, z],               // 6: beltline-left
      [-lowW, (botY + beltY) * 0.5, z], // 7: mid-left fender
    ];
  };

  const positions: Array<number> = [];
  const indices: Array<number> = [];
  const rings = stations.map(ringPoints);
  const perRing = 8;

  rings.forEach((ring) => {
    ring.forEach(([x, y, z]) => positions.push(x, y, z));
  });

  // Outward-facing counter-clockwise winding around the perimeter
  for (let r = 0; r < rings.length - 1; r++) {
    const base1 = r * perRing;
    const base2 = (r + 1) * perRing;
    for (let i = 0; i < perRing; i++) {
      const next = (i + 1) % perRing;
      indices.push(base1 + i, base2 + next, base2 + i);
      indices.push(base1 + i, base1 + next, base2 + next);
    }
  }

  // Outward-facing front (-Z) and rear (+Z) end caps
  const last = (rings.length - 1) * perRing;
  for (let i = 1; i < perRing - 1; i++) {
    indices.push(0, i, i + 1);
    indices.push(last, last + i + 1, last + i);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  cachedLoftedCoupe = geo;
  return geo;
}

interface SmoothCoupeProps {
  paintColor: string;
  headlightsOn: boolean;
  braking: boolean;
}

export const SmoothCoupeBody: React.FC<SmoothCoupeProps> = ({
  paintColor,
  headlightsOn,
  braking,
}) => {
  const bodyGeo = useMemo(() => getLoftedCoupeGeometry(), []);

  return (
    <group>
      {/* Solid Outward-Lit 3D Fastback Body */}
      <mesh geometry={bodyGeo} castShadow receiveShadow>
        <meshStandardMaterial color={paintColor} metalness={0.68} roughness={0.2} side={THREE.DoubleSide} />
      </mesh>

      {/* Sloped Front Windshield */}
      <mesh position={[0, 0.81, -0.78]} rotation={[-1.12, 0, 0]}>
        <planeGeometry args={[1.38, 0.84]} />
        <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} side={THREE.DoubleSide} />
      </mesh>

      {/* Sloped Fastback Rear Glass */}
      <mesh position={[0, 0.86, 0.92]} rotation={[1.34, 0, 0]}>
        <planeGeometry args={[1.34, 0.96]} />
        <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} side={THREE.DoubleSide} />
      </mesh>

      {/* Left & Right Side Cabin Windows */}
      <mesh position={[-0.82, 0.8, 0.02]} rotation={[0, -Math.PI / 2, -0.45]}>
        <planeGeometry args={[1.35, 0.32]} />
        <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.82, 0.8, 0.02]} rotation={[0, Math.PI / 2, 0.45]}>
        <planeGeometry args={[1.35, 0.32]} />
        <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} side={THREE.DoubleSide} />
      </mesh>

      {/* Side Mirrors */}
      {[-0.96, 0.96].map((x, i) => (
        <mesh key={i} position={[x, 0.67, -0.58]} castShadow>
          <boxGeometry args={[0.18, 0.08, 0.14]} />
          <meshStandardMaterial color={paintColor} metalness={0.68} roughness={0.2} />
        </mesh>
      ))}

      {/* Front Grille & Splitter */}
      <mesh position={[0, 0.31, -2.14]}>
        <boxGeometry args={[1.22, 0.15, 0.16]} />
        <meshStandardMaterial color="#090d16" roughness={0.5} />
      </mesh>

      {/* Rear Diffuser Valance */}
      <mesh position={[0, 0.28, 2.16]}>
        <boxGeometry args={[1.46, 0.16, 0.14]} />
        <meshStandardMaterial color="#0f172a" roughness={0.55} />
      </mesh>

      {/* Dual Chrome Exhaust Tips */}
      {[-0.48, 0.48].map((x, i) => (
        <mesh key={i} position={[x, 0.24, 2.22]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.065, 0.065, 0.1, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.15} />
        </mesh>
      ))}

      {/* Sleek Front LED Headlights */}
      {[-0.58, 0.58].map((x, i) => (
        <mesh key={i} position={[x, 0.43, -2.12]} rotation={[0, x < 0 ? 0.22 : -0.22, 0]}>
          <boxGeometry args={[0.38, 0.075, 0.12]} />
          <meshBasicMaterial color={headlightsOn ? '#fef08a' : '#f1f5f9'} />
        </mesh>
      ))}

      {/* Wraparound Rear LED Taillights */}
      {[-0.56, 0.56].map((x, i) => (
        <mesh key={i} position={[x, 0.53, 2.16]} rotation={[0, x < 0 ? -0.18 : 0.18, 0]}>
          <boxGeometry args={[0.48, 0.085, 0.12]} />
          <meshBasicMaterial color={braking ? '#ff1e1e' : '#991b1b'} />
        </mesh>
      ))}

      {/* Signature Vertical Center LED Light Bar */}
      <mesh position={[0, 0.42, 2.23]}>
        <boxGeometry args={[0.04, 0.24, 0.04]} />
        <meshBasicMaterial color={braking ? '#ffffff' : '#e2e8f0'} />
      </mesh>
    </group>
  );
};
