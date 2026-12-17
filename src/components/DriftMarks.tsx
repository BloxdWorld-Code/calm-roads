import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getRoadPoint } from '../utils/procedural';
import { getRenderedGroundHeight } from '../utils/terrainMeshHeight';

export interface TireTrackEmitter {
  active: boolean;
  x: number;
  z: number;
  heading: number;
  offRoad: boolean;
}

interface DriftMarksProps {
  emitterRef: React.MutableRefObject<TireTrackEmitter>;
}

const MAX_MARKS = 260;

export const DriftMarks: React.FC<DriftMarksProps> = ({ emitterRef }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const cursor = useRef(0);
  const lastSpawn = useRef(new THREE.Vector3(9999, 0, 9999));
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    const mesh = meshRef.current;
    const em = emitterRef.current;
    if (!mesh || !em.active) return;

    const dx = em.x - lastSpawn.current.x;
    const dz = em.z - lastSpawn.current.z;
    if (dx * dx + dz * dz < 0.42) return;

    lastSpawn.current.set(em.x, 0, em.z);

    const rightX = Math.cos(em.heading);
    const rightZ = -Math.sin(em.heading);
    const fwdX = -Math.sin(em.heading);
    const fwdZ = -Math.cos(em.heading);

    // Left and right rear tire positions
    [-0.98, 0.98].forEach((sideOffset) => {
      const wx = em.x + rightX * sideOffset - fwdX * 1.38;
      const wz = em.z + rightZ * sideOffset - fwdZ * 1.38;
      const roadY = getRoadPoint(wz).y + 0.055;
      const groundY = em.offRoad ? getRenderedGroundHeight(wx, wz) + 0.04 : roadY;

      dummy.position.set(wx, groundY, wz);
      dummy.rotation.set(-Math.PI / 2, 0, em.heading);
      dummy.scale.set(0.28, 0.78, 1);
      dummy.updateMatrix();

      const idx = cursor.current % MAX_MARKS;
      mesh.setMatrixAt(idx, dummy.matrix);
      colorObj.set(em.offRoad ? '#422006' : '#090d16');
      mesh.setColorAt(idx, colorObj);
      cursor.current++;
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MAX_MARKS]} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial transparent opacity={0.48} depthWrite={false} />
    </instancedMesh>
  );
};
