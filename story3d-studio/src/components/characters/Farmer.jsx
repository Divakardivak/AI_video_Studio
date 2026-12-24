import React from "react";
import {
  getBlinkScale,
  getInteractionPose,
  getTalkPose,
  getWalkCycle,
  sampleAction,
} from "../../core/animation.js";
import { mats } from "../../core/materials.js";
import { ModelAsset } from "../../core/modelLoader.jsx";

// Reusable procedural low-poly Farmer character (turban/hat, shirt, dhoti, blink, talk, wave, pet, walk).
export function Farmer({
  frame = 0,
  fps = 24,
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  shirtColor = "#2E86AB",
  dhotiColor = "#F2EFE8",
  turbanColor = "#E6A93C",
  skinColor = "#C6865D",
  actions = null,
  speaking = false,
  modelUrl = null,
  seed = 5,
}) {
  const timeSec = frame / fps;
  const active = sampleAction(actions, timeSec, "idle");
  const isMoving = active.type === "walk" || active.type === "run";
  const w = isMoving
    ? getWalkCycle(timeSec, active.type === "run" ? 2.6 : 1.45)
    : { bob: 0, frontLeft: 0, frontRight: 0, leftArm: 0, rightArm: 0 };
  const interact = active.type === "wave" || active.type === "interact" || active.type === "pet"
    ? getInteractionPose(active.localTime, active.type === "pet" ? "pet" : "wave")
    : null;
  const talk = getTalkPose(timeSec, speaking || active.type === "talk", 1.0);
  const blink = getBlinkScale(frame, fps, seed);

  const skinMat = mats.solid(skinColor, 0.72);
  const shirtMat = mats.lowPoly(shirtColor, 0.85);
  const dhotiMat = mats.lowPoly(dhotiColor, 0.9);
  const turbanMat = mats.lowPoly(turbanColor, 0.86);

  const procedural = (
    <group
      position={[position[0], position[1] + w.bob, position[2]]}
      rotation={[interact?.lean ?? 0, rotationY, 0]}
      scale={scale}
    >
      {/* Legs / Dhoti */}
      <mesh castShadow receiveShadow material={dhotiMat} position={[0, 0.56, 0]}>
        <cylinderGeometry args={[0.24, 0.29, 0.62, 8]} />
      </mesh>
      {[
        { x: 0.11, r: w.frontLeft },
        { x: -0.11, r: w.frontRight },
      ].map((l, i) => (
        <group key={i} position={[l.x, 0.34, 0]} rotation={[l.r * 0.7, 0, 0]}>
          <mesh castShadow material={skinMat} position={[0, -0.16, 0]}>
            <cylinderGeometry args={[0.068, 0.06, 0.32, 7]} />
          </mesh>
          <mesh material={mats.solid("#523624", 0.75)} position={[0, -0.32, 0.04]}>
            <boxGeometry args={[0.11, 0.06, 0.18]} />
          </mesh>
        </group>
      ))}
      {/* Torso */}
      <mesh castShadow material={shirtMat} position={[0, 1.12, 0]}>
        <cylinderGeometry args={[0.25, 0.23, 0.6, 8]} />
      </mesh>
      {/* Head + Turban */}
      <group position={[0, 1.62, 0]} rotation={[talk.headNod, Math.sin(timeSec * 0.9 + seed) * 0.16, 0]}>
        <mesh castShadow material={skinMat}>
          <dodecahedronGeometry args={[0.22, 1]} />
        </mesh>
        {/* Turban / Village head wrap */}
        <mesh castShadow material={turbanMat} position={[0, 0.14, -0.01]} rotation={[0.08, 0, 0]}>
          <torusGeometry args={[0.18, 0.085, 8, 14]} />
        </mesh>
        <mesh castShadow material={turbanMat} position={[0, 0.2, -0.02]}>
          <sphereGeometry args={[0.16, 10, 8]} />
        </mesh>
        {/* Mustache */}
        <mesh material={mats.solid("#2B2320", 0.8)} position={[0, -0.06, 0.2]} scale={[1.6, 0.35, 0.5]}>
          <boxGeometry args={[0.09, 0.08, 0.06]} />
        </mesh>
        {/* Articulated jaw */}
        <mesh material={mats.solid("#8E4D3E", 0.75)} position={[0, -0.11 - talk.jawOpen * 0.08, 0.19]} scale={[0.9, 0.4 + talk.jawOpen * 1.4, 0.5]}>
          <boxGeometry args={[0.09, 0.06, 0.06]} />
        </mesh>
        {/* Blinking Eyes */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.075, 0.03, 0.19]} scale={[1, blink, 1]}>
            <mesh material={mats.solid("#FFFFFF", 0.2)}>
              <sphereGeometry args={[0.032, 8, 6]} />
            </mesh>
            <mesh material={mats.solid("#141418", 0.15)} position={[0, 0, 0.02]}>
              <sphereGeometry args={[0.017, 6, 6]} />
            </mesh>
          </group>
        ))}
      </group>
      {/* Right arm (supports wave / pet interaction) */}
      <group
        position={[0.31, 1.35, 0]}
        rotation={[
          interact ? -interact.rightArmRaise : w.rightArm,
          0,
          interact ? interact.rightArmWave : -0.1,
        ]}
      >
        <mesh castShadow material={shirtMat} position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.072, 0.065, 0.28, 7]} />
        </mesh>
        <mesh castShadow material={skinMat} position={[0, -0.38, 0]}>
          <cylinderGeometry args={[0.058, 0.052, 0.28, 7]} />
        </mesh>
      </group>
      {/* Left arm */}
      <group position={[-0.31, 1.35, 0]} rotation={[w.leftArm, 0, 0.1]}>
        <mesh castShadow material={shirtMat} position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.072, 0.065, 0.28, 7]} />
        </mesh>
        <mesh castShadow material={skinMat} position={[0, -0.38, 0]}>
          <cylinderGeometry args={[0.058, 0.052, 0.28, 7]} />
        </mesh>
      </group>
    </group>
  );

  return modelUrl ? (
    <ModelAsset url={modelUrl} position={position} rotation={[0, rotationY, 0]} scale={scale} fallback={procedural} />
  ) : (
    procedural
  );
}
