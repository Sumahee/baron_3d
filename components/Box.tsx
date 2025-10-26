
import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Mesh } from 'three';

interface BoxProps {
  position: [number, number, number];
}

function Box(props: BoxProps) {
    const meshRef = useRef<Mesh>(null!);
    const [hovered, setHover] = useState(false);
    const [active, setActive] = useState(false);

    // Subscribe this component to the render-loop, rotate the mesh every frame
    useFrame((_state, delta) => {
        if (meshRef.current) {
            meshRef.current.rotation.x += delta * 0.2;
            meshRef.current.rotation.y += delta * 0.3;
        }
    });

    return (
        <mesh
            {...props}
            ref={meshRef}
            scale={active ? 1.5 : (hovered ? 1.2 : 1)}
            onClick={() => setActive(!active)}
            onPointerOver={(event) => {
                event.stopPropagation();
                setHover(true)
            }}
            onPointerOut={() => setHover(false)}
        >
            <boxGeometry args={[1.5, 1.5, 1.5]} />
            <meshStandardMaterial 
                color={hovered ? '#f8f9f9ff' : '#0891b2'} 
                metalness={0.3}
                roughness={0.1}
            />
        </mesh>
    );
}

export default Box;
