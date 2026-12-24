import React from "react";
import {
  getBlinkScale,
  getEatingPose,
  getHeadLookPose,
  getJumpPose,
  getRunCycle,
  getTalkPose,
  getWalkCycle,
  lerp,
  pathHeading,
  sampleAction,
  samplePath,
} from "../../core/animation.js";
import { mats } from "../../core/materials.js";
import { ModelAsset } from "../../core/modelLoader.jsx";

// Reusable procedural low-poly Sheep (white OR black sheep, optional GLB override).
// Ground contact sits exactly at y = 0.
export function Sheep({
  frame = 0,
  fps = 24,
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  woolColor = "#F4EFE2",
  faceColor = "#3B3735",
  earInnerColor = "#D89A94",
  hasBell = false,
  actions = null,
  path = null,
  speaking = false,
  modelUrl = null,
  seed = 1,
}) {
  const timeSec = frame / fps;
  const active = sampleAction(actions, timeSec, "idle");

  // Compute root position & heading
  let rootPos = position;
  let rootYaw = rotationY;
  if (path && path.length >= 2) {
    const moveAct = (actions || []).find((a) => a.type === "walk" || a.type === "run");
    const moveStart = moveAct?.start ?? 0;
    const moveEnd = moveAct?.end ?? (moveStart + 4);
    const moveT = (timeSec - moveStart) / Math.max(0.001, moveEnd - moveStart);
    const clampedT = Math.max(0, Math.min(1, moveT));
    rootPos = samplePath(path, clampedT);
    rootYaw = pathHeading(path, clampedT);
  }

  // Animation states
  let bobY = Math.sin(timeSec * 2.1 + seed) * 0.015;
  let bodyPitch = 0;
  let bodyRoll = 0;
  let scaleY = 1;
  let scaleXZ = 1;
  let legFL = 0, legFR = 0, legBL = 0, legBR = 0;
  let neckPitch = 0, headPitch = 0, headYaw = 0, headRoll = 0;
  let jawOpen = 0;
  let tailWag = Math.sin(timeSec * 6.5 + seed) * 0.14;

  if (active.type === "walk") {
    const w = getWalkCycle(timeSec, active.params.speed ?? 1.55);
    bobY = w.bob;
    bodyRoll = w.sway;
    legFL = w.frontLeft;
    legFR = w.frontRight;
    legBL = w.backLeft;
    legBR = w.backRight;
    headPitch = Math.sin(w.phase * 2) * 0.06;
    headYaw = Math.sin(timeSec * 0.9 + seed) * 0.12;
  } else if (active.type === "run") {
    const r = getRunCycle(timeSec, active.params.speed ?? 2.9);
    bobY = r.bob;
    bodyPitch = Math.sin(r.phase) * 0.1;
    legFL = r.frontLeft;
    legFR = r.frontRight;
    legBL = r.backLeft;
    legBR = r.backRight;
    headPitch = -0.1 + Math.sin(r.phase) * 0.08;
    tailWag = Math.sin(timeSec * 14) * 0.35;
  } else if (active.type === "jump") {
    const j = getJumpPose(active.localTime, active.duration, active.params.height ?? 0.9);
    bobY = j.y;
    scaleY = j.scaleY;
    scaleXZ = j.scaleXZ;
    legFL = -j.legTuck;
    legFR = -j.legTuck;
    legBL = j.legTuck;
    legBR = j.legTuck;
    tailWag = Math.sin(timeSec * 16) * 0.4;
  } else if (active.type === "eat") {
    const e = getEatingPose(active.localTime, active.duration);
    neckPitch = e.neckPitch;
    headPitch = e.headPitch;
    headYaw = e.headYaw;
    jawOpen = e.jawOpen;
    bodyPitch = e.bodyPitch;
    tailWag = Math.sin(timeSec * 8.5) * 0.25;
  } else if (active.type === "look" || active.type === "head") {
    const h = getHeadLookPose(active.localTime, active.params.mode ?? "curious");
    headPitch = h.pitch;
    headYaw = h.yaw;
    headRoll = h.roll;
  } else if (active.type === "idle") {
    const look = getHeadLookPose(timeSec + seed, "curious");
    headYaw = look.yaw * 0.4;
    headPitch = look.pitch * 0.4;
  }

  // Layer talking jaw/nod cleanly on top of any action
  const isSpeaking = speaking || active.type === "talk";
  if (isSpeaking) {
    const t = getTalkPose(timeSec, true, active.params.intensity ?? 1.0);
    jawOpen = Math.max(jawOpen, t.jawOpen);
    headPitch += t.headNod;
  }

  const blink = getBlinkScale(frame, fps, seed);
  const woolMat = mats.wool(woolColor);
  const faceMat = mats.solid(faceColor, 0.72);
  const hoofMat = mats.solid("#232120", 0.65);
  const earInnerMat = mats.solid(earInnerColor, 0.8);
  const eyeWhiteMat = mats.solid("#FFFFFF", 0.2);
  const pupilMat = mats.solid("#141418", 0.15);

  const earFlop = Math.sin(timeSec * 3.1 + seed) * 0.06;

  const procedural = (
    <group
      position={[rootPos[0], rootPos[1] + bobY, rootPos[2]]}
      rotation={[0, rootYaw, 0]}
      scale={[scale * scaleXZ, scale * scaleY, scale * scaleXZ]}
    >
      {/* Body assembly */}
      <group position={[0, 0.72, 0]} rotation={[bodyPitch, 0, bodyRoll]}>
        {/* Fluffy wool body cluster (smooth low-poly puff silhouettes) */}
        <mesh castShadow receiveShadow material={woolMat} scale={[1.0, 0.92, 1.32]}>
          <sphereGeometry args={[0.43, 14, 10]} />
        </mesh>
        <mesh castShadow receiveShadow material={woolMat} position={[0, 0.1, 0.24]} scale={[0.92, 0.88, 0.92]}>
          <sphereGeometry args={[0.32, 12, 9]} />
        </mesh>
        <mesh castShadow receiveShadow material={woolMat} position={[0, 0.08, -0.24]} scale={[0.92, 0.88, 0.9]}>
          <sphereGeometry args={[0.31, 12, 9]} />
        </mesh>
        <mesh castShadow receiveShadow material={woolMat} position={[0.24, 0.02, 0]} scale={[0.75, 0.82, 1.05]}>
          <sphereGeometry args={[0.27, 12, 9]} />
        </mesh>
        <mesh castShadow receiveShadow material={woolMat} position={[-0.24, 0.02, 0]} scale={[0.75, 0.82, 1.05]}>
          <sphereGeometry args={[0.27, 12, 9]} />
        </mesh>

        {/* Tail */}
        <group position={[0, 0.05, -0.52]} rotation={[0.45, tailWag, 0]}>
          <mesh castShadow material={woolMat} position={[0, -0.06, -0.06]}>
            <dodecahedronGeometry args={[0.13, 0]} />
          </mesh>
        </group>

        {/* Neck & articulated head */}
        <group position={[0, 0.14, 0.44]} rotation={[neckPitch, 0, 0]}>
          {/* Neck cylinder */}
          <mesh castShadow material={woolMat} position={[0, 0.14, 0.1]} rotation={[0.45, 0, 0]}>
            <cylinderGeometry args={[0.15, 0.19, 0.38, 7]} />
          </mesh>

          {/* Fluffy neck & optional red collar + golden bell (wraps snugly around neck!) */}
          {hasBell && (
            <group position={[0, 0.16, 0.14]} rotation={[Math.PI / 2 + 0.45, 0, 0]}>
              <mesh material={mats.solid("#D92E2E", 0.5)}>
                <torusGeometry args={[0.165, 0.028, 10, 20]} />
              </mesh>
              <mesh
                position={[0, 0.16, 0.05]}
                rotation={[0, 0, Math.sin(timeSec * 8) * 0.16]}
                material={mats.solid("#FFD43B", 0.25, 0.78)}
              >
                <sphereGeometry args={[0.058, 12, 10]} />
              </mesh>
            </group>
          )}

          {/* Head */}
          <group position={[0, 0.28, 0.22]} rotation={[headPitch, headYaw, headRoll]}>
            {/* Skull */}
            <mesh castShadow receiveShadow material={faceMat} scale={[0.92, 0.88, 1.16]}>
              <dodecahedronGeometry args={[0.2, 1]} />
            </mesh>
            {/* Fluffy wool crown tuft */}
            <mesh castShadow material={woolMat} position={[0, 0.17, -0.03]} scale={[1.1, 0.72, 1.0]}>
              <icosahedronGeometry args={[0.17, 0]} />
            </mesh>
            <mesh castShadow material={woolMat} position={[0.08, 0.15, 0.05]} scale={[0.8, 0.6, 0.7]}>
              <icosahedronGeometry args={[0.1, 0]} />
            </mesh>

            {/* Snout / nose */}
            <mesh castShadow material={faceMat} position={[0, -0.05, 0.21]} scale={[0.78, 0.68, 0.85]}>
              <sphereGeometry args={[0.11, 10, 8]} />
            </mesh>
            <mesh material={mats.solid("#E49D9A", 0.65)} position={[0, -0.02, 0.3]}>
              <sphereGeometry args={[0.028, 8, 6]} />
            </mesh>

            {/* Articulated lower jaw (for eating grass & talking) */}
            <group position={[0, -0.1, 0.1]} rotation={[jawOpen, 0, 0]}>
              <mesh material={faceMat} position={[0, -0.02, 0.09]} scale={[0.68, 0.36, 0.72]}>
                <boxGeometry args={[0.16, 0.12, 0.2]} />
              </mesh>
              <mesh material={mats.solid("#C96D6D", 0.7)} position={[0, 0.01, 0.11]} scale={[0.5, 0.2, 0.5]}>
                <boxGeometry args={[0.12, 0.06, 0.14]} />
              </mesh>
            </group>

            {/* Left & Right Ears */}
            <group position={[0.18, 0.06, -0.02]} rotation={[0.15, 0.2, -0.45 + earFlop]}>
              <mesh castShadow material={faceMat} position={[0.1, 0, 0]} scale={[1.3, 0.42, 0.65]}>
                <sphereGeometry args={[0.11, 8, 6]} />
              </mesh>
              <mesh material={earInnerMat} position={[0.1, -0.02, 0.03]} scale={[1.0, 0.28, 0.45]}>
                <sphereGeometry args={[0.09, 8, 6]} />
              </mesh>
            </group>
            <group position={[-0.18, 0.06, -0.02]} rotation={[0.15, -0.2, 0.45 - earFlop]}>
              <mesh castShadow material={faceMat} position={[-0.1, 0, 0]} scale={[1.3, 0.42, 0.65]}>
                <sphereGeometry args={[0.11, 8, 6]} />
              </mesh>
              <mesh material={earInnerMat} position={[-0.1, -0.02, 0.03]} scale={[1.0, 0.28, 0.45]}>
                <sphereGeometry args={[0.09, 8, 6]} />
              </mesh>
            </group>

            {/* Blinking Eyes */}
            {[-1, 1].map((side) => (
              <group key={side} position={[side * 0.1, 0.04, 0.16]} scale={[1, blink, 1]}>
                <mesh material={eyeWhiteMat}>
                  <sphereGeometry args={[0.046, 10, 8]} />
                </mesh>
                <mesh material={pupilMat} position={[side * 0.008, 0, 0.032]}>
                  <sphereGeometry args={[0.026, 8, 6]} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      </group>

      {/* 4 Articulated Legs (hip pivot at y = 0.50 -> bottom of hoof at y = 0.00) */}
      {[
        { pos: [0.18, 0.5, 0.28], rot: legFL },
        { pos: [-0.18, 0.5, 0.28], rot: legFR },
        { pos: [0.18, 0.5, -0.26], rot: legBL },
        { pos: [-0.18, 0.5, -0.26], rot: legBR },
      ].map((leg, i) => (
        <group key={i} position={leg.pos} rotation={[leg.rot, 0, 0]}>
          {/* Upper fluffy leg cap */}
          <mesh castShadow material={woolMat} position={[0, -0.08, 0]}>
            <cylinderGeometry args={[0.088, 0.068, 0.18, 7]} />
          </mesh>
          {/* Lower leg */}
          <mesh castShadow material={faceMat} position={[0, -0.28, 0]}>
            <cylinderGeometry args={[0.055, 0.048, 0.34, 7]} />
          </mesh>
          {/* Hoof */}
          <mesh castShadow material={hoofMat} position={[0, -0.46, 0.015]}>
            <cylinderGeometry args={[0.052, 0.058, 0.08, 7]} />
          </mesh>
        </group>
      ))}
    </group>
  );

  // Use optional GLB model when provided, otherwise procedural low-poly rig
  if (modelUrl) {
    return (
      <ModelAsset
        url={modelUrl}
        position={[rootPos[0], rootPos[1] + bobY, rootPos[2]]}
        rotation={[0, rootYaw, 0]}
        scale={scale}
        fallback={procedural}
      />
    );
  }
  return procedural;
}

// Helper exported for camera follow tracking in storyboard scenes
export function getSheepWorldPosition({ position = [0, 0, 0], path = null, actions = null, frame = 0, fps = 24 }) {
  if (!path || path.length < 2) return position;
  const timeSec = frame / fps;
  const moveAct = (actions || []).find((a) => a.type === "walk" || a.type === "run");
  const start = moveAct?.start ?? 0;
  const end = moveAct?.end ?? (start + 4);
  const t = Math.max(0, Math.min(1, (timeSec - start) / Math.max(0.001, end - start)));
  return samplePath(path, t);
}


