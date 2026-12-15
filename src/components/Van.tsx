import React from 'react';

interface VehicleBodyProps {
  paintColor: string;
  headlightsOn: boolean;
  braking: boolean;
}

export const CamperVanBody: React.FC<VehicleBodyProps> = ({ paintColor, headlightsOn, braking }) => {
  return (
    <group>
      {/* Lower Van Body */}
      <mesh position={[0, 0.56, 0]} castShadow>
        <boxGeometry args={[2.06, 0.82, 4.55]} />
        <meshStandardMaterial color={paintColor} metalness={0.55} roughness={0.25} />
      </mesh>

      {/* Upper White Camper Cabin */}
      <mesh position={[0, 1.18, 0.12]} castShadow>
        <boxGeometry args={[1.96, 0.52, 4.1]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.4} roughness={0.3} />
      </mesh>

      {/* Pop-Top Roof Cap */}
      <mesh position={[0, 1.48, 0.25]} castShadow>
        <boxGeometry args={[1.72, 0.12, 3.3]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
      </mesh>

      {/* Roof Luggage Rack */}
      <mesh position={[0, 1.56, 0.3]}>
        <boxGeometry args={[1.45, 0.05, 2.4]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Panoramic Front Windshield */}
      <mesh position={[0, 1.14, -1.96]} rotation={[-0.22, 0, 0]}>
        <boxGeometry args={[1.82, 0.44, 0.08]} />
        <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} />
      </mesh>

      {/* Side Windows */}
      <mesh position={[0, 1.16, 0.15]}>
        <boxGeometry args={[2.0, 0.36, 3.5]} />
        <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} />
      </mesh>

      {/* Front Bumper & Grille */}
      <mesh position={[0, 0.28, -2.3]}>
        <boxGeometry args={[2.08, 0.24, 0.14]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>

      {/* Rear Bumper & Spare Tire */}
      <mesh position={[0, 0.28, 2.3]}>
        <boxGeometry args={[2.08, 0.24, 0.14]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.78, 2.34]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.36, 0.36, 0.22, 18]} />
        <meshStandardMaterial color="#111827" roughness={0.85} />
      </mesh>

      {/* Round Classic Headlights */}
      {[-0.72, 0.72].map((x, i) => (
        <mesh key={i} position={[x, 0.56, -2.29]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.06, 16]} />
          <meshBasicMaterial color={headlightsOn ? '#fef08a' : '#e2e8f0'} />
        </mesh>
      ))}

      {/* Vertical Taillights */}
      {[-0.84, 0.84].map((x, i) => (
        <mesh key={i} position={[x, 0.62, 2.29]}>
          <boxGeometry args={[0.18, 0.36, 0.05]} />
          <meshBasicMaterial color={braking ? '#ff2a2a' : '#dc2626'} />
        </mesh>
      ))}
    </group>
  );
};

export const PickupTruckBody: React.FC<VehicleBodyProps> = ({ paintColor, headlightsOn, braking }) => {
  return (
    <group>
      {/* Truck Frame & Lower Body */}
      <mesh position={[0, 0.42, 0]} castShadow>
        <boxGeometry args={[2.04, 0.52, 4.65]} />
        <meshStandardMaterial color={paintColor} metalness={0.65} roughness={0.22} />
      </mesh>

      {/* Front Cab */}
      <mesh position={[0, 0.94, -0.35]} castShadow>
        <boxGeometry args={[1.88, 0.56, 1.65]} />
        <meshStandardMaterial color={paintColor} metalness={0.65} roughness={0.22} />
      </mesh>

      {/* Cab Glass */}
      <mesh position={[0, 0.92, -0.35]}>
        <boxGeometry args={[1.92, 0.4, 1.45]} />
        <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.08} />
      </mesh>

      {/* Open Cargo Bed Liner */}
      <mesh position={[0, 0.66, 1.35]}>
        <boxGeometry args={[1.76, 0.12, 1.78]} />
        <meshStandardMaterial color="#111827" roughness={0.9} />
      </mesh>

      {/* Chrome Roll Bar */}
      <mesh position={[0, 1.02, 0.62]}>
        <boxGeometry args={[1.78, 0.52, 0.1]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.15} />
      </mesh>

      {/* Chrome Bumpers */}
      <mesh position={[0, 0.24, -2.35]}>
        <boxGeometry args={[2.08, 0.2, 0.14]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.24, 2.35]}>
        <boxGeometry args={[2.08, 0.2, 0.14]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Headlights */}
      {[-0.72, 0.72].map((x, i) => (
        <mesh key={i} position={[x, 0.48, -2.34]}>
          <boxGeometry args={[0.34, 0.16, 0.05]} />
          <meshBasicMaterial color={headlightsOn ? '#fef08a' : '#e2e8f0'} />
        </mesh>
      ))}

      {/* Taillights */}
      {[-0.86, 0.86].map((x, i) => (
        <mesh key={i} position={[x, 0.5, 2.34]}>
          <boxGeometry args={[0.18, 0.3, 0.05]} />
          <meshBasicMaterial color={braking ? '#ff2a2a' : '#dc2626'} />
        </mesh>
      ))}
    </group>
  );
};
