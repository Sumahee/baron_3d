import React from 'react';

// 밀리미터를 R3F 단위(미터)로 변환하는 헬퍼 함수
const mmToUnit = (mm: number) => mm / 1000;

interface PostBarProps extends React.ComponentProps<'mesh'> {
    height: number; // 2300 또는 2050 (mm)
    position: [number, number, number]; // [x, y, z]
}

const POST_BAR_THICKNESS = mmToUnit(40); // 40mm
const POST_BAR_WIDTH = mmToUnit(100);   // 100mm

const PostBar: React.FC<PostBarProps> = ({ height, position, ...props }) => {
    const unitHeight = mmToUnit(height);
    
    // 포스트바의 피벗(pivot)을 바닥(Y=0)에 맞추기 위해 Y 위치를 조정합니다.
    const adjustedY = position[1] + unitHeight / 2;

    return (
        <mesh position={[position[0], adjustedY, position[2]]} {...props}>
            <boxGeometry args={[POST_BAR_THICKNESS, unitHeight, POST_BAR_WIDTH]} />
            <meshLambertMaterial color="#333333" /> 
        </mesh>
    );
};

export default PostBar;