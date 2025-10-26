import React from 'react';
import { Edges } from '@react-three/drei';
import * as THREE from 'three';

interface ShelfProps {
    position: [number, number, number];
    size: [number, number, number];
    rotation: THREE.Euler;
    onClick: (event: any) => void;
}

const Shelf: React.FC<ShelfProps> = ({ position, size, rotation, onClick }) => {
    return (
        <mesh
            position={position}
            rotation={rotation}
            onClick={(e) => {
                e.stopPropagation();
                onClick(e);
            }}
        >
            <boxGeometry args={size} />
            <meshStandardMaterial color="#c2a47c" />
            <Edges color="black" />
        </mesh>
    );
};

export default Shelf;