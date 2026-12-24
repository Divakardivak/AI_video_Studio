import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { easeInOutCubic, lerp, samplePath } from "./animation.js";

// Deterministic frame-driven cinematic camera rig (no OrbitControls runtime drift).
export function CinematicCamera({
  frame,
  fps,
  durationInFrames,
  mode = "track",
  positionFrom = [5.5, 2.4, 6.2],
  positionTo = [2.6, 1.5, 4.1],
  targetFrom = [0, 0.7, 0],
  targetTo = [0, 0.65, 0],
  fov = 38,
  path = null,
  targetPath = null,
  followTarget = null,
  orbitRadius = 5.2,
  orbitHeight = 2.0,
  orbitStartAngle = 0.7,
  orbitEndAngle = 1.65,
  handheld = 0.03,
}) {
  const { camera } = useThree();
  const timeSec = frame / fps;
  const rawT = durationInFrames > 1 ? frame / (durationInFrames - 1) : 0;
  const t = easeInOutCubic(rawT);

  let pos = [0, 2, 6];
  let look = [0, 0.7, 0];

  if (mode === "orbit") {
    const center = followTarget ?? targetFrom;
    const angle = lerp(orbitStartAngle, orbitEndAngle, t);
    pos = [
      center[0] + Math.sin(angle) * orbitRadius,
      center[1] + orbitHeight + Math.sin(timeSec * 0.6) * 0.08,
      center[2] + Math.cos(angle) * orbitRadius,
    ];
    look = center;
  } else if (mode === "path" && path) {
    pos = samplePath(path, t);
    look = targetPath ? samplePath(targetPath, t) : (followTarget ?? targetFrom);
  } else if (mode === "follow" && followTarget) {
    pos = [
      followTarget[0] + lerp(positionFrom[0], positionTo[0], t),
      followTarget[1] + lerp(positionFrom[1], positionTo[1], t),
      followTarget[2] + lerp(positionFrom[2], positionTo[2], t),
    ];
    look = [
      followTarget[0] + lerp(targetFrom[0], targetTo[0], t),
      followTarget[1] + lerp(targetFrom[1], targetTo[1], t),
      followTarget[2] + lerp(targetFrom[2], targetTo[2], t),
    ];
  } else {
    pos = [
      lerp(positionFrom[0], positionTo[0], t),
      lerp(positionFrom[1], positionTo[1], t),
      lerp(positionFrom[2], positionTo[2], t),
    ];
    look = [
      lerp(targetFrom[0], targetTo[0], t),
      lerp(targetFrom[1], targetTo[1], t),
      lerp(targetFrom[2], targetTo[2], t),
    ];
  }

  // Subtle deterministic cinematic breathing drift
  const hx = Math.sin(timeSec * 1.15) * handheld;
  const hy = Math.cos(timeSec * 0.85) * handheld * 0.6;

  useEffect(() => {
    camera.position.set(pos[0] + hx, pos[1] + hy, pos[2]);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(look[0], look[1], look[2]);
    camera.updateMatrixWorld();
  });

  return null;
}
