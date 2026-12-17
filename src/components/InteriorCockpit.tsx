import React from 'react';
import { VehicleType } from '../utils/procedural';

interface InteriorCockpitProps {
  vehicleType: VehicleType;
  paintColor: string;
  accentColor: string;
  steerAngle: number;
  speedKmh: number;
  headlightsOn: boolean;
}

export const InteriorCockpit: React.FC<InteriorCockpitProps> = ({
  vehicleType,
  paintColor,
  accentColor,
  steerAngle,
  speedKmh,
  headlightsOn,
}) => {
  const dashY = vehicleType === 'van' ? 1.02 : 0.78;
  const dashZ = vehicleType === 'van' ? -0.95 : -0.78;
  const wheelY = dashY + 0.14;
  const wheelZ = dashZ + 0.24;

  return (
    <group>
      {/* Lower Dashboard Pad */}
      <mesh position={[0, dashY, dashZ]}>
        <boxGeometry args={[1.56, 0.24, 0.44]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} metalness={0.15} />
      </mesh>

      {/* Interior Accent Trim Strip */}
      <mesh position={[0, dashY + 0.04, dashZ + 0.225]}>
        <boxGeometry args={[1.52, 0.035, 0.02]} />
        <meshStandardMaterial color={accentColor} roughness={0.4} metalness={0.6} />
      </mesh>

      {/* Instrument Cluster Hood & Glowing Speed Bar */}
      <mesh position={[-0.36, dashY + 0.14, dashZ + 0.06]}>
        <boxGeometry args={[0.38, 0.12, 0.22]} />
        <meshStandardMaterial color="#020617" roughness={0.6} />
      </mesh>
      <mesh position={[-0.36, dashY + 0.13, dashZ + 0.175]} rotation={[-0.25, 0, 0]}>
        <planeGeometry args={[0.3, 0.06]} />
        <meshBasicMaterial color={headlightsOn ? '#38bdf8' : '#fbbf24'} />
      </mesh>
      {/* Dynamic Speed Needle Bar */}
      <mesh
        position={[-0.48 + Math.min(speedKmh / 140, 1) * 0.24, dashY + 0.13, dashZ + 0.178]}
        rotation={[-0.25, 0, 0]}
      >
        <planeGeometry args={[0.025, 0.045]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {/* Rotating 3D Steering Wheel */}
      <group position={[-0.36, wheelY, wheelZ]} rotation={[-0.38, 0, 0]}>
        <group rotation={[0, 0, steerAngle * 2.4]}>
          {/* Outer Rim */}
          <mesh>
            <torusGeometry args={[0.17, 0.022, 10, 28]} />
            <meshStandardMaterial color="#1e293b" roughness={0.75} metalness={0.2} />
          </mesh>
          {/* Top Center Marker */}
          <mesh position={[0, 0.17, 0]}>
            <boxGeometry args={[0.02, 0.048, 0.048]} />
            <meshBasicMaterial color="#f59e0b" />
          </mesh>
          {/* 3 Spokes */}
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.31, 0.032, 0.02]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.08, 0]}>
            <boxGeometry args={[0.036, 0.15, 0.02]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* Center Airbag Hub */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.058, 0.058, 0.04, 16]} />
            <meshStandardMaterial color="#0f172a" roughness={0.6} />
          </mesh>
        </group>
      </group>

      {/* Left & Right A-Pillars */}
      {[-0.76, 0.76].map((x, idx) => (
        <mesh
          key={idx}
          position={[x, dashY + 0.34, dashZ + 0.05]}
          rotation={[-0.55, 0, idx === 0 ? -0.14 : 0.14]}
        >
          <boxGeometry args={[0.06, 0.65, 0.07]} />
          <meshStandardMaterial color={paintColor} roughness={0.4} metalness={0.5} />
        </mesh>
      ))}

      {/* Top Roof Header & Rear-View Mirror */}
      <mesh position={[0, dashY + 0.62, dashZ + 0.24]}>
        <boxGeometry args={[1.46, 0.06, 0.16]} />
        <meshStandardMaterial color="#0f172a" roughness={0.9} />
      </mesh>
      <mesh position={[0, dashY + 0.52, dashZ + 0.22]}>
        <boxGeometry args={[0.24, 0.065, 0.04]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.2} />
      </mesh>
    </group>
  );
};
