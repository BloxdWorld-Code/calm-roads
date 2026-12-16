import React from 'react';

interface SmoothCoupeProps {
  paintColor: string;
  accentColor?: string;
  finish?: 'gloss' | 'matte' | 'chrome';
  headlightsOn: boolean;
  headlightColor?: string;
  braking: boolean;
}

export const SmoothCoupeBody: React.FC<SmoothCoupeProps> = ({
  paintColor,
  accentColor = '#0f172a',
  finish = 'gloss',
  headlightsOn,
  headlightColor = '#fef08a',
  braking,
}) => {
  const metalness = finish === 'chrome' ? 0.96 : finish === 'matte' ? 0.15 : 0.75;
  const roughness = finish === 'chrome' ? 0.06 : finish === 'matte' ? 0.78 : 0.18;

  return (
    <group>
      {/* Lower Chassis */}
      <mesh position={[0, 0.34, 0]} castShadow>
        <boxGeometry args={[1.94, 0.44, 4.4]} />
        <meshStandardMaterial color={paintColor} metalness={metalness} roughness={roughness} />
      </mesh>

      {/* Tapered Front Hood */}
      <mesh position={[0, 0.48, -1.35]} rotation={[0.08, 0, 0]} castShadow>
        <boxGeometry args={[1.82, 0.22, 1.65]} />
        <meshStandardMaterial color={paintColor} metalness={metalness} roughness={roughness} />
      </mesh>

      {/* Two-Tone Accent Roofline */}
      <mesh position={[0, 0.92, 0.25]} castShadow>
        <boxGeometry args={[1.52, 0.12, 1.35]} />
        <meshStandardMaterial color={accentColor} metalness={metalness} roughness={roughness} />
      </mesh>

      {/* Sloped Front Windshield */}
      <mesh position={[0, 0.74, -0.68]} rotation={[-0.68, 0, 0]}>
        <boxGeometry args={[1.56, 0.08, 0.92]} />
        <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} />
      </mesh>

      {/* Fastback Sloped Rear Glass */}
      <mesh position={[0, 0.73, 1.28]} rotation={[0.58, 0, 0]}>
        <boxGeometry args={[1.54, 0.08, 1.15]} />
        <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} />
      </mesh>

      {/* Side Cabin Core */}
      <mesh position={[0, 0.71, 0.28]}>
        <boxGeometry args={[1.58, 0.36, 1.75]} />
        <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} />
      </mesh>

      {/* Two-Tone Rear Trunk Lip Spoiler */}
      <mesh position={[0, 0.61, 2.08]} castShadow>
        <boxGeometry args={[1.76, 0.07, 0.24]} />
        <meshStandardMaterial color={accentColor} metalness={0.65} roughness={0.28} />
      </mesh>

      {/* Side Mirrors */}
      {[-1.02, 1.02].map((x, i) => (
        <mesh key={i} position={[x, 0.64, -0.45]}>
          <boxGeometry args={[0.2, 0.09, 0.14]} />
          <meshStandardMaterial color={accentColor} metalness={metalness} roughness={roughness} />
        </mesh>
      ))}

      {/* Front LED Headlights */}
      {[-0.68, 0.68].map((x, i) => (
        <mesh key={i} position={[x, 0.4, -2.21]}>
          <boxGeometry args={[0.38, 0.1, 0.04]} />
          <meshBasicMaterial color={headlightsOn ? headlightColor : '#e2e8f0'} />
        </mesh>
      ))}

      {/* Rear LED Taillights */}
      {[-0.68, 0.68].map((x, i) => (
        <mesh key={i} position={[x, 0.44, 2.21]}>
          <boxGeometry args={[0.46, 0.1, 0.04]} />
          <meshBasicMaterial color={braking ? '#ff2a2a' : '#dc2626'} />
        </mesh>
      ))}
    </group>
  );
};
