import React, { useMemo } from 'react';
import * as THREE from 'three';

interface LicensePlateProps {
  text: string;
  position: [number, number, number];
}

export const LicensePlate: React.FC<LicensePlateProps> = ({ text, position }) => {
  const plateTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;

    // Brushed aluminum plate background
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 128);

    // Scenic top header bar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 28);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CALM ROADS', 128, 19);

    // Outer border
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 120);

    // Stamped plate characters
    const clean = (text || 'CALM 01').toUpperCase().slice(0, 8);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 46px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(clean, 128, 76);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }, [text]);

  return (
    <mesh position={position}>
      <boxGeometry args={[0.54, 0.24, 0.03]} />
      <meshStandardMaterial map={plateTex} roughness={0.35} metalness={0.2} />
    </mesh>
  );
};
