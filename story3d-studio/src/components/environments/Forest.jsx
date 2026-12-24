import React from "react";
import { seededRandom } from "../../core/animation.js";
import { mats } from "../../core/materials.js";
import { Trees } from "./Trees.jsx";
import { Grass } from "./Grass.jsx";
import { River } from "./River.jsx";

// Reusable layered Forest environment combining instanced trees, rocks, bushes, grass & stream.
export function Forest({
  frame = 0,
  fps = 24,
  treeCount = 26,
  includeRiver = true,
}) {
  const rockMat = mats.lowPoly("#7D8287", 0.92);
  const bushMat = mats.lowPoly("#3E7F34", 0.9);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.grass(14, 14)}>
        <planeGeometry args={[90, 90]} />
      </mesh>
      <Trees frame={frame} fps={fps} count={treeCount} areaRadius={22} minRadius={5.8} style="mixed" />
      <Grass frame={frame} fps={fps} count={320} flowerCount={22} areaWidth={20} areaDepth={16} />
      {includeRiver && <River frame={frame} fps={fps} position={[0, 0.025, -7.5]} rotationY={0.18} />}

      {/* Low-poly bushes & boulders */}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 + 0.3;
        const r = 4.8 + seededRandom(i * 5 + 1) * 7.5;
        const s = 0.45 + seededRandom(i * 5 + 2) * 0.45;
        return (
          <mesh
            key={`b-${i}`}
            position={[Math.cos(a) * r, s * 0.55, Math.sin(a) * r - 2]}
            scale={[s * 1.2, s * 0.85, s]}
            castShadow
            receiveShadow
            material={i % 3 === 0 ? rockMat : bushMat}
          >
            <dodecahedronGeometry args={[0.8, 0]} />
          </mesh>
        );
      })}
    </group>
  );
}
