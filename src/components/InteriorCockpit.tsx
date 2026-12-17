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
  const isVan = vehicleType === 'van';
  const dashY = isVan ? 0.96 : 0.72;
  const dashZ = isVan ? -0.92 : -0.78;
  const wheelY = dashY + 0.16;
  const wheelZ = dashZ + 0.28;

  return (
    <group>
      {/* Full-Height Firewall & Footwell Blocker (Prevents seeing road/wheels under the dash) */}
      <mesh position={[0, dashY - 0.34, dashZ - 0.12]}>
        <boxGeometry args={[1.82, 0.76, 0.25]} />
        <meshStandardMaterial color="#090d16" roughness={0.95} />
      </mesh>

      {/* Cabin Floor Pan */}
      <mesh position={[0, dashY - 0.68, 0.1]}>
        <boxGeometry args={[1.82, 0.08, 2.2]} />
        <meshStandardMaterial color="#090d16" roughness={0.95} />
      </mesh>

      {/* Visible Exterior Car Hood Through the Windshield */}
      {!isVan && (
        <mesh position={[0, dashY + 0.02, dashZ - 0.78]} rotation={[0.06, 0, 0]}>
          <boxGeometry args={[1.76, 0.08, 1.25]} />
          <meshStandardMaterial color={paintColor} metalness={0.7} roughness={0.22} />
        </mesh>
      )}

      {/* Main Sculpted Dashboard */}
      <mesh position={[0, dashY, dashZ]}>
        <boxGeometry args={[1.78, 0.32, 0.52]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} metalness={0.15} />
      </mesh>

      {/* Upper Glare Shield Brow */}
      <mesh position={[0, dashY + 0.17, dashZ - 0.04]}>
        <boxGeometry args={[1.76, 0.05, 0.44]} />
        <meshStandardMaterial color="#020617" roughness={0.9} />
      </mesh>

      {/* Interior Accent Trim Strip */}
      <mesh position={[0, dashY + 0.05, dashZ + 0.265]}>
        <boxGeometry args={[1.74, 0.032, 0.02]} />
        <meshStandardMaterial color={accentColor} roughness={0.35} metalness={0.65} />
      </mesh>

      {/* Center Console & Infotainment Screen */}
      <mesh position={[0.04, dashY - 0.18, dashZ + 0.38]} rotation={[-0.25, 0, 0]}>
        <boxGeometry args={[0.34, 0.58, 0.38]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </mesh>
      <mesh position={[0.04, dashY + 0.04, dashZ + 0.28]} rotation={[-0.22, 0, 0]}>
        <planeGeometry args={[0.24, 0.13]} />
        <meshBasicMaterial color="#1e293b" />
      </mesh>

      {/* Driver Instrument Cluster Hood & Glowing Speedometer */}
      <mesh position={[-0.42, dashY + 0.21, dashZ + 0.12]}>
        <boxGeometry args={[0.42, 0.13, 0.24]} />
        <meshStandardMaterial color="#020617" roughness={0.7} />
      </mesh>
      <mesh position={[-0.42, dashY + 0.20, dashZ + 0.245]} rotation={[-0.22, 0, 0]}>
        <planeGeometry args={[0.34, 0.08]} />
        <meshBasicMaterial color="#090d16" />
      </mesh>
      {/* Speedometer Progress Bar */}
      <mesh
        position={[
          -0.57 + Math.min(speedKmh / 140, 1) * 0.15,
          dashY + 0.20,
          dashZ + 0.248,
        ]}
        rotation={[-0.22, 0, 0]}
      >
        <planeGeometry args={[Math.max(0.02, Math.min(speedKmh / 140, 1) * 0.3), 0.035]} />
        <meshBasicMaterial color={headlightsOn ? '#38bdf8' : '#fbbf24'} />
      </mesh>

      {/* Steering Column Stalk */}
      <mesh position={[-0.42, wheelY - 0.04, wheelZ - 0.12]} rotation={[0.38, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.055, 0.26, 12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.8} />
      </mesh>

      {/* Rotating 3D Sport Steering Wheel */}
      <group position={[-0.42, wheelY, wheelZ]} rotation={[-0.36, 0, 0]}>
        <group rotation={[0, 0, steerAngle * 2.4]}>
          <mesh>
            <torusGeometry args={[0.165, 0.021, 10, 28]} />
            <meshStandardMaterial color="#1e293b" roughness={0.75} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.165, 0]}>
            <boxGeometry args={[0.02, 0.046, 0.046]} />
            <meshBasicMaterial color="#f59e0b" />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.3, 0.03, 0.02]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.075, 0]}>
            <boxGeometry args={[0.035, 0.14, 0.02]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.04, 16]} />
            <meshStandardMaterial color="#0f172a" roughness={0.6} />
          </mesh>
        </group>
      </group>

      {/* Left & Right Door Panels + Side Mirrors */}
      {[-0.88, 0.88].map((x, idx) => (
        <group key={idx}>
          {/* Door Sill */}
          <mesh position={[x, dashY - 0.22, 0.1]}>
            <boxGeometry args={[0.1, 0.56, 2.1]} />
            <meshStandardMaterial color="#0f172a" roughness={0.85} />
          </mesh>
          {/* Exterior Side Mirror */}
          <mesh position={[x + (idx === 0 ? -0.12 : 0.12), dashY + 0.14, dashZ + 0.16]}>
            <boxGeometry args={[0.18, 0.09, 0.12]} />
            <meshStandardMaterial color={accentColor} metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Left & Right A-Pillars */}
      {[-0.84, 0.84].map((x, idx) => (
        <mesh
          key={idx}
          position={[x, dashY + 0.38, dashZ + 0.14]}
          rotation={[-0.52, 0, idx === 0 ? -0.12 : 0.12]}
        >
          <boxGeometry args={[0.065, 0.68, 0.07]} />
          <meshStandardMaterial color={paintColor} roughness={0.4} metalness={0.5} />
        </mesh>
      ))}

      {/* Roof Headliner & Rear-View Mirror */}
      <mesh position={[0, dashY + 0.66, dashZ + 0.45]}>
        <boxGeometry args={[1.64, 0.06, 0.55]} />
        <meshStandardMaterial color="#0f172a" roughness={0.9} />
      </mesh>
      <mesh position={[0, dashY + 0.56, dashZ + 0.34]}>
        <boxGeometry args={[0.24, 0.065, 0.04]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.2} />
      </mesh>
    </group>
  );
};
