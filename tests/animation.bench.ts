import { bench, describe } from "vitest";
import { compilePolygon } from "@creatorflow/animation-2d";
import { castSchema, viewport } from "@creatorflow/shared";
import relay from "../episodes/phase-1/lantern-relay/scene-plan.json";
import relayCast from "../episodes/phase-1/lantern-relay/cast.json";
import clay from "../episodes/phase-2/clay-pot-cooling/scene-plan.json";
import clayCast from "../episodes/phase-2/clay-pot-cooling/cast.json";
import cinematic from "../episodes/phase-3/clay-pot-cinematic/scene-plan.json";
import cinematicCast from "../episodes/phase-3/clay-pot-cinematic/cast.json";
import motion from "../episodes/phase-3/character-motion/scene-plan.json";
import motionCast from "../episodes/phase-3/character-motion/cast.json";

describe("Complete polygon frame evaluation without browser or encoding", () => {
  for (const [episode, castInput] of [
    [relay, relayCast],
    [clay, clayCast],
    [cinematic, cinematicCast],
    [motion, motionCast],
  ] as const) {
    const cast = castSchema.parse(castInput);
    const size = viewport.parse(episode.viewport);
    const scenes = episode.scenes.map(({ payload, duration }) => ({
      duration,
      evaluate: compilePolygon(payload, { cast, viewport: size, duration })
        .evaluate,
    }));
    bench(
      episode.id,
      () => {
        let checksum = 0;
        for (const { duration, evaluate } of scenes) {
          for (let frame = 0; frame < duration; frame++) {
            const state = evaluate(frame);
            checksum +=
              state.camera.zoom +
              state.actors.length +
              state.props.length +
              state.diagrams.length;
          }
        }
        if (!Number.isFinite(checksum))
          throw new Error("Frame evaluation produced invalid output");
      },
      { time: 1500, warmupTime: 500 },
    );
  }
});
