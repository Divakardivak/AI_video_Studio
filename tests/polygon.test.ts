import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  castSchema,
  compileEpisode,
  viewport,
  type SceneContext,
} from "@creatorflow/shared";
import { compilePolygon, polygonEngine } from "@creatorflow/animation-2d";
import rig from "../packages/animation-2d/src/rig.json";
import { rigHash } from "../packages/animation-2d/src/motion";
import episode from "../episodes/phase-1/lantern-relay/scene-plan.json";
import cast from "../episodes/phase-1/lantern-relay/cast.json";

const engines = new Map([[polygonEngine.id, polygonEngine]]);
const plan = episode.scenes[0]!.payload;
const ctx: SceneContext = {
  cast: castSchema.parse(cast),
  viewport: viewport.parse(episode.viewport),
  duration: 232,
};
const fixture = () => compilePolygon(plan, ctx);

describe("polygon scene plans", () => {
  it("pins cast geometry and palette across scenes and subtracts transition overlap", () => {
    const compiled = compileEpisode(episode, cast, engines);
    expect(compiled.duration).toBe(300);
    expect(compiled.scenes.map(({ start }) => start)).toEqual([0, 224]);
    expect(compiled.scenes.map(({ compiled }) => compiled.assetIds)).toEqual([
      ["relay-ridge", "courier@1", "prism", "relay-signal"],
      ["relay-ridge", "courier@1", "prism", "relay-signal"],
    ]);
    const artwork = readFileSync(
      new URL("../packages/animation-2d/src/character.tsx", import.meta.url),
      "utf8",
    ).replace(/\r\n/g, "\n");
    expect(
      createHash("sha256")
        .update(JSON.stringify(rig))
        .update("\0")
        .update(artwork)
        .digest("hex"),
    ).toBe(rigHash);
    const tail = compilePolygon(episode.scenes[1]!.payload, {
      ...ctx,
      duration: 76,
    }).evaluate(0);
    const head = fixture().evaluate(224);
    expect(tail.actors[0]!.rig).toEqual(head.actors[0]!.rig);
    expect(tail.actors[0]!.root).toEqual(head.actors[0]!.root);
    expect(tail.props).toEqual(head.props);
    expect(tail.camera).toEqual(head.camera);
  });

  it("rejects non-data instructions, unknown references and inline identity overrides", () => {
    expect(() =>
      compilePolygon({ ...plan, script: "alert(1)" }, ctx),
    ).toThrow();
    expect(() =>
      compilePolygon(
        { ...plan, environment: "https://invalid.example/world.svg" },
        ctx,
      ),
    ).toThrow();
    expect(() =>
      compilePolygon(
        { ...plan, actors: [{ ...plan.actors[0], scale: 99 }] },
        ctx,
      ),
    ).toThrow();
    expect(() =>
      compilePolygon(
        { ...plan, actors: [{ ...plan.actors[0], id: "new-courier" }] },
        ctx,
      ),
    ).toThrow(/Unpinned/);
    expect(() =>
      compilePolygon(plan, {
        ...ctx,
        cast: {
          version: 1,
          characters: [
            { ...ctx.cast.characters[0]!, assetHash: "0".repeat(64) },
          ],
        },
      }),
    ).toThrow(/Unpinned/);
  });

  it("rejects unordered cue frames, contested props and unreachable placements", () => {
    const actor = plan.actors[0]!;
    const interaction = plan.interactions[0]!;
    expect(() =>
      compilePolygon(
        {
          ...plan,
          actors: [{ ...actor, path: [actor.path[0], actor.path[0]] }],
        },
        ctx,
      ),
    ).toThrow(/ordered/);
    expect(() =>
      compilePolygon(
        {
          ...plan,
          interactions: [interaction, { ...interaction, reach: 106 }],
        },
        ctx,
      ),
    ).toThrow(/overlapping/);
    expect(() =>
      compilePolygon(
        {
          ...plan,
          actors: [
            { ...actor, path: [{ frame: 0, value: { x: 130, y: 715 } }] },
          ],
        },
        ctx,
      ),
    ).toThrow(/reach/);
    expect(() =>
      compilePolygon(
        {
          ...plan,
          camera: [
            { frame: 0, value: { x: 0, y: 0, zoom: 1.2, follow: "missing" } },
          ],
        },
        ctx,
      ),
    ).toThrow(/follow actor/);
  });

  it("rejects overlaps that would create three concurrent scenes", () => {
    const episodeWithTripleOverlap = {
      ...episode,
      scenes: [
        episode.scenes[0],
        { ...episode.scenes[1]!, overlapIn: 50 },
        { ...episode.scenes[1]!, id: "third-scene", overlapIn: 35 },
      ],
    };
    expect(() =>
      compileEpisode(episodeWithTripleOverlap, cast, engines),
    ).toThrow(/transition overlap/);
  });
});

describe("frame evaluation", () => {
  it("moves the world-space root and articulation with a fixed camera", () => {
    const { evaluate } = fixture();
    const first = evaluate(30);
    const later = evaluate(72);
    expect(later.camera).toEqual(first.camera);
    expect(later.actors[0]!.root.x - first.actors[0]!.root.x).toBeGreaterThan(
      80,
    );
    expect(later.actors[0]!.stride).not.toEqual(first.actors[0]!.stride);
    expect(evaluate(160).actors[0]!.fast).toBe(true);
    expect(evaluate(100).actors[0]!.expression).toBe("surprised");
  });

  it("preserves the prop transform at grip and release and can seek deterministically", () => {
    const { evaluate } = fixture();
    const state = (frame: number) => evaluate(frame);
    expect(state(122).props[0]!.position).toEqual(
      state(123).props[0]!.position,
    );
    expect(state(137).actors[0]!.hand).toEqual(state(137).props[0]!.position);
    expect(state(137).props[0]!.position).not.toEqual(
      state(123).props[0]!.position,
    );
    expect(state(203).props[0]!.position).toEqual(
      state(204).props[0]!.position,
    );
    expect(state(203).actors[0]!.hand).toEqual(state(203).props[0]!.position);
    expect(state(210).diagrams[0]!.progress).toBeGreaterThan(0);
    const sought = state(137);
    expect(state(180).camera.zoom).toBeGreaterThan(1);
    expect(state(137)).toEqual(sought);
  });

  it("points and tracks an actor while keeping camera bounds", () => {
    const actor = plan.actors[0]!;
    const { evaluate } = compilePolygon(
      {
        ...plan,
        camera: [
          { frame: 0, value: { x: 0, y: 0, zoom: 1.2, follow: "milo" } },
        ],
        actors: [
          {
            ...actor,
            actions: [{ kind: "point", start: 0, end: 17 }, ...actor.actions],
          },
        ],
      },
      ctx,
    );
    expect(evaluate(9).actors[0]!.hand.y).toBeLessThan(
      evaluate(0).actors[0]!.hand.y,
    );
    expect(evaluate(14).camera.x).toBeCloseTo(54);
    expect(evaluate(130).camera.x).toBe(2);
  });
});
