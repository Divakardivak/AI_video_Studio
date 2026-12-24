import React from "react";
import { Composition, registerRoot } from "remotion";
import { StoryWonderWorld, type StoryProps } from "./StoryVideo";
import timeline from "./timeline.json";

const props = timeline as StoryProps;

const Root: React.FC = () => {
  return (
    <Composition
      id="StoryWonderWorld"
      component={StoryWonderWorld}
      durationInFrames={props.totalFrames}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={props}
    />
  );
};

registerRoot(Root);
