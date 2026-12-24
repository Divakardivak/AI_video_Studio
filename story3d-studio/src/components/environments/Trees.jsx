import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { getWindSway, seededRandom } from "../../core/animation.js";
import { mats } from "../../core/materials.js";

// Instanced low-poly trees for RTX 3050 (4GB VRAM) — single draw call per mesh layer!
export function Trees({
  frame = 0,
  fps = 24,
  count = 18,
  positions = null,
  areaRadius = 18,
  minRadius = 7.5,
  style = "mixed", // "round" | "pine" | "mixed"
}) {
  const timeSec = frame / fps;
  const trunkRef = useRef();
  const crownRef = useRef();
  const topCrownRef = useRef();

  const items = useMemo(() => {
    if (positions && positions.length) {
      return positions.map((p, i) => ({
        x: p[0],
        y: p[1] ?? 0,
        z: p[2],
        s: p[3] ?? (0.85 + seededRandom(i * 11 + 3) * 0.55),
        kind: style === "mixed" ? (i % 2 === 0 ? "round" : "pine") : style,
      }));
    }
    const list = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + seededRandom(i * 7 + 1) * 0.5;
      const r = minRadius + seededRandom(i * 7 + 2) * (areaRadius - minRadius);
      list.push({
        x: Math.cos(a) * r,
        y: 0,
        z: Math.sin(a) * r - 3.0,
        s: 0.8 + seededRandom(i * 7 + 3) * 0.65,
        kind: style === "mixed" ? (i % 2 === 0 ? "round" : "pine") : style,
      });
    }
    return list;
  }, [count, positions, areaRadius, minRadius, style]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const trunkMat = mats.bark();
  const leafMat = mats.lowPoly("#3E8E3A", 0.88);
  const leafTopMat = mats.lowPoly("#57AE47", 0.86);

  useLayoutEffect(() => {
    if (!trunkRef.current || !crownRef.current || !topCrownRef.current) return;
    items.forEach((t, i) => {
      const sway = getWindSway(timeSec, t.x, t.z, 0.055);
      // Trunk (sunk 0.15m into ground so zero floating trunks on slope edges)
      dummy.position.set(t.x, t.y + 0.9 * t.s, t.z);
      dummy.rotation.set(0, i * 0.7, sway * 0.25);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.updateMatrix();
      trunkRef.current.setMatrixAt(i, dummy.matrix);

      // Main canopy
      dummy.position.set(t.x + sway * 0.8, t.y + 2.45 * t.s, t.z);
      dummy.rotation.set(sway * 0.4, i * 1.1, sway * 0.7);
      dummy.scale.set(t.s * (t.kind === "pine" ? 0.95 : 1.15), t.s * (t.kind === "pine" ? 1.2 : 0.95), t.s * 1.05);
      dummy.updateMatrix();
      crownRef.current.setMatrixAt(i, dummy.matrix);

      // Upper crown puff
      dummy.position.set(t.x + sway * 1.3, t.y + 3.4 * t.s, t.z);
      dummy.rotation.set(sway * 0.5, i * 0.9, sway * 0.85);
      dummy.scale.set(t.s * 0.72, t.s * 0.78, t.s * 0.72);
      dummy.updateMatrix();
      topCrownRef.current.setMatrixAt(i, dummy.matrix);
    });
    trunkRef.current.instanceMatrix.needsUpdate = true;
    crownRef.current.instanceMatrix.needsUpdate = true;
    topCrownRef.current.instanceMatrix.needsUpdate = true;
  }, [items, timeSec, dummy]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, items.length]} castShadow receiveShadow material={trunkMat}>
        <cylinderGeometry args={[0.18, 0.28, 2.2, 6]} />
      </instancedMesh>
      <instancedMesh ref={crownRef} args={[undefined, undefined, items.length]} castShadow receiveShadow material={leafMat}>
        <dodecahedronGeometry args={[1.15, 0]} />
      </instancedMesh>
      <instancedMesh ref={topCrownRef} args={[undefined, undefined, items.length]} castShadow material={leafTopMat}>
        <dodecahedronGeometry args={[0.95, 0]} />
      </instancedMesh>
    </group>
  );
}
