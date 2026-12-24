import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { HARDWARE_PROFILE } from "../core/config.js";
import { LightingRig } from "../core/lighting.jsx";
import { CinematicCamera } from "../core/camera.jsx";
import { Sheep } from "../components/characters/Sheep.jsx";
import { Elephant } from "../components/characters/Elephant.jsx";
import { Monkey } from "../components/characters/Monkey.jsx";
import { Birds } from "../components/characters/Birds.jsx";
import { Farmer } from "../components/characters/Farmer.jsx";
import { Tractor } from "../components/props/Tractor.jsx";
import { Farmland } from "../components/environments/Farmland.jsx";
import { Grass } from "../components/environments/Grass.jsx";
import { River } from "../components/environments/River.jsx";
import { Trees } from "../components/environments/Trees.jsx";
import { House } from "../components/environments/House.jsx";

// Showcase proving all 12 reusable 3D component types working together in one scene.
export function ShowcaseScene() {
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();

  return (
    <AbsoluteFill style={{ background: "#DCEFF9" }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={HARDWARE_PROFILE.dpr}
        shadows="percentage"
        camera={{ fov: 40, near: 0.1, far: 160, position: [0, 3.8, 12] }}
        gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
      >
        <LightingRig mood="golden" frame={frame} shadowMapSize={HARDWARE_PROFILE.shadowMapSize} />
        <CinematicCamera
          frame={frame}
          fps={fps}
          durationInFrames={durationInFrames}
          mode="orbit"
          orbitRadius={11.5}
          orbitHeight={3.4}
          orbitStartAngle={-0.45}
          orbitEndAngle={0.55}
          targetFrom={[0, 1.1, -1]}
          fov={40}
        />

        <Farmland frame={frame} fps={fps} showCrops showFence showHills />
        <Grass frame={frame} fps={fps} count={360} flowerCount={30} areaWidth={24} areaDepth={18} />
        <River frame={frame} fps={fps} position={[0, 0.025, -8.5]} />
        <Trees frame={frame} fps={fps} count={18} areaRadius={22} minRadius={9.5} />
        <House frame={frame} fps={fps} position={[6.8, 0, -10.5]} rotationY={-0.4} />
        <Birds frame={frame} fps={fps} count={6} center={[0, 5.2, -3.5]} radius={8.0} />

        {/* All 5 character rigs + agricultural machinery */}
        <Sheep
          frame={frame}
          fps={fps}
          position={[-0.6, 0, 1.4]}
          woolColor="#2E2E33"
          faceColor="#1E1E22"
          hasBell
          actions={[{ type: "jump", start: 1.5, end: 2.7, height: 0.85 }, { type: "look", start: 2.7, end: 6 }]}
        />
        <Farmer
          frame={frame}
          fps={fps}
          position={[1.5, 0, 1.0]}
          rotationY={-0.55}
          actions={[{ type: "wave", start: 0, end: 6 }]}
          speaking
        />
        <Elephant frame={frame} fps={fps} position={[-4.2, 0, -1.6]} rotationY={0.6} actions={[{ type: "talk", start: 0, end: 6 }]} />
        <Monkey frame={frame} fps={fps} position={[3.6, 0, -0.4]} rotationY={-0.65} actions={[{ type: "wave", start: 0, end: 6 }]} />
        <Tractor frame={frame} fps={fps} position={[-6.5, 0, 2.8]} rotationY={Math.PI / 2} speed={0.85} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
}
