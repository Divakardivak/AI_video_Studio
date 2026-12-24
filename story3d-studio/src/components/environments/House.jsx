import React from "react";
import { mats } from "../../core/materials.js";
import { ModelAsset } from "../../core/modelLoader.jsx";

// Reusable cozy village House / farmhouse (tiled pitched roof, door, windows, chimney smoke).
export function House({
  frame = 0,
  fps = 24,
  position = [6.5, 0, -9.5],
  rotationY = -0.35,
  scale = 1,
  wallColor = "#F2E2C4",
  modelUrl = null,
}) {
  const timeSec = frame / fps;
  const wallMat = mats.lowPoly(wallColor, 0.88);
  const roofMat = mats.roof();
  const woodMat = mats.bark();
  const winMat = mats.solid("#8DD3F2", 0.2, 0.15);

  const procedural = (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Stone foundation */}
      <mesh position={[0, 0.16, 0]} receiveShadow material={mats.lowPoly("#8B8E8A", 0.92)}>
        <boxGeometry args={[4.4, 0.32, 3.6]} />
      </mesh>
      {/* Main walls */}
      <mesh position={[0, 1.55, 0]} castShadow receiveShadow material={wallMat}>
        <boxGeometry args={[4.1, 2.5, 3.3]} />
      </mesh>
      {/* Pitched tiled roof */}
      <mesh position={[0, 3.65, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow material={roofMat}>
        <coneGeometry args={[3.45, 2.1, 4]} />
      </mesh>
      {/* Door */}
      <mesh position={[0, 1.0, 1.67]} material={woodMat}>
        <boxGeometry args={[0.92, 1.7, 0.08]} />
      </mesh>
      <mesh position={[0.3, 1.0, 1.74]} material={mats.solid("#FFD43B", 0.3, 0.6)}>
        <sphereGeometry args={[0.055, 8, 6]} />
      </mesh>
      {/* Windows */}
      {[-1.25, 1.25].map((wx) => (
        <group key={wx} position={[wx, 1.62, 1.67]}>
          <mesh material={woodMat}>
            <boxGeometry args={[0.88, 0.84, 0.08]} />
          </mesh>
          <mesh position={[0, 0, 0.04]} material={winMat}>
            <boxGeometry args={[0.72, 0.68, 0.04]} />
          </mesh>
        </group>
      ))}
      {/* Chimney + soft drifting smoke puffs */}
      <mesh position={[1.15, 3.9, -0.55]} castShadow material={mats.lowPoly("#9E4B39", 0.9)}>
        <boxGeometry args={[0.52, 1.25, 0.52]} />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const p = (timeSec * 0.42 + i * 0.25) % 1;
        return (
          <mesh
            key={i}
            position={[1.15 + Math.sin(p * 4 + i) * 0.25, 4.75 + p * 1.9, -0.55]}
            scale={0.18 + p * 0.35}
          >
            <icosahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={(1 - p) * 0.5} />
          </mesh>
        );
      })}
    </group>
  );

  return modelUrl ? (
    <ModelAsset url={modelUrl} position={position} rotation={[0, rotationY, 0]} scale={scale} fallback={procedural} />
  ) : (
    procedural
  );
}
