import React, { useMemo } from 'react';
import * as THREE from 'three';

// Shared smooth fastback silhouette extruded with beveled fenders
let cachedCoupeGeo: THREE.ExtrudeGeometry | null = null;
function getCoupeBodyGeometry(): THREE.ExtrudeGeometry {
  if (cachedCoupeGeo) return cachedCoupeGeo;

  const shape = new THREE.Shape();
  // Side profile in (Z, Y) plane, later rotated to align with -Z forward
  shape.moveTo(-2.15, 0.16); // Front lower lip
  shape.lineTo(-2.18, 0.36); // Front bumper nose
  shape.quadraticCurveTo(-2.05, 0.54, -1.55, 0.58); // Rounded hood curve
  shape.lineTo(-0.92, 0.63); // Base of windshield
  shape.quadraticCurveTo(-0.45, 0.96, 0.05, 0.98); // Smooth windshield to roof apex
  shape.quadraticCurveTo(0.68, 0.98, 1.38, 0.72); // Flowing fastback roofline
  shape.quadraticCurveTo(1.88, 0.66, 2.15, 0.58); // Rear decklid
  shape.lineTo(2.18, 0.24); // Rear fascia
  shape.lineTo(1.85, 0.15); // Rear diffuser
  shape.lineTo(-1.85, 0.15); // Flat underbody
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.62,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: 0.16,
    bevelThickness: 0.14,
  });

  // Center along X and align Z-forward (-Z)
  geo.center();
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  cachedCoupeGeo = geo;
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
  const bodyGeo = useMemo(() => getCoupeBodyGeometry(), []);

  return (
    <group>
      {/* Sculpted Beveled Car Shell */}
      <mesh geometry={bodyGeo} position={[0, 0.54, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={paintColor} metalness={0.72} roughness={0.18} />
      </mesh>

      {/* Flush Tinted Front Windshield */}
      <mesh position={[0, 0.78, -0.58]} rotation={[-0.58, 0, 0]}>
        <planeGeometry args={[1.46, 0.88]} />
        <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} side={THREE.DoubleSide} />
      </mesh>

      {/* Flush Tinted Fastback Rear Glass */}
      <mesh position={[0, 0.79, 0.88]} rotation={[0.46, 0, 0]}>
        <planeGeometry args={[1.44, 1.05]} />
        <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} side={THREE.DoubleSide} />
      </mesh>

      {/* Tinted Side Windows */}
      {[-0.84, 0.84].map((x, idx) => (
        <mesh key={idx} position={[x, 0.76, 0.15]} rotation={[0, idx === 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
          <planeGeometry args={[1.55, 0.28]} />
          <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} />
        </mesh>
      ))}

      {/* Sculpted Side Mirrors */}
      {[-0.98, 0.98].map((x, i) => (
        <mesh key={i} position={[x, 0.66, -0.45]} castShadow>
          <boxGeometry args={[0.18, 0.08, 0.14]} />
          <meshStandardMaterial color={paintColor} metalness={0.72} roughness={0.2} />
        </mesh>
      ))}

      {/* Dark Rear Diffuser Valance */}
      <mesh position={[0, 0.23, 2.26]} rotation={[-0.12, 0, 0]}>
        <boxGeometry args={[1.56, 0.18, 0.08]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} />
      </mesh>

      {/* Front Grille & Lower Splitter */}
      <mesh position={[0, 0.3, -2.28]}>
        <boxGeometry args={[1.28, 0.18, 0.06]} />
        <meshStandardMaterial color="#090d16" roughness={0.5} />
      </mesh>

      {/* Sleek Front LED Headlights */}
      {[-0.64, 0.64].map((x, i) => (
        <mesh key={i} position={[x, 0.44, -2.27]} rotation={[0, x < 0 ? 0.12 : -0.12, 0]}>
          <boxGeometry args={[0.42, 0.08, 0.05]} />
          <meshBasicMaterial color={headlightsOn ? '#fef08a' : '#f1f5f9'} />
        </mesh>
      ))}

      {/* Wraparound Rear Taillight Wings */}
      {[-0.62, 0.62].map((x, i) => (
        <mesh key={i} position={[x, 0.52, 2.26]} rotation={[0, x < 0 ? -0.1 : 0.1, 0]}>
          <boxGeometry args={[0.52, 0.09, 0.05]} />
          <meshBasicMaterial color={braking ? '#ff1e1e' : '#991b1b'} />
        </mesh>
      ))}

      {/* Signature Vertical Center LED Light Bar (Slow Roads style) */}
      <mesh position={[0, 0.38, 2.28]}>
        <boxGeometry args={[0.045, 0.28, 0.04]} />
        <meshBasicMaterial color={braking ? '#ffffff' : '#e2e8f0'} />
      </mesh>
    </group>
  );
};
