import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { getWindSway, seededRandom } from "../../core/animation.js";
import { mats } from "../../core/materials.js";

// Instanced animated grass blades + tiny wildflowers (1 draw call each — ultra fast on RTX 3050!)
export function Grass({
  frame = 0,
  fps = 24,
  count = 420,
  flowerCount = 36,
  areaWidth = 22,
  areaDepth = 18,
  centerZ = -1.5,
}) {
  const timeSec = frame / fps;
  const bladeRef = useRef();
  const flowerRef = useRef();

  const blades = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const x = (seededRandom(i * 13 + 1) - 0.5) * areaWidth;
      const z = centerZ + (seededRandom(i * 13 + 2) - 0.5) * areaDepth;
      // Keep grass blades off the back river band (z < -6.2) and out of the plowed crop bed
      if (z < -6.2) continue;
      if (x > -10.5 && x < -3.0 && z > -6.0 && z < -1.0) continue;
      const h = 0.14 + seededRandom(i * 13 + 3) * 0.16;
      const w = 0.028 + seededRandom(i * 13 + 4) * 0.022;
      const yaw = seededRandom(i * 13 + 5) * Math.PI * 2;
      arr.push({ x, z, h, w, yaw });
    }
    return arr;
  }, [count, areaWidth, areaDepth, centerZ]);

  const flowers = useMemo(() => {
    const arr = [];
    const palette = ["#FFFFFF", "#FFE066", "#FF9EAA", "#9CE5FF"];
    for (let i = 0; i < flowerCount; i++) {
      const x = (seededRandom(i * 17 + 9) - 0.5) * (areaWidth * 0.72);
      const z = centerZ + (seededRandom(i * 17 + 10) - 0.5) * (areaDepth * 0.72);
      if (z < -6.2) continue;
      arr.push({
        x,
        z,
        s: 0.65 + seededRandom(i * 17 + 11) * 0.45,
        color: palette[i % palette.length],
      });
    }
    return arr;
  }, [flowerCount, areaWidth, areaDepth, centerZ]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const bladeMat = mats.lowPoly("#5EB83C", 0.9);
  const flowerMat = useMemo(
    () => new THREE.MeshStandardMaterial({ roughness: 0.65, metalness: 0.0, vertexColors: false }),
    [],
  );

  useLayoutEffect(() => {
    if (bladeRef.current) {
      blades.forEach((b, i) => {
        const sway = getWindSway(timeSec, b.x, b.z, 0.24);
        dummy.position.set(b.x, b.h * 0.45, b.z);
        dummy.rotation.set(sway * 0.45, b.yaw, sway);
        dummy.scale.set(b.w, b.h, b.w);
        dummy.updateMatrix();
        bladeRef.current.setMatrixAt(i, dummy.matrix);
      });
      bladeRef.current.instanceMatrix.needsUpdate = true;
    }
    if (flowerRef.current) {
      const c = new THREE.Color();
      flowers.forEach((f, i) => {
        const sway = getWindSway(timeSec, f.x, f.z, 0.14);
        dummy.position.set(f.x + sway * 0.08, 0.16 * f.s, f.z);
        dummy.rotation.set(sway * 0.5, i * 0.9, sway * 0.6);
        dummy.scale.set(f.s * 0.075, f.s * 0.04, f.s * 0.075);
        dummy.updateMatrix();
        flowerRef.current.setMatrixAt(i, dummy.matrix);
        c.set(f.color);
        flowerRef.current.setColorAt(i, c);
      });
      flowerRef.current.instanceMatrix.needsUpdate = true;
      if (flowerRef.current.instanceColor) flowerRef.current.instanceColor.needsUpdate = true;
    }
  }, [blades, flowers, timeSec, dummy]);

  return (
    <group>
      <instancedMesh ref={bladeRef} args={[undefined, undefined, blades.length]} receiveShadow material={bladeMat}>
        <coneGeometry args={[0.9, 1.0, 4]} />
      </instancedMesh>
      <instancedMesh ref={flowerRef} args={[undefined, undefined, flowers.length]} material={flowerMat}>
        <dodecahedronGeometry args={[1, 0]} />
      </instancedMesh>
    </group>
  );
}
