import React from "react";
import { seededRandom } from "../../core/animation.js";
import { mats } from "../../core/materials.js";

// Reusable procedural low-poly Birds flock (deterministic flapping + circular gliding flight paths).
export function Birds({
  frame = 0,
  fps = 24,
  count = 5,
  center = [0, 4.8, -4],
  radius = 6.5,
  color = "#FFD84D",
  wingColor = "#F5A623",
}) {
  const timeSec = frame / fps;
  const bodyMat = mats.lowPoly(color, 0.65);
  const wingMat = mats.lowPoly(wingColor, 0.65);
  const beakMat = mats.lowPoly("#E86C2A", 0.6);

  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const s = seededRandom(i + 19);
        const speed = 0.24 + s * 0.16;
        const r = radius * (0.65 + s * 0.55);
        const angle = timeSec * speed * Math.PI * 2 + i * ((Math.PI * 2) / count);
        const x = center[0] + Math.cos(angle) * r;
        const z = center[2] + Math.sin(angle) * r * 0.7;
        const y = center[1] + (s - 0.5) * 1.8 + Math.sin(timeSec * 2.2 + i) * 0.35;
        const yaw = Math.atan2(-Math.sin(angle) * r, Math.cos(angle) * r * 0.7);
        const flap = Math.sin(timeSec * (9.5 + s * 3.0) + i * 1.7) * 0.68;

        return (
          <group key={i} position={[x, y, z]} rotation={[0, yaw, 0]} scale={0.75 + s * 0.45}>
            {/* Body */}
            <mesh material={bodyMat} scale={[0.9, 0.75, 1.5]}>
              <octahedronGeometry args={[0.16, 0]} />
            </mesh>
            {/* Beak */}
            <mesh material={beakMat} position={[0, 0.02, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.04, 0.11, 5]} />
            </mesh>
            {/* Left & Right flapping wings */}
            <group position={[0.1, 0.04, 0]} rotation={[0, 0, flap]}>
              <mesh material={wingMat} position={[0.18, 0, 0]} scale={[1.6, 0.15, 0.85]}>
                <boxGeometry args={[0.24, 0.1, 0.22]} />
              </mesh>
            </group>
            <group position={[-0.1, 0.04, 0]} rotation={[0, 0, -flap]}>
              <mesh material={wingMat} position={[-0.18, 0, 0]} scale={[1.6, 0.15, 0.85]}>
                <boxGeometry args={[0.24, 0.1, 0.22]} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}
