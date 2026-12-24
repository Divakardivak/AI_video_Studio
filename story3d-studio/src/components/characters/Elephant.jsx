import React from "react";
import { getBlinkScale, getHeadLookPose, getTalkPose, getWalkCycle, sampleAction } from "../../core/animation.js";
import { mats } from "../../core/materials.js";
import { ModelAsset } from "../../core/modelLoader.jsx";

// Reusable procedural low-poly Elephant (articulated trunk, ears, legs, tail, blinking).
export function Elephant({
  frame = 0,
  fps = 24,
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  color = "#7E90A6",
  actions = null,
  speaking = false,
  modelUrl = null,
  seed = 2,
}) {
  const timeSec = frame / fps;
  const active = sampleAction(actions, timeSec, "idle");
  const isWalk = active.type === "walk" || active.type === "run";
  const w = isWalk ? getWalkCycle(timeSec, active.type === "run" ? 2.1 : 1.1) : { bob: 0, frontLeft: 0, frontRight: 0, backLeft: 0, backRight: 0 };
  const head = getHeadLookPose(timeSec + seed, "curious");
  const talk = getTalkPose(timeSec, speaking || active.type === "talk", 1.0);
  const blink = getBlinkScale(frame, fps, seed);
  const earFlap = Math.sin(timeSec * 2.4 + seed) * 0.16;
  const trunkSwing = Math.sin(timeSec * 2.2 + seed) * 0.22 + talk.jawOpen * 0.6;

  const skinMat = mats.lowPoly(color, 0.88);
  const innerEarMat = mats.lowPoly("#E0A0A4", 0.9);
  const tuskMat = mats.solid("#F7F3E6", 0.35);

  const procedural = (
    <group position={[position[0], position[1] + w.bob, position[2]]} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Torso */}
      <mesh castShadow receiveShadow material={skinMat} position={[0, 1.35, 0]} scale={[1.05, 0.95, 1.32]}>
        <dodecahedronGeometry args={[0.82, 0]} />
      </mesh>
      {/* Head */}
      <group position={[0, 1.68, 1.05]} rotation={[head.pitch * 0.5 + talk.headNod, head.yaw * 0.45, 0]}>
        <mesh castShadow material={skinMat}>
          <dodecahedronGeometry args={[0.56, 0]} />
        </mesh>
        {/* Ears */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.48, 0.08, -0.08]} rotation={[0, s * (0.28 + earFlap), 0]}>
            <mesh castShadow material={skinMat} position={[s * 0.24, 0, 0]} scale={[1.15, 1.35, 0.22]}>
              <dodecahedronGeometry args={[0.38, 0]} />
            </mesh>
            <mesh material={innerEarMat} position={[s * 0.22, -0.02, 0.05]} scale={[0.85, 1.0, 0.1]}>
              <dodecahedronGeometry args={[0.32, 0]} />
            </mesh>
          </group>
        ))}
        {/* Articulated 3-segment trunk */}
        <group position={[0, -0.1, 0.48]} rotation={[-0.25 + trunkSwing * 0.45, 0, 0]}>
          <mesh castShadow material={skinMat} position={[0, -0.22, 0.05]}>
            <cylinderGeometry args={[0.16, 0.13, 0.48, 7]} />
          </mesh>
          <group position={[0, -0.44, 0.05]} rotation={[0.2 + trunkSwing * 0.5, 0, 0]}>
            <mesh castShadow material={skinMat} position={[0, -0.2, 0]}>
              <cylinderGeometry args={[0.13, 0.1, 0.42, 7]} />
            </mesh>
            <group position={[0, -0.38, 0]} rotation={[-0.35 + trunkSwing * 0.5, 0, 0]}>
              <mesh castShadow material={skinMat} position={[0, -0.14, 0.02]}>
                <cylinderGeometry args={[0.1, 0.07, 0.3, 7]} />
              </mesh>
            </group>
          </group>
        </group>
        {/* Tusks */}
        {[-1, 1].map((s) => (
          <mesh key={s} castShadow material={tuskMat} position={[s * 0.22, -0.22, 0.48]} rotation={[0.9, 0, s * -0.15]}>
            <coneGeometry args={[0.055, 0.38, 6]} />
          </mesh>
        ))}
        {/* Blinking Eyes */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.26, 0.12, 0.46]} scale={[1, blink, 1]}>
            <mesh material={mats.solid("#FFFFFF", 0.25)}>
              <sphereGeometry args={[0.068, 8, 6]} />
            </mesh>
            <mesh material={mats.solid("#141418", 0.15)} position={[0, 0, 0.045]}>
              <sphereGeometry args={[0.036, 8, 6]} />
            </mesh>
          </group>
        ))}
      </group>
      {/* Tail */}
      <group position={[0, 1.32, -1.04]} rotation={[0.35, Math.sin(timeSec * 4 + seed) * 0.2, 0]}>
        <mesh material={skinMat} position={[0, -0.26, -0.05]}>
          <cylinderGeometry args={[0.04, 0.025, 0.52, 5]} />
        </mesh>
      </group>
      {/* 4 Legs */}
      {[
        { p: [0.42, 0.92, 0.52], r: w.frontLeft },
        { p: [-0.42, 0.92, 0.52], r: w.frontRight },
        { p: [0.42, 0.92, -0.52], r: w.backLeft },
        { p: [-0.42, 0.92, -0.52], r: w.backRight },
      ].map((l, i) => (
        <group key={i} position={l.p} rotation={[l.r * 0.65, 0, 0]}>
          <mesh castShadow material={skinMat} position={[0, -0.46, 0]}>
            <cylinderGeometry args={[0.21, 0.18, 0.92, 7]} />
          </mesh>
        </group>
      ))}
    </group>
  );

  return modelUrl ? (
    <ModelAsset url={modelUrl} position={position} rotation={[0, rotationY, 0]} scale={scale} fallback={procedural} />
  ) : (
    procedural
  );
}
