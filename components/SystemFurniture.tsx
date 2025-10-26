import React, { useMemo } from 'react';
import * as THREE from 'three';
import PostBar from './PostBar';
import CornerSection from './CornerSection';
import Shelf from './Shelf';
import { Piece, ShelfMatrix } from '../App'; // Import types from App
import { POST_THICKNESS, PANEL_LENGTH, PANEL_THICKNESS, PANEL_DEPTH } from './constants';

// --- 3D Furniture Builder Component ---
interface SystemFurnitureProps {
    pieces: Piece[];
    shelfMatrix: ShelfMatrix;
    onShelfClick: (pieceId: number, shelfIndex: number, event: any) => void;
}

const SystemFurniture: React.FC<SystemFurnitureProps> = ({ pieces, shelfMatrix, onShelfClick }) => {
    const furnitureElements = useMemo(() => {
        const elements: React.ReactNode[] = [];
        const cursor = {
            position: new THREE.Vector3(0, 0, 0),
            direction: new THREE.Vector3(1, 0, 0),
        };

        pieces.forEach((piece) => {
            const rotation = new THREE.Euler(0, -Math.atan2(cursor.direction.z, cursor.direction.x), 0);

            if (piece.type === 'post') {
                const postCenter = cursor.position.clone().add(cursor.direction.clone().multiplyScalar(POST_THICKNESS / 2));
                elements.push(<PostBar key={piece.id} height={2300} position={[postCenter.x, postCenter.y, postCenter.z]} rotation={rotation} />);
                cursor.position.add(cursor.direction.clone().multiplyScalar(POST_THICKNESS));
            
            } else if (piece.type === 'panel') {
                const panelCenter = cursor.position.clone().add(cursor.direction.clone().multiplyScalar(PANEL_LENGTH / 2));
                const shelvesForPiece = shelfMatrix[piece.id] || [];

                shelvesForPiece.forEach((yPos, shelfIndex) => {
                    if (yPos === null) return; // Don't render null shelves
                    elements.push(
                        <Shelf
                            key={`${piece.id}-shelf-${shelfIndex}`}
                            position={[panelCenter.x, yPos, panelCenter.z]}
                            size={[PANEL_LENGTH, PANEL_THICKNESS, PANEL_DEPTH]}
                            rotation={rotation}
                            onClick={(event) => onShelfClick(piece.id, shelfIndex, event)}
                        />
                    );
                });
                
                cursor.position.add(cursor.direction.clone().multiplyScalar(PANEL_LENGTH));

            } else if (piece.type === 'corner') {
                const shelvesForPiece = shelfMatrix[piece.id] || [];
                elements.push(
                    <CornerSection 
                        key={piece.id} 
                        position={[cursor.position.x, cursor.position.y, cursor.position.z]} 
                        rotation={rotation}
                        shelves={shelvesForPiece}
                        onShelfClick={(shelfIndex, event) => onShelfClick(piece.id, shelfIndex, event)}
                    />
                );

                const localEndPoint = new THREE.Vector3(
                    PANEL_LENGTH - PANEL_DEPTH / 2,
                    0,
                    PANEL_DEPTH + POST_THICKNESS
                );
                localEndPoint.applyEuler(rotation);
                cursor.position.add(localEndPoint);

                const oldX = cursor.direction.x;
                cursor.direction.x = -cursor.direction.z;
                cursor.direction.z = oldX;
            }
        });
        return elements;
    }, [pieces, shelfMatrix, onShelfClick]);

    return <group>{furnitureElements}</group>;
};

export default SystemFurniture;