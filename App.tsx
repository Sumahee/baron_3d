import React, { useState, useCallback, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Html } from '@react-three/drei';
import SystemFurniture from './components/SystemFurniture';
import * as THREE from 'three';

// --- TYPE DEFINITIONS ---
export type PieceType = 'post' | 'panel' | 'corner';

export interface Piece {
    id: number;
    type: PieceType;
}

export interface ShelfRow {
    id: number;
    name: string;
}

export interface ShelfMatrix {
    [pieceId: number]: (number | null)[];
}

// --- CONSTANTS ---
const mmToUnit = (mm: number) => mm / 1000;
const initialShelfPositions = [
    mmToUnit(2050),
    mmToUnit(1052.5),
    mmToUnit(65),
];

// --- INITIAL STATE ---
const initialPieces: Piece[] = [
    { id: 1, type: 'post' },
    { id: 2, type: 'panel' },
    { id: 3, type: 'post' },
];

const initialShelfRows: ShelfRow[] = [
    { id: 1, name: '선반1' },
    { id: 2, name: '선반2' },
    { id: 3, name: '선반3' },
];

const initialShelfMatrix: ShelfMatrix = {
    2: initialShelfPositions.slice(), // pieceId 2 has shelves
};

const App = () => {
    const [pieces, setPieces] = useState<Piece[]>(initialPieces);
    const [shelfRows, setShelfRows] = useState<ShelfRow[]>(initialShelfRows);
    const [shelfMatrix, setShelfMatrix] = useState<ShelfMatrix>(initialShelfMatrix);

    const [selectedCell, setSelectedCell] = useState<{ pieceId: number; shelfIndex: number; position: THREE.Vector3 } | null>(null);
    const [isMoving, setIsMoving] = useState(false);

    const [hovered, setHovered] = useState<string | null>(null);


    const handleShelfClick = useCallback((pieceId: number, shelfIndex: number, event: any) => {
        if (selectedCell?.pieceId === pieceId && selectedCell?.shelfIndex === shelfIndex) return;
        setSelectedCell({ pieceId, shelfIndex, position: event.point });
        setIsMoving(false);
    }, [selectedCell]);

    const handleCloseMenu = () => {
        setSelectedCell(null);
        setIsMoving(false);
    };

    const handleAddShelfFrom3D = () => {
        if (!selectedCell) return;
        const { pieceId, shelfIndex } = selectedCell;

        const newRowId = Date.now();
        const newShelfRow: ShelfRow = { id: newRowId, name: `선반${shelfRows.length + 1}` };
        
        const newShelfRows = [...shelfRows];
        newShelfRows.splice(shelfIndex + 1, 0, newShelfRow);
        setShelfRows(newShelfRows);

        const newMatrix = { ...shelfMatrix };
        const shelfAboveY = newMatrix[pieceId][shelfIndex] ?? 0;
        const shelfBelowY = shelfIndex + 1 < newMatrix[pieceId].length ? (newMatrix[pieceId][shelfIndex + 1] ?? shelfAboveY) : 0;
        const newY = (shelfAboveY + shelfBelowY) / 2;

        Object.keys(newMatrix).forEach(pId => {
            newMatrix[Number(pId)].splice(shelfIndex + 1, 0, null);
        });
        newMatrix[pieceId][shelfIndex + 1] = newY;
        setShelfMatrix(newMatrix);
        handleCloseMenu();
    };
    
    const handleMoveShelf = (direction: 'up' | 'down') => {
        if (!selectedCell) return;
        const { pieceId, shelfIndex } = selectedCell;
        setShelfMatrix(prev => {
            const newMatrix = { ...prev };
            const currentY = newMatrix[pieceId][shelfIndex];
            if (currentY !== null) {
                newMatrix[pieceId] = [...newMatrix[pieceId]];
                newMatrix[pieceId][shelfIndex] = currentY + (direction === 'up' ? 0.01 : -0.01);
            }
            return newMatrix;
        });
    };

    const addSection = () => {
        const panelId = Date.now();
        const postId = Date.now() + 1;
        setPieces(p => [...p, { id: panelId, type: 'panel' }, { id: postId, type: 'post' }]);
        const newColumn = shelfRows.map((_, index) => initialShelfPositions[index] ?? null);
        setShelfMatrix(prev => ({ ...prev, [panelId]: newColumn }));
    };

    const addCorner = () => {
        const cornerId = Date.now();
        setPieces(p => [...p, { id: cornerId, type: 'corner' }]);
        const newColumn = shelfRows.map((_, index) => initialShelfPositions[index] ?? null);
        setShelfMatrix(prev => ({ ...prev, [cornerId]: newColumn }));
    };

    const handleMatrixChange = (pieceId: number, shelfIndex: number, value: string) => {
        const newY_mm = value === '' ? null : parseInt(value, 10);
        if (value !== '' && (newY_mm === null || isNaN(newY_mm))) return; // Prevent non-numeric input

        const newY_meters = newY_mm === null ? null : newY_mm / 1000;

        setShelfMatrix(prev => {
            const newMatrix = { ...prev };
            newMatrix[pieceId] = [...newMatrix[pieceId]];
            newMatrix[pieceId][shelfIndex] = newY_meters;
            return newMatrix;
        });
    };

    const handleAddShelfRow = () => {
        const newRowId = Date.now();
        const newShelfRow: ShelfRow = { id: newRowId, name: `선반${shelfRows.length + 1}` };
        setShelfRows(prev => [...prev, newShelfRow]);

        setShelfMatrix(prev => {
            const newMatrix = { ...prev };
            Object.keys(newMatrix).forEach(pId => {
                newMatrix[Number(pId)].push(null);
            });
            return newMatrix;
        });
    };

    const handleDeleteShelfRow = (shelfIndex: number) => {
        setShelfRows(prev => prev.filter((_, index) => index !== shelfIndex));
        setShelfMatrix(prev => {
            const newMatrix = { ...prev };
            Object.keys(newMatrix).forEach(pId => {
                newMatrix[Number(pId)].splice(shelfIndex, 1);
            });
            return newMatrix;
        });
    };

    const panelPieces = useMemo(() => pieces.filter(p => p.type === 'panel' || p.type === 'corner'), [pieces]);

    const topButtonStyle = {
        background: '#4CAF50',
        color: 'white',
        border: 'none',
        padding: '10px 15px',
        borderRadius: '5px',
        cursor: 'pointer',
        fontSize: '15px',
        margin: '0 5px',
    };

    const popupButtonStyle = {
        background: '#3498db',
        color: 'white',
        border: 'none',
        padding: '8px 12px',
        borderRadius: '4px',
        cursor: 'pointer',
        margin: '5px 2px',
        fontSize: '12px',
        width: 'calc(50% - 4px)',
        boxSizing: 'border-box' as 'border-box',
    };

    const popupConfirmButtonStyle = { ...popupButtonStyle, width: '100%', background: '#2ecc71' };
    const popupWideButtonStyle = { ...popupButtonStyle, width: '100%' };

    const getHoverStyle = (key: string) => {
        return hovered === key ? { ...popupButtonStyle, background: '#2980b9' } : popupButtonStyle;
    };

    return (
        <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 1, background: 'rgba(255,255,255,0.8)', padding: '10px', borderRadius: '5px' }}>
                <h3>Furniture Builder</h3>
                <button onClick={addSection} style={topButtonStyle}>Add Section</button>
                <button onClick={addCorner} style={topButtonStyle}>Add Corner</button>
                {selectedCell && <button onClick={handleCloseMenu} style={{ ...topButtonStyle, background: '#e74c3c', marginLeft: '20px' }}>Close Menu</button>}
            </div>

            <div style={{ flex: 1, position: 'relative' }}>
                <Canvas>
                    <color attach="background" args={['#f0f0f0']} />
                    <PerspectiveCamera makeDefault position={[2, 4, 8]} fov={60} />
                    <OrbitControls makeDefault onChange={handleCloseMenu} />
                    <ambientLight intensity={0.7} />
                    <directionalLight position={[10, 10, 5]} intensity={1.0} />
                    <SystemFurniture pieces={pieces} shelfMatrix={shelfMatrix} onShelfClick={handleShelfClick} />
                    {selectedCell && (
                        <Html position={selectedCell.position.toArray()}>
                            <div style={{ background: 'white', padding: '10px', borderRadius: '8px', width: '160px', transform: 'translate(-50%, -110%)', boxShadow: '0 4px 8px rgba(0,0,0,0.2)' }}>
                                {isMoving ? (
                                    <>
                                        <p style={{ margin: '0 0 10px 0', textAlign: 'center', fontWeight: 'bold' }}>위치이동</p>
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <button
                                                onClick={() => handleMoveShelf('up')}
                                                style={getHoverStyle('move-up')}
                                                onMouseEnter={() => setHovered('move-up')}
                                                onMouseLeave={() => setHovered(null)}
                                            >
                                                Up
                                            </button>
                                            <button
                                                onClick={() => handleMoveShelf('down')}
                                                style={getHoverStyle('move-down')}
                                                onMouseEnter={() => setHovered('move-down')}
                                                onMouseLeave={() => setHovered(null)}
                                            >
                                                Down
                                            </button>
                                        </div>
                                        <button
                                            onClick={handleCloseMenu}
                                            style={hovered === 'confirm-move' ? { ...popupConfirmButtonStyle, background: '#27ae60' } : popupConfirmButtonStyle}
                                            onMouseEnter={() => setHovered('confirm-move')}
                                            onMouseLeave={() => setHovered(null)}
                                        >
                                            Confirm
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <p style={{ margin: '0 0 10px 0', textAlign: 'center', fontSize: '13px' }}>칸:{panelPieces.findIndex(p => p.id === selectedCell.pieceId) + 1}, 선반:{selectedCell.shelfIndex + 1}</p>
                                        <button
                                            onClick={handleAddShelfFrom3D}
                                            style={hovered === 'add' ? { ...popupWideButtonStyle, background: '#2980b9' } : popupWideButtonStyle}
                                            onMouseEnter={() => setHovered('add')}
                                            onMouseLeave={() => setHovered(null)}
                                        >선반추가</button>
                                        <button
                                            onClick={() => setIsMoving(true)}
                                            style={hovered === 'move' ? { ...popupWideButtonStyle, background: '#2980b9' } : popupWideButtonStyle}
                                            onMouseEnter={() => setHovered('move')}
                                            onMouseLeave={() => setHovered(null)}>위치이동</button>
                                    </>
                                )}
                            </div>
                        </Html>
                    )}
                </Canvas>
            </div>

            <div style={{ padding: '20px', background: '#eee', height: '30vh', overflowY: 'auto' }}>
                <h3>선반 데이터</h3>
                <table border={1} style={{ borderCollapse: 'collapse', width: '100%' }}>
                    <thead>
                        <tr>
                            <th>선반</th>
                            {panelPieces.map((p, index) => <th key={p.id}>{index + 1}번 칸 ({p.type})</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {shelfRows.map((row, rowIndex) => (
                            <tr key={row.id}>
                                <td>
                                    {row.name}
                                    <button onClick={() => handleDeleteShelfRow(rowIndex)} style={{ marginLeft: '10px', color: 'red', border: '1px solid red', background: 'white', borderRadius: '50%', width: '20px', height: '20px', cursor: 'pointer' }}>X</button>
                                </td>
                                {panelPieces.map(p => {
                                    const meterValue = shelfMatrix[p.id]?.[rowIndex];
                                    const displayValue = meterValue !== null && meterValue !== undefined ? Math.round(meterValue * 1000) : '';
                                    return (
                                        <td key={p.id}>
                                            <input
                                                type="number"
                                                step="1"
                                                value={displayValue}
                                                onChange={(e) => handleMatrixChange(p.id, rowIndex, e.target.value)}
                                                style={{ width: '100px' }}
                                            />
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colSpan={panelPieces.length + 1}>
                                <button onClick={handleAddShelfRow} style={{ padding: '5px 10px', border: '1px solid #ccc', borderRadius: '4px', background: '#f0f0f0', cursor: 'pointer' }}>+ 선반 행 추가</button>
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
};

export default App;
