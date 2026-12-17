import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TimeOfDay, VehicleType } from '../utils/procedural';
import { BiomeType } from '../utils/biomes';

interface ExhaustSmokeProps {
  carPos: THREE.Vector3;
  carHeading: number;
  speedKmh: number;
  vehicleType: VehicleType;
  biome: BiomeType;
  timeOfDay: TimeOfDay;
}

interface Puff {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
}

const PUFF_COUNT = 36;

export const ExhaustSmoke: React.FC<ExhaustSmokeProps> = ({
  carPos,
  carHeading,
  speedKmh,
  vehicleType,
  biome,
  timeOfDay,
}) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const spawnTimer = useRef(0);
  const cursor = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const puffs = useMemo<Array<Puff>>(
    () =>
      Array.from({ length: PUFF_COUNT }, () => ({
        pos: new THREE.Vector3(0, -500, 0),
        vel: new THREE.Vector3(),
        age: 99,
        life: 1,
      })),
    []
  );

  // Denser white vapor in cold biomes (Snow/Morning/Night)
  const isCold = biome === 'snow' || timeOfDay === 'morning' || timeOfDay === 'night';

  useFrame((_, rawDelta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dt = Math.min(rawDelta, 0.05);

    spawnTimer.current += dt;
    const spawnInterval = speedKmh > 60 ? 0.055 : 0.09;

    if (spawnTimer.current >= spawnInterval) {
      spawnTimer.current = 0;
      const fwdX = -Math.sin(carHeading);
      const fwdZ = -Math.cos(carHeading);
      const rightX = Math.cos(carHeading);
      const rightZ = -Math.sin(carHeading);

      const pipeSide = vehicleType === 'pickup' ? 0.58 : -0.56;
      const pipeBack = vehicleType === 'van' ? 2.38 : 2.22;

      const p = puffs[cursor.current % PUFF_COUNT];
      p.pos.set(
        carPos.x + rightX * pipeSide - fwdX * pipeBack,
        carPos.y + 0.16,
        carPos.z + rightZ * pipeSide - fwdZ * pipeBack
      );
      p.vel.set(
        -fwdX * (2.2 + Math.random() * 1.2) + (Math.random() - 0.5) * 0.4,
        0.55 + Math.random() * 0.45,
        -fwdZ * (2.2 + Math.random() * 1.2) + (Math.random() - 0.5) * 0.4
      );
      p.age = 0;
      p.life = isCold ? 1.15 : 0.7;
      cursor.current++;
    }

    for (let i = 0; i < PUFF_COUNT; i++) {
      const p = puffs[i];
      if (p.age < p.life) {
        p.age += dt;
        p.pos.addScaledVector(p.vel, dt);
        p.vel.multiplyScalar(Math.pow(0.25, dt));
        const progress = p.age / p.life;
        const scale = (0.12 + progress * 0.48) * (1 - progress * 0.65);
        dummy.position.copy(p.pos);
        dummy.scale.setScalar(Math.max(scale, 0.001));
      } else {
        dummy.position.set(0, -500, 0);
        dummy.scale.setScalar(0.001);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, PUFF_COUNT]} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial color={isCold ? '#f8fafc' : '#cbd5e1'} transparent opacity={isCold ? 0.34 : 0.2} depthWrite={false} />
    </instancedMesh>
  );
};
