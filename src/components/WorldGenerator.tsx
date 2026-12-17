import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Bridges } from './Bridges';
import {
  getAsphaltTexture,
  getRoadPoint,
  getRoadTangent,
  getTerrainHeight,
  getTerrainTexture,
  getCityBuildingTexture,
  TimeOfDay,
  WeatherType,
} from '../utils/procedural';
import { BiomeType, getActiveBiome, getBiomeColor } from '../utils/biomes';

const CHUNK_LENGTH = 200;
const CHUNK_WIDTH = 1800;
const SEGMENTS_Z = 60;
const SEGMENTS_X = 140;  
const RENDER_DISTANCE = 8;

const WorldChunk: React.FC<{
  chunkIndex: number;
  selectedBiome: BiomeType;
  weather: WeatherType;
  timeOfDay: TimeOfDay;
}> = ({ chunkIndex, selectedBiome, weather, timeOfDay }) => {
  const startZ = -chunkIndex * CHUNK_LENGTH;
  const asphaltTex = useMemo(() => getAsphaltTexture(), []);
  const biome = useMemo(() => getActiveBiome(selectedBiome, startZ), [selectedBiome, startZ]);
  const terrainTex = useMemo(() => getTerrainTexture(biome.id), [biome.id]);
  const isNightOrSunset = timeOfDay === 'night' || timeOfDay === 'sunset';
  const buildingTex = useMemo(() => getCityBuildingTexture(isNightOrSunset), [isNightOrSunset]);

  const {
    roadGeo,
    lineGeo,
    terrainGeo,
    treeMatrices,
    postMatrices,
    buildingMatrices,
    lampMatrices,
    gantryMatrices,
  } = useMemo(() => {
    const roadPositions: Array<number> = [];
    const roadUVs: Array<number> = [];
    const roadIndices: Array<number> = [];
    const linePositions: Array<number> = [];
    const lineIndices: Array<number> = [];
    const posts: Array<THREE.Matrix4> = [];
    const lamps: Array<THREE.Matrix4> = [];
    const gantries: Array<THREE.Matrix4> = [];
    const dummy = new THREE.Object3D();
    const roadWidth = 6.6;

    for (let i = 0; i <= SEGMENTS_Z; i++) {
      const z = startZ - (i / SEGMENTS_Z) * CHUNK_LENGTH;
      const center = getRoadPoint(z);
      const tangent = getRoadTangent(z);
      const right = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      const rotY = Math.atan2(-tangent.x, -tangent.z);

      const leftEdge = center.clone().addScaledVector(right, -roadWidth);
      const rightEdge = center.clone().addScaledVector(right, roadWidth);

      roadPositions.push(leftEdge.x, leftEdge.y + 0.04, leftEdge.z);
      roadPositions.push(rightEdge.x, rightEdge.y + 0.04, rightEdge.z);
      roadUVs.push(0, i * 0.5, 1, i * 0.5);

      if (i % 3 === 0) {
        [-roadWidth - 0.55, roadWidth + 0.55].forEach((offset) => {
          const pPos = center.clone().addScaledVector(right, offset);
          dummy.position.set(pPos.x, pPos.y + 0.45, pPos.z);
          dummy.rotation.set(0, rotY, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          posts.push(dummy.matrix.clone());
        });
      }

      if (biome.id === 'city') {
        if (i % 10 === 0) {
          [-roadWidth - 1.1, roadWidth + 1.1].forEach((offset, sideIdx) => {
            const lPos = center.clone().addScaledVector(right, offset);
            dummy.position.set(lPos.x, lPos.y, lPos.z);
            dummy.rotation.set(0, sideIdx === 0 ? rotY : rotY + Math.PI, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            lamps.push(dummy.matrix.clone());
          });
        }
        if (i === 30) {
          dummy.position.set(center.x, center.y, center.z);
          dummy.rotation.set(0, rotY, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          gantries.push(dummy.matrix.clone());
        }
      }

      if (i % 4 < 2 && i < SEGMENTS_Z) {
        const zNext = startZ - ((i + 1) / SEGMENTS_Z) * CHUNK_LENGTH;
        const cNext = getRoadPoint(zNext);
        const l1 = center.clone().addScaledVector(right, -0.14);
        const r1 = center.clone().addScaledVector(right, 0.14);
        const l2 = cNext.clone().addScaledVector(right, -0.14);
        const r2 = cNext.clone().addScaledVector(right, 0.14);

        const base = linePositions.length / 3;
        linePositions.push(
          l1.x, l1.y + 0.065, l1.z,
          r1.x, r1.y + 0.065, r1.z,
          l2.x, l2.y + 0.065, l2.z,
          r2.x, r2.y + 0.065, r2.z
        );
        lineIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }

      if (i < SEGMENTS_Z) {
        const row1 = i * 2;
        const row2 = (i + 1) * 2;
        roadIndices.push(row1, row1 + 1, row2);
        roadIndices.push(row1 + 1, row2 + 1, row2);
      }
    }

    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
    rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUVs, 2));
    rGeo.setIndex(roadIndices);
    rGeo.computeVertexNormals();

    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    lGeo.setIndex(lineIndices);
    lGeo.computeVertexNormals();
    const tGeo = new THREE.PlaneGeometry(CHUNK_WIDTH, CHUNK_LENGTH, SEGMENTS_X, SEGMENTS_Z);
    tGeo.rotateX(-Math.PI / 2);
    const posAttr = tGeo.attributes.position;
    const colors: Array<number> = [];

    for (let i = 0; i < posAttr.count; i++) {
      const localZ = posAttr.getZ(i) - CHUNK_LENGTH / 2;
      const worldZ = startZ + localZ;
      const roadCenter = getRoadPoint(worldZ);
      const worldX = posAttr.getX(i) + roadCenter.x;
      const worldY = getTerrainHeight(worldX, worldZ);

      posAttr.setXYZ(i, worldX, worldY, worldZ);

      const dist = Math.abs(worldX - roadCenter.x);
      const col = getBiomeColor(biome, dist, worldY, worldX);
      colors.push(col.r, col.g, col.b);
    }
    tGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    tGeo.computeVertexNormals();

    const trees: Array<THREE.Matrix4> = [];
    const buildings: Array<THREE.Matrix4> = [];

    if (biome.id === 'city') {
      for (let b = 0; b < 46; b++) {
        const randZ = startZ - ((b * 43.7) % CHUNK_LENGTH);
        const roadCenter = getRoadPoint(randZ);
        const side = b % 2 === 0 ? 1 : -1;
        const offset = 18 + ((b * 37.3) % 160);
        const worldX = roadCenter.x + side * offset;
        const worldY = getTerrainHeight(worldX, randZ);

        const width = 10 + ((b * 13) % 12);
        const depth = 10 + ((b * 19) % 12);
        const height = 14 + ((b * 29) % 44);

        dummy.position.set(worldX, worldY + height / 2 - 1, randZ);
        dummy.scale.set(width, height, depth);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        buildings.push(dummy.matrix.clone());
      }
    } else {
      const propCount = biome.id === 'desert' ? 95 : 190;
      for (let t = 0; t < propCount; t++) {
        const randZ = startZ - ((t * 73.13) % CHUNK_LENGTH);
        const roadCenter = getRoadPoint(randZ);
        const side = t % 2 === 0 ? 1 : -1;
        const offset = 16 + ((t * 31.7) % 360);
        const worldX = roadCenter.x + side * offset;
        const worldY = getTerrainHeight(worldX, randZ);

        if (worldY < 36) {
          dummy.position.set(worldX, worldY, randZ);
          const scale = 0.85 + ((t * 17) % 10) * 0.13;
          dummy.scale.set(scale, scale * 1.25, scale);
          dummy.rotation.set(0, t * 1.7, 0);
          dummy.updateMatrix();
          trees.push(dummy.matrix.clone());
        }
      }
    }

    return {
      roadGeo: rGeo,
      lineGeo: lGeo,
      terrainGeo: tGeo,
      treeMatrices: trees,
      postMatrices: posts,
      buildingMatrices: buildings,
      lampMatrices: lamps,
      gantryMatrices: gantries,
    };
  }, [startZ, biome]);

  const foliageLowRef = useRef<THREE.InstancedMesh>(null);
  const foliageHighRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const postRef = useRef<THREE.InstancedMesh>(null);
  const buildingRef = useRef<THREE.InstancedMesh>(null);
  const lampPoleRef = useRef<THREE.InstancedMesh>(null);
  const lampBulbRef = useRef<THREE.InstancedMesh>(null);

  React.useLayoutEffect(() => {
    if (foliageLowRef.current && foliageHighRef.current && trunkRef.current) {
      treeMatrices.forEach((mat, i) => {
        foliageLowRef.current!.setMatrixAt(i, mat);
        foliageHighRef.current!.setMatrixAt(i, mat);
        trunkRef.current!.setMatrixAt(i, mat);
      });
      foliageLowRef.current.instanceMatrix.needsUpdate = true;
      foliageHighRef.current.instanceMatrix.needsUpdate = true;
      trunkRef.current.instanceMatrix.needsUpdate = true;
    }
    if (postRef.current) {
      postMatrices.forEach((mat, i) => postRef.current!.setMatrixAt(i, mat));
      postRef.current.instanceMatrix.needsUpdate = true;
    }
    if (buildingRef.current) {
      buildingMatrices.forEach((mat, i) => buildingRef.current!.setMatrixAt(i, mat));
      buildingRef.current.instanceMatrix.needsUpdate = true;
    }
    if (lampPoleRef.current && lampBulbRef.current) {
      lampMatrices.forEach((mat, i) => {
        lampPoleRef.current!.setMatrixAt(i, mat);
        lampBulbRef.current!.setMatrixAt(i, mat);
      });
      lampPoleRef.current.instanceMatrix.needsUpdate = true;
      lampBulbRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [treeMatrices, postMatrices, buildingMatrices, lampMatrices]);
  const foliageHex = new THREE.Color(...biome.foliageColor);
  const trunkHex = new THREE.Color(...biome.trunkColor);

  return (
    <group>
      <mesh geometry={roadGeo} receiveShadow>
        <meshStandardMaterial
          map={asphaltTex}
          roughness={weather === 'rain' ? 0.18 : 0.82}
          metalness={weather === 'rain' ? 0.45 : 0.08}
        />
      </mesh>

      <mesh geometry={lineGeo}>
        <meshBasicMaterial color="#facc15" />
      </mesh>

      <mesh geometry={terrainGeo} receiveShadow>
              <Bridges startZ={startZ} chunkLength={CHUNK_LENGTH} />
        <meshStandardMaterial map={terrainTex} vertexColors roughness={0.92} side={THREE.DoubleSide} />
      </mesh>

      {postMatrices.length > 0 && (
        <instancedMesh ref={postRef} args={[undefined, undefined, postMatrices.length]} castShadow>
          <boxGeometry args={[0.14, 0.9, 0.14]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.3} />
        </instancedMesh>
      )}

      {buildingMatrices.length > 0 && (
        <instancedMesh ref={buildingRef} args={[undefined, undefined, buildingMatrices.length]} castShadow receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            map={buildingTex}
            emissiveMap={isNightOrSunset ? buildingTex : undefined}
            emissive={isNightOrSunset ? '#fef08a' : '#000000'}
            emissiveIntensity={isNightOrSunset ? 0.65 : 0}
            roughness={0.35}
            metalness={0.5}
          />
        </instancedMesh>
      )}

      {lampMatrices.length > 0 && (
        <>
          <instancedMesh ref={lampPoleRef} args={[undefined, undefined, lampMatrices.length]}>
            <cylinderGeometry args={[0.1, 0.14, 7.5, 6]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
          </instancedMesh>
          <instancedMesh ref={lampBulbRef} args={[undefined, undefined, lampMatrices.length]} position={[1.1, 3.6, 0]}>
            <boxGeometry args={[1.6, 0.18, 0.35]} />
            <meshBasicMaterial color="#fef08a" />
          </instancedMesh>
        </>
      )}

      {gantryMatrices.map((mat, idx) => (
        <group key={idx} matrixAutoUpdate={false} matrix={mat}>
          <mesh position={[-7.2, 3.5, 0]}>
            <cylinderGeometry args={[0.15, 0.18, 7, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[7.2, 3.5, 0]}>
            <cylinderGeometry args={[0.15, 0.18, 7, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 6.8, 0]}>
            <boxGeometry args={[14.8, 0.24, 0.24]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
          {[-2.6, 2.6].map((laneX, sIdx) => (
            <group key={sIdx} position={[laneX, 6.2, 0]}>
              <mesh>
                <boxGeometry args={[0.55, 1.35, 0.4]} />
                <meshStandardMaterial color="#0f172a" roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.38, 0.21]}>
                <circleGeometry args={[0.14, 12]} />
                <meshBasicMaterial color="#450a0a" />
              </mesh>
              <mesh position={[0, 0, 0.21]}>
                <circleGeometry args={[0.14, 12]} />
                <meshBasicMaterial color="#451a03" />
              </mesh>
              <mesh position={[0, -0.38, 0.21]}>
                <circleGeometry args={[0.14, 12]} />
                <meshBasicMaterial color="#22c55e" />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {treeMatrices.length > 0 && biome.id !== 'desert' && (
        <>
          <instancedMesh ref={trunkRef} args={[undefined, undefined, treeMatrices.length]} castShadow>
            <cylinderGeometry args={[0.24, 0.42, 2.6, 6]} />
            <meshStandardMaterial color={trunkHex} roughness={0.9} />
          </instancedMesh>
          <instancedMesh ref={foliageLowRef} args={[undefined, undefined, treeMatrices.length]} castShadow>
            <coneGeometry args={[2.3, 5.2, 7]} />
            <meshStandardMaterial color={foliageHex} roughness={0.85} />
          </instancedMesh>
          <instancedMesh ref={foliageHighRef} args={[undefined, undefined, treeMatrices.length]} position={[0, 2.2, 0]} castShadow>
            <coneGeometry args={[1.65, 4.5, 7]} />
            <meshStandardMaterial color={foliageHex} roughness={0.82} />
          </instancedMesh>
        </>
      )}

      {treeMatrices.length > 0 && biome.id === 'desert' && (
        <>
          <instancedMesh ref={trunkRef} args={[undefined, undefined, treeMatrices.length]} castShadow>
            <cylinderGeometry args={[0.38, 0.44, 4.4, 8]} />
            <meshStandardMaterial color={foliageHex} roughness={0.85} />
          </instancedMesh>
          <instancedMesh ref={foliageLowRef} args={[undefined, undefined, treeMatrices.length]} position={[0.55, 1.4, 0]} castShadow>
            <boxGeometry args={[0.85, 0.35, 0.35]} />
            <meshStandardMaterial color={foliageHex} roughness={0.85} />
          </instancedMesh>
          <instancedMesh ref={foliageHighRef} args={[undefined, undefined, treeMatrices.length]} position={[0.85, 2.1, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.24, 1.4, 7]} />
            <meshStandardMaterial color={foliageHex} roughness={0.85} />
          </instancedMesh>
        </>
      )}
    </group>
  );
};

export const WorldGenerator: React.FC<{
  carZ: number;
  selectedBiome: BiomeType;
  weather: WeatherType;
  timeOfDay: TimeOfDay;
}> = ({ carZ, selectedBiome, weather, timeOfDay }) => {
  const [currentChunk, setCurrentChunk] = useState(0);

  useFrame(() => {
    const idx = Math.floor(-carZ / CHUNK_LENGTH);
    if (idx !== currentChunk) setCurrentChunk(idx);
  });

  const chunks: Array<React.ReactNode> = [];
  for (let i = currentChunk - 4; i <= currentChunk + RENDER_DISTANCE; i++) {
    chunks.push(
      <WorldChunk
        key={`${i}-${selectedBiome}`}
        chunkIndex={i}
        selectedBiome={selectedBiome}
        weather={weather}
        timeOfDay={timeOfDay}
      />
    );
  }

  return <group>{chunks}</group>;
};
