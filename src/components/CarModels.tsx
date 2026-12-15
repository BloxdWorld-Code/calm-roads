import React, { useMemo } from 'react';
import * as THREE from 'three';

let cachedBodyGeo: THREE.BufferGeometry | null = null;
let cachedGlassGeo: THREE.BufferGeometry | null = null;

function buildCarGeometries() {
  if (cachedBodyGeo && cachedGlassGeo) {
    return { bodyGeo: cachedBodyGeo, glassGeo: cachedGlassGeo };
  }

  // Smooth aerodynamic fastback stations along Z (-Z is front, +Z is rear)
  // [z, botY, beltY, roofY, lowW, beltW, roofW]
  const stations: Array<[number, number, number, number, number, number, number]> = [
    [-2.20, 0.22, 0.40, 0.40, 0.72, 0.66, 0.0],   // 0: Front nose tip
    [-1.95, 0.16, 0.52, 0.52, 0.94, 0.88, 0.0],   // 1: Front bumper & headlights
    [-1.12, 0.16, 0.62, 0.62, 0.98, 0.92, 0.0],   // 2: Base of windshield (cowl)
    [-0.42, 0.16, 0.65, 0.96, 0.97, 0.91, 0.66],  // 3: Front roof header
    [0.45,  0.16, 0.66, 0.95, 0.98, 0.92, 0.64],  // 4: Rear roof header
    [1.42,  0.16, 0.67, 0.71, 1.00, 0.93, 0.72],  // 5: Base of rear fastback glass
    [2.05,  0.20, 0.64, 0.64, 0.92, 0.86, 0.0],   // 6: Rear trunk lip
    [2.22,  0.26, 0.56, 0.56, 0.82, 0.76, 0.0],   // 7: Rear fascia
  ];

  const getRing = (s: [number, number, number, number, number, number, number]): Array<THREE.Vector3> => {
    const [z, botY, beltY, roofY, lowW, beltW, roofW] = s;
    const topW = roofW > 0 ? roofW : beltW * 0.88;
    const topY = roofW > 0 ? roofY : beltY + 0.015;
    return [
      new THREE.Vector3(-lowW * 0.84, botY, z),          // 0: bottom-left
      new THREE.Vector3(lowW * 0.84, botY, z),           // 1: bottom-right
      new THREE.Vector3(lowW, (botY + beltY) * 0.5, z),  // 2: mid-right fender
      new THREE.Vector3(beltW, beltY, z),                // 3: beltline-right
      new THREE.Vector3(topW, topY, z),                  // 4: roof-right
      new THREE.Vector3(-topW, topY, z),                 // 5: roof-left
      new THREE.Vector3(-beltW, beltY, z),               // 6: beltline-left
      new THREE.Vector3(-lowW, (botY + beltY) * 0.5, z), // 7: mid-left fender
    ];
  };

  const rings = stations.map(getRing);
  const bodyPos: Array<number> = [];
  const glassPos: Array<number> = [];

  const pushQuad = (
    target: Array<number>,
    p0: THREE.Vector3,
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    p3: THREE.Vector3
  ) => {
    // Outward-facing counter-clockwise triangles
    target.push(p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p1.x, p1.y, p1.z);
    target.push(p0.x, p0.y, p0.z, p3.x, p3.y, p3.z, p2.x, p2.y, p2.z);
  };

  // Build hull & route exact glass quads to glassGeo
  for (let r = 0; r < rings.length - 1; r++) {
    const r1 = rings[r];
    const r2 = rings[r + 1];

    for (let i = 0; i < 8; i++) {
      const next = (i + 1) % 8;
      // Glass panels:
      // r === 2 & i === 4 -> Front windshield
      // r === 4 & i === 4 -> Rear fastback glass
      // (r === 3 || r === 4) & (i === 3 || i === 5) -> Side cabin windows
      const isWindshield = r === 2 && i === 4;
      const isRearGlass = r === 4 && i === 4;
      const isSideGlass = (r === 3 || r === 4) && (i === 3 || i === 5);

      if (isWindshield || isRearGlass || isSideGlass) {
        // Offset glass slightly outward by 0.004 so it sits 100% flush with zero z-fighting
        const offset = new THREE.Vector3(
          i === 3 ? 0.004 : i === 5 ? -0.004 : 0,
          0.004,
          isWindshield ? -0.004 : isRearGlass ? 0.004 : 0
        );
        pushQuad(
          glassPos,
          r1[i].clone().add(offset),
          r1[next].clone().add(offset),
          r2[next].clone().add(offset),
          r2[i].clone().add(offset)
        );
      } else {
        pushQuad(bodyPos, r1[i], r1[next], r2[next], r2[i]);
      }
    }
  }

  // Cap front (-Z) and rear (+Z)
  const f = rings[0];
  const b = rings[rings.length - 1];
  for (let i = 1; i < 7; i++) {
    bodyPos.push(f[0].x, f[0].y, f[0].z, f[i].x, f[i].y, f[i].z, f[i + 1].x, f[i + 1].y, f[i + 1].z);
    bodyPos.push(b[0].x, b[0].y, b[0].z, b[i + 1].x, b[i + 1].y, b[i + 1].z, b[i].x, b[i].y, b[i].z);
  }

  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute('position', new THREE.Float32BufferAttribute(bodyPos, 3));
  bGeo.computeVertexNormals();

  const gGeo = new THREE.BufferGeometry();
  gGeo.setAttribute('position', new THREE.Float32BufferAttribute(glassPos, 3));
  gGeo.computeVertexNormals();

  cachedBodyGeo = bGeo;
  cachedGlassGeo = gGeo;
  return { bodyGeo: bGeo, glassGeo: gGeo };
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
  const { bodyGeo, glassGeo } = useMemo(() => buildCarGeometries(), []);

  return (
    <group>
      {/* Solid Metallic Painted Body */}
      <mesh geometry={bodyGeo} castShadow receiveShadow>
        <meshStandardMaterial color={paintColor} metalness={0.72} roughness={0.18} />
      </mesh>

      {/* Flush Tinted Automotive Glass (Windshield, Side Windows, Fastback Rear) */}
      <mesh geometry={glassGeo}>
        <meshStandardMaterial color="#111827" metalness={0.95} roughness={0.06} />
      </mesh>

      {/* Sculpted Side Mirrors */}
      {[-0.96, 0.96].map((x, i) => (
        <mesh key={i} position={[x, 0.66, -0.58]} castShadow>
          <boxGeometry args={[0.18, 0.08, 0.14]} />
          <meshStandardMaterial color={paintColor} metalness={0.72} roughness={0.2} />
        </mesh>
      ))}

      {/* Front Grille & Lower Splitter */}
      <mesh position={[0, 0.3, -2.12]}>
        <boxGeometry args={[1.22, 0.15, 0.16]} />
        <meshStandardMaterial color="#090d16" roughness={0.5} />
      </mesh>

      {/* Rear Diffuser Valance */}
      <mesh position={[0, 0.28, 2.15]}>
        <boxGeometry args={[1.46, 0.16, 0.14]} />
        <meshStandardMaterial color="#0f172a" roughness={0.55} />
      </mesh>

      {/* Dual Chrome Exhaust Tips */}
      {[-0.48, 0.48].map((x, i) => (
        <mesh key={i} position={[x, 0.24, 2.21]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.065, 0.065, 0.1, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.15} />
        </mesh>
      ))}

      {/* Sleek Front LED Headlights */}
      {[-0.58, 0.58].map((x, i) => (
        <mesh key={i} position={[x, 0.43, -2.11]} rotation={[0, x < 0 ? 0.22 : -0.22, 0]}>
          <boxGeometry args={[0.38, 0.075, 0.12]} />
          <meshBasicMaterial color={headlightsOn ? '#fef08a' : '#f1f5f9'} />
        </mesh>
      ))}

      {/* Wraparound Rear LED Taillights */}
      {[-0.56, 0.56].map((x, i) => (
        <mesh key={i} position={[x, 0.53, 2.15]} rotation={[0, x < 0 ? -0.18 : 0.18, 0]}>
          <boxGeometry args={[0.48, 0.085, 0.12]} />
          <meshBasicMaterial color={braking ? '#ff1e1e' : '#991b1b'} />
        </mesh>
      ))}

      {/* Signature Vertical Center LED Light Bar */}
      <mesh position={[0, 0.42, 2.22]}>
        <boxGeometry args={[0.04, 0.24, 0.04]} />
        <meshBasicMaterial color={braking ? '#ffffff' : '#e2e8f0'} />
      </mesh>
    </group>
  );
};
