import React from "react";
import { useTexture } from "@react-three/drei";
import { staticFile } from "remotion";

// Displays a supplied AI-generated image inside 3D space (visual reference card or backdrop billboard).
export function ReferencePlane({
  src,
  position = [0, 3, -12],
  rotation = [0, 0, 0],
  width = 10,
  height = 5.625,
  opacity = 1,
}) {
  const resolved = src.startsWith("http") ? src : staticFile(src);
  const texture = useTexture(resolved);
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
}
