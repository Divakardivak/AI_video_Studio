// Validates and compiles Storyboard JSON into deterministic frame-indexed scenes.
import { HARDWARE_PROFILE } from "./config.js";

export function validateStoryboard(sb) {
  if (!sb || typeof sb !== "object") throw new Error("Storyboard JSON must be an object");
  if (!sb.id || typeof sb.id !== "string") throw new Error("Storyboard requires a string 'id'");
  if (!Array.isArray(sb.scenes) || sb.scenes.length === 0) {
    throw new Error("Storyboard requires a non-empty 'scenes' array");
  }
  const fps = sb.fps ?? HARDWARE_PROFILE.fps;
  const width = sb.width ?? HARDWARE_PROFILE.width;
  const height = sb.height ?? HARDWARE_PROFILE.height;

  const ids = new Set();
  let startFrame = 0;
  const scenes = sb.scenes.map((scene, idx) => {
    const id = scene.id || `scene-${String(idx + 1).padStart(2, "0")}`;
    if (ids.has(id)) throw new Error(`Duplicate scene id in storyboard: ${id}`);
    ids.add(id);
    const durationSec = Number(scene.durationSec ?? 5);
    if (!Number.isFinite(durationSec) || durationSec <= 0) {
      throw new Error(`Invalid durationSec in scene ${id}`);
    }
    const durationInFrames = Math.max(1, Math.round(durationSec * fps));
    const compiled = {
      ...scene,
      id,
      durationSec,
      startFrame,
      durationInFrames,
    };
    startFrame += durationInFrames;
    return compiled;
  });

  return {
    id: sb.id,
    title: sb.title || sb.id,
    width,
    height,
    fps,
    totalFrames: startFrame,
    totalDurationSec: startFrame / fps,
    music: sb.music ?? null,
    musicVolume: sb.musicVolume ?? 0.16,
    scenes,
  };
}
