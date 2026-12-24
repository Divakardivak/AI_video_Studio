import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { HARDWARE_PROFILE } from "../core/config.js";
import { validateStoryboard } from "../core/storyboard.js";
import { LightingRig } from "../core/lighting.jsx";
import { CinematicCamera } from "../core/camera.jsx";
import { ReferencePlane } from "../core/referencePlane.jsx";
import { Sheep, getSheepWorldPosition } from "../components/characters/Sheep.jsx";
import { Elephant } from "../components/characters/Elephant.jsx";
import { Monkey } from "../components/characters/Monkey.jsx";
import { Birds } from "../components/characters/Birds.jsx";
import { Farmer } from "../components/characters/Farmer.jsx";
import { Tractor } from "../components/props/Tractor.jsx";
import { Farmland } from "../components/environments/Farmland.jsx";
import { Forest } from "../components/environments/Forest.jsx";
import { Grass } from "../components/environments/Grass.jsx";
import { River } from "../components/environments/River.jsx";
import { Trees } from "../components/environments/Trees.jsx";
import { House } from "../components/environments/House.jsx";
import { Subtitles } from "../overlays/Subtitles.jsx";
import { SceneAudio } from "../overlays/SceneAudio.jsx";

function renderEntity(ent, frame, fps) {
  const common = {
    frame,
    fps,
    position: ent.position,
    rotationY: ent.rotationY ?? 0,
    scale: ent.scale ?? 1,
    actions: ent.actions ?? null,
    speaking: ent.speaking ?? false,
    modelUrl: ent.modelUrl ?? null,
    seed: ent.seed ?? 1,
  };
  switch (ent.type) {
    case "sheep":
      return (
        <Sheep
          {...common}
          path={ent.path ?? null}
          woolColor={ent.woolColor ?? "#F4EFE2"}
          faceColor={ent.faceColor ?? "#3A3533"}
          hasBell={ent.hasBell ?? false}
        />
      );
    case "elephant":
      return <Elephant {...common} color={ent.color ?? "#7E90A6"} />;
    case "monkey":
      return <Monkey {...common} furColor={ent.furColor ?? "#8B5734"} />;
    case "birds":
      return <Birds frame={frame} fps={fps} count={ent.count ?? 5} center={ent.center ?? [0, 5, -4]} radius={ent.radius ?? 7} />;
    case "farmer":
      return <Farmer {...common} shirtColor={ent.shirtColor ?? "#2E86AB"} turbanColor={ent.turbanColor ?? "#E6A93C"} />;
    case "tractor":
      return <Tractor frame={frame} fps={fps} position={ent.position} rotationY={ent.rotationY ?? 0} scale={ent.scale ?? 1} speed={ent.speed ?? 0} bodyColor={ent.bodyColor ?? "#D63A2E"} modelUrl={ent.modelUrl ?? null} />;
    case "house":
      return <House frame={frame} fps={fps} position={ent.position} rotationY={ent.rotationY ?? 0} scale={ent.scale ?? 1} modelUrl={ent.modelUrl ?? null} />;
    case "trees":
      return <Trees frame={frame} fps={fps} count={ent.count ?? 18} areaRadius={ent.areaRadius ?? 20} minRadius={ent.minRadius ?? 8} />;
    case "grass":
      return <Grass frame={frame} fps={fps} count={ent.count ?? 420} flowerCount={ent.flowerCount ?? 36} />;
    case "river":
      return <River frame={frame} fps={fps} position={ent.position ?? [0, 0.025, -8.5]} rotationY={ent.rotationY ?? 0} />;
    case "reference":
      return <ReferencePlane src={ent.src} position={ent.position ?? [0, 3, -12]} width={ent.width ?? 10} height={ent.height ?? 5.625} />;
    default:
      return null;
  }
}

function SceneView({ scene, fps }) {
  const localFrame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const followEnt = scene.camera?.followId
    ? (scene.entities || []).find((e) => e.id === scene.camera.followId)
    : null;
  const followTarget = followEnt
    ? followEnt.type === "sheep"
      ? getSheepWorldPosition({ ...followEnt, frame: localFrame, fps })
      : followEnt.position
    : null;

  return (
    <AbsoluteFill style={{ background: "#DCEFF9" }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={HARDWARE_PROFILE.dpr}
        shadows="percentage"
        camera={{ fov: scene.camera?.fov ?? 38, near: 0.1, far: 160 }}
        gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
      >
        <LightingRig
          mood={scene.lighting ?? "morning"}
          frame={localFrame}
          shadowMapSize={HARDWARE_PROFILE.shadowMapSize}
        />
        <CinematicCamera
          frame={localFrame}
          fps={fps}
          durationInFrames={scene.durationInFrames}
          {...(scene.camera || {})}
          followTarget={followTarget ?? scene.camera?.targetFrom}
        />
        {scene.environment === "forest" ? (
          <Forest frame={localFrame} fps={fps} includeRiver={scene.includeRiver !== false} />
        ) : (
          <Farmland frame={localFrame} fps={fps} showCrops={scene.showCrops !== false} showFence={scene.showFence !== false} />
        )}
        {(scene.entities || []).map((ent, idx) => (
          <React.Fragment key={ent.id || idx}>{renderEntity(ent, localFrame, fps)}</React.Fragment>
        ))}
      </ThreeCanvas>

      <SceneAudio audio={scene.audio ?? null} fps={fps} durationInFrames={scene.durationInFrames} />
      <Subtitles frame={localFrame} fps={fps} captions={scene.captions ?? []} mode={scene.captionMode ?? "bilingual"} />
    </AbsoluteFill>
  );
}

// Universal data-driven Storyboard JSON player (supports single-scene OR multi-scene render!).
export function StoryboardPlayer({ storyboard, sceneIndex = null }) {
  const compiled = validateStoryboard(storyboard);
  const { fps } = compiled;

  if (sceneIndex !== null && sceneIndex !== undefined) {
    const shot = compiled.scenes[sceneIndex];
    if (!shot) throw new Error(`Invalid sceneIndex: ${sceneIndex}`);
    return <SceneView scene={shot} fps={fps} />;
  }

  return (
    <AbsoluteFill>
      {compiled.scenes.map((shot) => (
        <Sequence
          key={shot.id}
          from={shot.startFrame}
          durationInFrames={shot.durationInFrames}
          name={shot.title || shot.id}
        >
          <SceneView scene={shot} fps={fps} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
