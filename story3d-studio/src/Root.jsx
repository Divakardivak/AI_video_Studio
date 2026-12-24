import React from "react";
import { Composition, registerRoot } from "remotion";
import { SheepDemoScene } from "./scenes/SheepDemoScene.jsx";
import { ShowcaseScene } from "./scenes/ShowcaseScene.jsx";
import { StoryboardPlayer } from "./scenes/StoryboardPlayer.jsx";
import { validateStoryboard } from "./core/storyboard.js";
import sheepStoryboard from "../storyboards/sheep-demo-10s.json";
import villageStoryboard from "../storyboards/farm-village-full.json";

const sheepCompiled = validateStoryboard(sheepStoryboard);
const villageCompiled = validateStoryboard(villageStoryboard);

const Root = () => {
  return (
    <>
      {/* Primary 10-second 3D sheep demo (1280x720 @ 24 FPS = 240 frames) */}
      <Composition
        id="SheepDemo10s"
        component={SheepDemoScene}
        durationInFrames={240}
        fps={24}
        width={1280}
        height={720}
        defaultProps={{
          audio: sheepStoryboard.scenes[0].audio,
          captions: sheepStoryboard.scenes[0].captions,
          captionMode: "bilingual",
        }}
      />

      {/* Full showcase proving all 12 reusable 3D component types */}
      <Composition
        id="VillageShowcase3D"
        component={ShowcaseScene}
        durationInFrames={144}
        fps={24}
        width={1280}
        height={720}
      />

      {/* Universal Storyboard JSON player (used by persistent scene-by-scene CLI renderer) */}
      <Composition
        id="StoryboardPlayer"
        component={StoryboardPlayer}
        durationInFrames={sheepCompiled.totalFrames}
        fps={sheepCompiled.fps}
        width={sheepCompiled.width}
        height={sheepCompiled.height}
        defaultProps={{ storyboard: sheepStoryboard, sceneIndex: null }}
        calculateMetadata={({ props }) => {
          const c = validateStoryboard(props.storyboard);
          if (props.sceneIndex !== null && props.sceneIndex !== undefined) {
            const shot = c.scenes[props.sceneIndex];
            if (!shot) throw new Error(`Invalid sceneIndex: ${props.sceneIndex}`);
            return { durationInFrames: shot.durationInFrames, fps: c.fps, width: c.width, height: c.height };
          }
          return { durationInFrames: c.totalFrames, fps: c.fps, width: c.width, height: c.height };
        }}
      />

      <Composition
        id="FarmVillageMultiScene"
        component={StoryboardPlayer}
        durationInFrames={villageCompiled.totalFrames}
        fps={villageCompiled.fps}
        width={villageCompiled.width}
        height={villageCompiled.height}
        defaultProps={{ storyboard: villageStoryboard, sceneIndex: null }}
      />
    </>
  );
};

registerRoot(Root);
