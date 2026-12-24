import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { HARDWARE_PROFILE } from "../core/config.js";
import { LightingRig } from "../core/lighting.jsx";
import { CinematicCamera } from "../core/camera.jsx";
import { Sheep, getSheepWorldPosition } from "../components/characters/Sheep.jsx";
import { Birds } from "../components/characters/Birds.jsx";
import { Farmland } from "../components/environments/Farmland.jsx";
import { Trees } from "../components/environments/Trees.jsx";
import { Grass } from "../components/environments/Grass.jsx";
import { River } from "../components/environments/River.jsx";
import { House } from "../components/environments/House.jsx";
import { Subtitles } from "../overlays/Subtitles.jsx";
import { SceneAudio } from "../overlays/SceneAudio.jsx";

// Primary 10-second 3D sheep demo (240 frames @ 24 FPS, 1280x720):
//   0.0s - 4.2s : Sheep walks steadily through lush green farmland
//   4.2s - 7.4s : Sheep lowers head and happily eats grass with nibbling jaw
//   7.4s - 10.0s: Sheep lifts head, blinks, and looks around curiously at the camera
const SHEEP_PATH = [
  [-2.8, 0, 1.7],
  [0.25, 0, 1.15],
];

const SHEEP_ACTIONS = [
  { type: "walk", start: 0.0, end: 4.2, speed: 1.55 },
  { type: "eat", start: 4.2, end: 7.4 },
  { type: "look", start: 7.4, end: 10.0, mode: "curious" },
];

export function SheepDemoScene({ audio = null, captions = [], captionMode = "bilingual" }) {
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();

  // Smooth cinematic camera arc: starts wide tracking walk -> pushes closer for eating -> gentle hero reveal
  return (
    <AbsoluteFill style={{ background: "#DCEFF9" }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={HARDWARE_PROFILE.dpr}
        shadows="percentage"
        camera={{ fov: 36, near: 0.1, far: 160, position: [-4.6, 2.2, 5.8] }}
        gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
      >
        <LightingRig mood="morning" frame={frame} shadowMapSize={HARDWARE_PROFILE.shadowMapSize} />

        <CinematicCamera
          frame={frame}
          fps={fps}
          durationInFrames={durationInFrames}
          mode="path"
          path={[
            [-4.6, 2.2, 6.2],
            [-1.2, 1.7, 5.0],
            [2.4, 1.35, 3.8],
            [3.2, 1.45, 3.6],
          ]}
          targetPath={[
            [-2.3, 0.85, 1.6],
            [-0.1, 0.72, 1.15],
            [0.35, 0.62, 1.1],
            [0.25, 0.82, 1.1],
          ]}
          fov={36}
          handheld={0.025}
        />

        {/* Hero procedural low-poly sheep */}
        <Sheep
          frame={frame}
          fps={fps}
          path={SHEEP_PATH}
          actions={SHEEP_ACTIONS}
          woolColor="#F6F2E7"
          faceColor="#3A3533"
          hasBell
          seed={1}
        />

        {/* Second companion sheep grazing quietly in background depth */}
        <Sheep
          frame={frame}
          fps={fps}
          position={[-3.4, 0, -2.6]}
          rotationY={0.9}
          scale={0.86}
          woolColor="#EDE7D8"
          faceColor="#463E3A"
          actions={[
            { type: "eat", start: 0, end: 5.5 },
            { type: "look", start: 5.5, end: 10, mode: "curious" },
          ]}
          seed={7}
        />

        {/* Lush green farmland environment */}
        <Farmland frame={frame} fps={fps} showCrops showFence showHills />
        <Grass frame={frame} fps={fps} count={560} flowerCount={48} areaWidth={24} areaDepth={16} centerZ={0.5} />
        <River frame={frame} fps={fps} position={[0, 0.025, -8.5]} rotationY={1.57} width={2.8} length={60} />
        <Trees frame={frame} fps={fps} count={18} areaRadius={21} minRadius={11.2} style="mixed" />
        <House frame={frame} fps={fps} position={[6.8, 0, -13.2]} rotationY={-0.42} scale={1.1} />
        <Birds frame={frame} fps={fps} count={5} center={[0.5, 4.9, -4.5]} radius={7.5} />
      </ThreeCanvas>

      {/* Optional audio & bilingual subtitles */}
      <SceneAudio audio={audio} fps={fps} durationInFrames={durationInFrames} />
      <Subtitles frame={frame} fps={fps} captions={captions} mode={captionMode} />

      {/* Subtle cinematic vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse at center, transparent 62%, rgba(16, 32, 18, 0.28) 100%)",
        }}
      />
    </AbsoluteFill>
  );
}
