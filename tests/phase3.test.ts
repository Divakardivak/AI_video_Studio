import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  castSchema,
  episodeSchema,
  layers,
  visualNames,
  visualSchema,
} from "@creatorflow/shared";
import { compilePolygon } from "@creatorflow/animation-2d";
import { prepareProduction } from "../packages/video-engine/src/render-input";
import { transitionStyle } from "../packages/video-engine/src/visual-components";
import story from "../episodes/phase-3/clay-pot-cinematic/scene-plan.json";
import cast from "../episodes/phase-3/clay-pot-cinematic/cast.json";
import gallery from "../episodes/phase-3/visual-gallery/scene-plan.json";
import galleryCast from "../episodes/phase-3/visual-gallery/cast.json";
import motion from "../episodes/phase-3/character-motion/scene-plan.json";
import motionCast from "../episodes/phase-3/character-motion/cast.json";

const typography = { opening: "", closing: "" };
describe("Phase 3 reusable library", () => {
  it.each(visualNames)(
    "%s has a validated gallery fixture and rejects an invalid time span",
    (kind) => {
      const fixture = episodeSchema
        .parse(gallery)
        .scenes.flatMap((shot) => shot.components ?? [])
        .find((visual) => visual.kind === kind);
      expect(fixture).toBeDefined();
      expect(visualSchema.parse(fixture).kind).toBe(kind);
      expect(
        visualSchema.safeParse({ ...fixture, start: 8, end: 8 }).success,
      ).toBe(false);
      expect(layers[kind]).toBeGreaterThanOrEqual(1);
      expect(layers[kind]).toBeLessThanOrEqual(8);
    },
  );

  it("compiles the gallery and both configured brand variants", () => {
    const marma = prepareProduction({
      plan: gallery,
      cast: galleryCast,
      typography,
    });
    const pick = prepareProduction({
      plan: { ...gallery, brand: "pickpannu" },
      cast: galleryCast,
      typography,
    });
    expect(marma.episode.scenes).toHaveLength(25);
    expect(pick.brand.colors.primary).toBe("#B9FA60");
    expect(transitionStyle("SlideTransition", 0).transform).toContain("100%");
    expect(transitionStyle("Fade", 0).opacity).toBe(0);
    expect(transitionStyle("ZoomTransition", 1).transform).toBe("scale(1)");
    expect(transitionStyle("CrossDissolve", 1).opacity).toBe(1);
  });

  it("rejects remote assets, overflow, impossible cue times and invalid caption timing", () => {
    expect(
      visualSchema.safeParse({
        kind: "ImageBackground",
        start: 0,
        end: 20,
        media: ["https://not-registered"],
      }).success,
    ).toBe(false);
    expect(
      visualSchema.safeParse({
        kind: "HookText",
        start: 0,
        end: 20,
        text: "hook",
        box: { x: 85, y: 10, w: 30, h: 20 },
      }).success,
    ).toBe(false);
    expect(
      visualSchema.safeParse({
        kind: "KaraokeCaption",
        start: 0,
        end: 20,
        box: { x: 10, y: 75, w: 70, h: 12 },
        words: [{ text: "hello", from: 10, to: 9 }],
      }).success,
    ).toBe(false);
    const first = gallery.scenes[0]!;
    expect(() =>
      prepareProduction({
        plan: { ...gallery, scenes: [{ ...first, duration: 10 }] },
        cast: galleryCast,
        typography,
      }),
    ).toThrow(/extends past scene/);
  });

  it("keeps both human identities and deterministic seated, standing, running and turning poses", () => {
    const out = prepareProduction({
      plan: motion,
      cast: motionCast,
      typography,
    });
    expect(out.episode.scenes).toHaveLength(7);
    const context = {
      cast: castSchema.parse(motionCast),
      viewport: motion.viewport,
      duration: 124,
    };
    const sit = compilePolygon(
      motion.scenes.find(({ id }) => id === "interior-sit-stand")!.payload,
      context,
    );
    expect(sit.evaluate(60).actors[0]!.look!.seat).toBe(1);
    expect(sit.evaluate(119).actors[0]!.look!.seat).toBe(0);
    expect(sit.evaluate(60)).toEqual(sit.evaluate(60));
    const turn = compilePolygon(
      motion.scenes.find(({ id }) => id === "archive-turn")!.payload,
      { ...context, duration: 96 },
    );
    expect(turn.evaluate(18).actors[0]!.look!.direction).toBe(1);
    expect(turn.evaluate(49).actors[0]!.look!.direction).toBe(-1);
    const temple = out.episode.scenes.find(({ id }) => id === "temple-wave")!;
    const art = renderToStaticMarkup(
      temple.compiled.render(44, motion.viewport),
    );
    expect(art).toContain("Cinematic human meena");
    expect(art).toContain("Cinematic human arul");
    expect(art).toContain("#ce895f");
    expect(art).toContain("#ae6f52");
  });

  it("holds the cinematic cup continuously across grip, sip and release", () => {
    const prepared = prepareProduction({ plan: story, cast, typography });
    const raw = story.scenes.at(-1)!;
    const data = compilePolygon(raw.payload, {
      cast: castSchema.parse(cast),
      viewport: story.viewport,
      duration: raw.duration,
    });
    const move = data.scene.interactions[0]!;
    const prop = (frame: number) =>
      data.evaluate(frame).props.find(({ id }) => id === "cup")!;
    expect(prepared.episode.duration).toBe(963);
    expect(prop(move.grip - 1).position).toEqual(prop(move.grip).position);
    expect(prop(89).position).toEqual(data.evaluate(89).actors[0]!.hand);
    expect(prop(89).tilt).toBeLessThan(-20);
    expect(prop(move.release).position).toEqual(
      prop(move.release + 1).position,
    );
    expect(prepared.episode.scenes[0]!.compiled.assetIds).toContain(
      "cinematic-human@1",
    );
  });
});
