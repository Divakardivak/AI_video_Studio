import React, { useMemo } from "react";
import * as THREE from "three";
import { getWaterTexture } from "../../core/textures.js";

// Procedural flowing river ribbon with scrolling ripple texture & grassy banks.
export function River({
  frame = 0,
  fps = 24,
  position = [0, 0.025, -8.5],
  rotationY = 0,
  width = 3.2,
  length = 46,
  flowSpeed = 0.25,
}) {
  const timeSec = frame / fps;
  const mat = useMemo(() => {
    const tex = getWaterTexture(2, 8).clone();
    tex.needsUpdate = true;
    return new THREE.MeshStandardMaterial({
      map: tex,
      color: "#4AC0F0",
      roughness: 0.16,
      metalness: 0.22,
      transparent: true,
      opacity: 0.9,
    });
  }, []);

  // Deterministic UV scrolling synced to frame
  mat.map.offset.y = -(timeSec * flowSpeed) % 1;
  mat.map.offset.x = Math.sin(timeSec * 0.7) * 0.04;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Water surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mat}>
        <planeGeometry args={[width, length, 8, 24]} />
      </mesh>
      {/* Pebbly sandy bank strips */}
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[s * (width * 0.5 + 0.35), -0.005, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[0.85, length]} />
          <meshStandardMaterial color="#BFA377" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}
