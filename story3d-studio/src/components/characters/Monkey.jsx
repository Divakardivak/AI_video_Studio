import React from "react";
import {
  getBlinkScale,
  getInteractionPose,
  getJumpPose,
  getTalkPose,
  getWalkCycle,
  sampleAction,
} from "../../core/animation.js";
import { mats } from "../../core/materials.js";
import { ModelAsset } from "../../core/modelLoader.jsx";

// Reusable procedural low-poly Monkey (articulated arms, legs, curled tail, blink, wave, jump, talk).
export function Monkey({
  frame = 0,
  fps = 24,
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  furColor = "#8B5734",
  bellyColor = "#E6C197",
  actions = null,
  speaking = false,
  modelUrl = null,
  seed = 3,
}) {
  const timeSec = frame / fps;
  const active = sampleAction(actions, timeSec, "idle");
  const w = active.type === "walk" || active.type === "run"
    ? getWalkCycle(timeSec, active.type === "run" ? 3.2 : 1.9)
    : { bob: 0, frontLeft: 0, frontRight: 0, leftArm: 0, rightArm: 0 };
  const jump = active.type === "jump" ? getJumpPose(active.localTime, active.duration, 0.85) : { y: 0, scaleY: 1, scaleXZ: 1 };
  const interact = active.type === "wave" || active.type === "interact" ? getInteractionPose(active.localTime, "wave") : null;
  const talk = getTalkPose(timeSec, speaking || active.type === "talk", 1.0);
  const blink = getBlinkScale(frame, fps, seed);
  const furMat = mats.lowPoly(furColor, 0.85);
  const bellyMat = mats.lowPoly(bellyColor, 0.82);

  const procedural = (
    <group
      position={[position[0], position[1] + w.bob + jump.y, position[2]]}
      rotation={[0, rotationY, 0]}
      scale={[scale * jump.scaleXZ, scale * jump.scaleY, scale * jump.scaleXZ]}
    >
      {/* Torso */}
      <mesh castShadow material={furMat} position={[0, 0.68, 0]} scale={[0.88, 1.15, 0.72]}>
        <dodecahedronGeometry args={[0.28, 0]} />
      </mesh>
      <mesh material={bellyMat} position={[0, 0.66, 0.14]} scale={[0.72, 0.9, 0.4]}>
        <sphereGeometry args={[0.2, 8, 8]} />
      </mesh>
      {/* Head */}
      <group position={[0, 1.12, 0.04]} rotation={[talk.headNod, Math.sin(timeSec * 1.4 + seed) * 0.22, 0]}>
        <mesh castShadow material={furMat}>
          <dodecahedronGeometry args={[0.24, 0]} />
        </mesh>
        <mesh material={bellyMat} position={[0, -0.02, 0.16]} scale={[0.92, 0.78, 0.55]}>
          <sphereGeometry args={[0.17, 8, 8]} />
        </mesh>
        {/* Jaw */}
        <mesh material={bellyMat} position={[0, -0.11 - talk.jawOpen * 0.08, 0.2]} scale={[0.6, 0.35, 0.5]}>
          <boxGeometry args={[0.16, 0.1, 0.12]} />
        </mesh>
        {/* Ears */}
        {[-1, 1].map((s) => (
          <mesh key={s} castShadow material={furMat} position={[s * 0.25, 0.02, -0.02]}>
            <cylinderGeometry args={[0.085, 0.085, 0.04, 8]} />
          </mesh>
        ))}
        {/* Eyes */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.08, 0.04, 0.21]} scale={[1, blink, 1]}>
            <mesh material={mats.solid("#FFFFFF", 0.2)}>
              <sphereGeometry args={[0.042, 8, 6]} />
            </mesh>
            <mesh material={mats.solid("#141418", 0.15)} position={[0, 0, 0.028]}>
              <sphereGeometry args={[0.022, 8, 6]} />
            </mesh>
          </group>
        ))}
      </group>
      {/* Arms */}
      <group position={[0.26, 0.88, 0]} rotation={[interact ? -interact.rightArmRaise : w.rightArm, 0, interact ? interact.rightArmWave : -0.2]}>
        <mesh castShadow material={furMat} position={[0, -0.22, 0]}>
          <cylinderGeometry args={[0.06, 0.05, 0.44, 6]} />
        </mesh>
      </group>
      <group position={[-0.26, 0.88, 0]} rotation={[w.leftArm, 0, 0.2]}>
        <mesh castShadow material={furMat} position={[0, -0.22, 0]}>
          <cylinderGeometry args={[0.06, 0.05, 0.44, 6]} />
        </mesh>
      </group>
      {/* Legs */}
      {[
        { x: 0.12, r: w.frontLeft },
        { x: -0.12, r: w.frontRight },
      ].map((l, i) => (
        <group key={i} position={[l.x, 0.42, 0]} rotation={[l.r * 0.8, 0, 0]}>
          <mesh castShadow material={furMat} position={[0, -0.21, 0]}>
            <cylinderGeometry args={[0.068, 0.055, 0.42, 6]} />
          </mesh>
        </group>
      ))}
      {/* Curled swaying tail */}
      <group position={[0, 0.48, -0.2]} rotation={[0.4, Math.sin(timeSec * 3.6 + seed) * 0.35, 0]}>
        <mesh castShadow material={furMat} position={[0, 0.18, -0.22]} rotation={[1.1, 0, 0]}>
          <torusGeometry args={[0.22, 0.036, 6, 12, Math.PI * 1.4]} />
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
