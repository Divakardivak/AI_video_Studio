import { expect, it } from "vitest";
import { compilePolygon } from "@creatorflow/animation-2d";
import { castSchema, episodeSchema } from "@creatorflow/shared";
import rawCast from "../episodes/phase-4/why-ice-floats/cast.json";
import rawPlan from "../episodes/phase-4/why-ice-floats/scene-plan.json";
import alignment from "../episodes/phase-4/why-ice-floats/alignment.json";

const cast = castSchema.parse(rawCast);
const plan = episodeSchema.parse(rawPlan);

function compile(id: string) {
  const shot = plan.scenes.find((scene) => scene.id === id)!;
  return compilePolygon(shot.payload, {
    cast,
    duration: shot.duration,
    viewport: plan.viewport,
  });
}

it("passes the released ice from Meena's hand to an independent drop track", () => {
  const { evaluate } = compile("drop-in-the-glass");
  const grip = evaluate(56);
  expect(grip.props[0]?.position).toEqual(grip.actors[0]?.hand);
  expect(evaluate(78).props[0]?.hidden).toBeUndefined();
  expect(evaluate(78).diagrams.map(({ asset }) => asset)).toEqual([
    "glass-empty",
  ]);
  expect(evaluate(79).props[0]?.hidden).toBe(true);
  expect(evaluate(79).diagrams.map(({ asset }) => asset)).toEqual([
    "glass-float",
  ]);
  expect(evaluate(121).camera).toEqual(evaluate(79).camera);
  expect(evaluate(121).diagrams[0]?.progress).toBeGreaterThan(
    evaluate(79).diagrams[0]!.progress,
  );
});

it("cues the force graphics to the actual aligned upward-force phrase", () => {
  const { evaluate } = compile("buoyancy-balance");
  const start = plan.scenes
    .slice(0, 3)
    .reduce((sum, shot) => sum + shot.duration, 0);
  const phrase = alignment.words.find(({ text }) => text === "மேல்நோக்கிய")!;
  const localFrame =
    Math.floor((phrase.startMs * plan.viewport.fps) / 1000) - start;
  expect(evaluate(localFrame - 1).diagrams.map(({ asset }) => asset)).toEqual([
    "buoyancy-glass",
  ]);
  expect(evaluate(localFrame).diagrams.map(({ asset }) => asset)).toEqual([
    "buoyancy-glass",
    "buoyancy-forces",
  ]);
});

it("rejects a prop cut that would hide the prop while it is held", () => {
  const shot = plan.scenes[0]!;
  const { scene } = compile(shot.id);
  scene.props[0]!.visibleUntil = 77;
  expect(() =>
    compilePolygon(scene, {
      cast,
      duration: shot.duration,
      viewport: plan.viewport,
    }),
  ).toThrow(/visibility ends before its release/);
});
