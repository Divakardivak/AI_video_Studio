import { Composition, Folder, registerRoot } from "remotion";
import "@fontsource/noto-sans-tamil/tamil-400.css";
import "@fontsource/noto-sans-tamil/tamil-600.css";
import { UniversalVideoComposition } from "./composition";
import { prepareProduction } from "./render-input";
import { lanternRelay } from "./fixture";
import { studioGallery } from "./gallery";

function Root() {
  return (
    <>
      <Composition
        id="Episode"
        component={UniversalVideoComposition}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={lanternRelay}
        calculateMetadata={({ props }) => {
          const { episode } = prepareProduction(props);
          return { durationInFrames: episode.duration, ...episode.viewport };
        }}
      />
      <Folder name="Phase-3-Library">
        {studioGallery.map(({ id, input }) => {
          const { episode } = prepareProduction(input);
          return (
            <Composition
              key={id}
              id={id}
              component={UniversalVideoComposition}
              {...episode.viewport}
              durationInFrames={episode.duration}
              defaultProps={input}
            />
          );
        })}
      </Folder>
    </>
  );
}

registerRoot(Root);
