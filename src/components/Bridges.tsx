import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { getRoadPoint, getRoadTangent, getTerrainHeight } from '../utils/procedural';

interface BridgesProps {
  startZ: number;
  chunkLength: number;
}

export const Bridges: React.FC<BridgesProps> = ({ startZ, chunkLength }) => {
  const { pillarMatrices, deckMatrices } = useMemo(() => {
    const pillars: Array<THREE.Matrix4> = [];
    const decks: Array<THREE.Matrix4> = [];
    const dummy = new THREE.Object3D();
    const steps = 16;

    for (let i = 0; i < steps; i++) {
      const z = startZ - ((i + 0.5) / steps) * chunkLength;
      const roadCenter = getRoadPoint(z);
      const tangent = getRoadTangent(z);
      const right = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      const rotY = Math.atan2(-tangent.x, -tangent.z);

      // Sample ground depth beneath the road shoulders
      const groundLeft = getTerrainHeight(roadCenter.x - right.x * 11, z - right.z * 11);
      const groundRight = getTerrainHeight(roadCenter.x + right.x * 11, z + right.z * 11);
      const avgGround = Math.min(groundLeft, groundRight);
      const clearance = roadCenter.y - avgGround;

      if (clearance > 1.8) {
        // Under-deck concrete girder
        dummy.position.set(roadCenter.x, roadCenter.y - 0.32, z);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.set(13.6, 0.65, chunkLength / steps + 0.6);
        dummy.updateMatrix();
        decks.push(dummy.matrix.clone());

        // Twin vertical support columns every 2nd segment
        if (i % 2 === 0) {
          [-4.8, 4.8].forEach((offset) => {
            const colH = clearance + 2.5;
            const px = roadCenter.x + right.x * offset;
            const pz = z + right.z * offset;
            dummy.position.set(px, roadCenter.y - colH * 0.5 - 0.2, pz);
            dummy.rotation.set(0, rotY, 0);
            dummy.scale.set(1.15, colH, 1.15);
            dummy.updateMatrix();
            pillars.push(dummy.matrix.clone());
          });
        }
      }
    }

    return { pillarMatrices: pillars, deckMatrices: decks };
  }, [startZ, chunkLength]);

  const deckRef = useRef<THREE.InstancedMesh>(null);
  const pillarRef = useRef<THREE.InstancedMesh>(null);

  React.useLayoutEffect(() => {
    if (deckRef.current) {
      deckMatrices.forEach((m, idx) => deckRef.current!.setMatrixAt(idx, m));
      deckRef.current.instanceMatrix.needsUpdate = true;
    }
    if (pillarRef.current) {
      pillarMatrices.forEach((m, idx) => pillarRef.current!.setMatrixAt(idx, m));
      pillarRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [deckMatrices, pillarMatrices]);

  if (deckMatrices.length === 0) return null;

  return (
    <group>
      <instancedMesh ref={deckRef} args={[undefined, undefined, deckMatrices.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#64748b" roughness={0.85} metalness={0.15} />
      </instancedMesh>
      {pillarMatrices.length > 0 && (
        <instancedMesh ref={pillarRef} args={[undefined, undefined, pillarMatrices.length]} castShadow receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#475569" roughness={0.9} metalness={0.1} />
        </instancedMesh>
      )}
    </group>
  );
};
