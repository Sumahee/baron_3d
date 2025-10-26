import React from 'react';
import * as THREE from 'three';
import PostBar from './PostBar';
import Shelf from './Shelf';
import { POST_THICKNESS, PANEL_LENGTH, PANEL_THICKNESS, PANEL_DEPTH } from './constants';

// Use standard R3F props for a group for maximum compatibility
interface CornerSectionProps extends React.ComponentProps<'group'> {
    shelves: (number | null)[];
    onShelfClick: (shelfIndex: number, event: any) => void;
}

const CornerSection: React.FC<CornerSectionProps> = ({ shelves, onShelfClick, ...props }) => {

    return (
        <group {...props}>
            {shelves.map((yPos, shelfIndex) => {
                if (yPos === null) return null;

                return (
                    <React.Fragment key={`corner-shelf-${shelfIndex}`}>
                        {/* 1. 직선 패널 */}
                        <Shelf
                            position={[PANEL_LENGTH / 2, yPos, 0]}
                            size={[PANEL_LENGTH, PANEL_THICKNESS, PANEL_DEPTH]}
                            rotation={new THREE.Euler(0, 0, 0)}
                            onClick={(event) => onShelfClick(shelfIndex, event)}
                        />

                        {/* 2. 코너 꺾임 패널 (ㄴ자 모양, +Z 방향) */}
                        <Shelf
                            position={[PANEL_LENGTH - PANEL_DEPTH / 2, yPos, PANEL_DEPTH / 2]}
                            size={[PANEL_DEPTH, PANEL_THICKNESS, PANEL_DEPTH]}
                            rotation={new THREE.Euler(0, 0, 0)}
                            onClick={(event) => onShelfClick(shelfIndex, event)}
                        />
                    </React.Fragment>
                );
            })}

            {/* 3. 끝 포스트 */}
            <PostBar 
                height={2300} 
                position={[
                    PANEL_LENGTH - PANEL_DEPTH / 2, 
                    0, 
                    PANEL_DEPTH + (POST_THICKNESS / 2)
                ]} 
                rotation={[0, Math.PI / 2, 0]}
            />
        </group>
    );
};

export default CornerSection;