
import React from 'react';

interface ShelfPanelProps {
  position: [number, number, number];
  width: number; // width in mm
}

export function ShelfPanel({ position, width }: ShelfPanelProps) {
  const scale = 1 / 100;
  const panelWidth = width * scale;
  const panelHeight = 20 * scale; // thickness
  const panelDepth = 400 * scale;

  return (
    <mesh position={position}>
      <boxGeometry args={[panelWidth, panelHeight, panelDepth]} />
      <meshStandardMaterial color={'#d2b48c'} />
    </mesh>
  );
}
