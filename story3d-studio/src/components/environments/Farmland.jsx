import React from "react";
import { mats } from "../../core/materials.js";

// Reusable procedural Farmland terrain: lush meadow, plowed crop plots, dirt path, wooden fence & rolling hills.
export function Farmland({
  showCrops = true,
  showFence = true,
  showHills = true,
  frame = 0,
  fps = 24,
}) {
  const timeSec = frame / fps;
  const grassMat = mats.grass(14, 14);
  const soilMat = mats.soil(5, 4);
  const woodMat = mats.bark();
  const pathMat = mats.lowPoly("#C7AA7C", 0.94);

  return (
    <group>
      {/* Main flat playable meadow ground at exact y = 0 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={grassMat}>
        <planeGeometry args={[90, 90]} />
      </mesh>

      {/* Subtle warm dirt footpath across the pasture */}
      <mesh position={[0, 0.012, 1.4]} rotation={[-Math.PI / 2, 0, 0.06]} receiveShadow material={pathMat}>
        <planeGeometry args={[28, 1.65]} />
      </mesh>

      {/* Plowed soil crop rows */}
      {showCrops && (
        <group position={[-6.8, 0.02, -3.5]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={soilMat}>
            <planeGeometry args={[6.8, 4.6]} />
          </mesh>
          {[-1.5, -0.5, 0.5, 1.5].map((rz, rowIdx) => (
            <group key={rowIdx} position={[0, 0, rz]}>
              {[-2.6, -1.7, -0.8, 0.1, 1.0, 1.9, 2.7].map((cx, colIdx) => {
                const sway = Math.sin(timeSec * 2.1 + cx * 0.6 + rz) * 0.06;
                return (
                  <mesh key={colIdx} position={[cx, 0.22, 0]} rotation={[0, 0, sway]} castShadow>
                    <coneGeometry args={[0.16, 0.44, 5]} />
                    <meshStandardMaterial color={rowIdx % 2 === 0 ? "#67BA43" : "#E0B93A"} flatShading roughness={0.85} />
                  </mesh>
                );
              })}
            </group>
          ))}
        </group>
      )}

      {/* Wooden rustic pasture fence along back edge */}
      {showFence && (
        <group position={[0, 0, -5.8]}>
          {Array.from({ length: 13 }, (_, i) => {
            const x = -12 + i * 2.0;
            return (
              <mesh key={i} position={[x, 0.48, 0]} castShadow receiveShadow material={woodMat}>
                <boxGeometry args={[0.14, 0.96, 0.14]} />
              </mesh>
            );
          })}
          {[0.35, 0.72].map((y) => (
            <mesh key={y} position={[0, y, 0]} castShadow material={woodMat}>
              <boxGeometry args={[24.2, 0.09, 0.07]} />
            </mesh>
          ))}
        </group>
      )}

      {/* Rolling green background hills */}
      {showHills &&
        [
          { pos: [-16, -2.5, -24], scale: [18, 7.5, 11], color: "#4D963C" },
          { pos: [6, -2.8, -28], scale: [22, 9.0, 13], color: "#468938" },
          { pos: [24, -2.2, -20], scale: [14, 6.2, 10], color: "#569F42" },
          { pos: [-26, -2.0, -14], scale: [12, 5.2, 10], color: "#4A8F3A" },
        ].map((h, i) => (
          <mesh key={i} position={h.pos} scale={h.scale} receiveShadow>
            <sphereGeometry args={[1, 16, 10]} />
            <meshStandardMaterial color={h.color} flatShading roughness={0.94} />
          </mesh>
        ))}
    </group>
  );
}
