import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  activeCaption,
  captionLines,
  castSchema,
  validateCaptions,
  writeSubtitles,
} from "@creatorflow/shared";
import { compilePolygon } from "@creatorflow/animation-2d";
import { prepareProduction } from "../packages/video-engine/src/render-input";
import plan from "../episodes/phase-2/clay-pot-cooling/scene-plan.json";
import cast from "../episodes/phase-2/clay-pot-cooling/cast.json";
import rig from "../packages/animation-2d/src/human-rig.json";

describe("reusable Phase 2 scene inputs", () => {
  it("compiles a five-scene episode through the generic composition and pins the human artwork", () => {
    const data = prepareProduction({
      plan,
      cast,
      typography: { opening: "மண் பானை", closing: "ஆவியாதல்" },
    });
    expect(data.episode.scenes).toHaveLength(5);
    expect(data.brand.name).toBe("Marma360");
    const first = data.episode.scenes[0]!;
    const last = data.episode.scenes.at(-1)!;
    expect(first.compiled.assetIds).toContain("courtyard-human@1");
    expect(last.compiled.assetIds).toContain("courtyard-human@1");
    expect(
      renderToStaticMarkup(first.compiled.render(30, plan.viewport)),
    ).toContain("Human figure");
    expect(
      renderToStaticMarkup(last.compiled.render(70, plan.viewport)),
    ).not.toContain("Courier");
    expect(data.episode.duration / 30).toBeGreaterThanOrEqual(30);
    expect(data.episode.duration / 30).toBeLessThanOrEqual(45);
    const artwork = readFileSync(
      new URL("../packages/animation-2d/src/human.tsx", import.meta.url),
      "utf8",
    ).replace(/\r\n/g, "\n");
    expect(
      createHash("sha256")
        .update(JSON.stringify(rig))
        .update("\0")
        .update(artwork)
        .digest("hex"),
    ).toBe(cast.characters[0]!.assetHash);
  });

  it("lifts the cup on the same pinned hand in a camera-locked segment", () => {
    const scene = plan.scenes[0]!;
    const context = {
      cast: castSchema.parse(cast),
      viewport: plan.viewport,
      duration: scene.duration,
    };
    const { scene: payload, evaluate } = compilePolygon(scene.payload, context);
    const move = payload.interactions[0]!;
    const pre = evaluate(move.grip);
    const holding = evaluate(move.grip + 15);
    expect(pre.camera).toEqual(holding.camera);
    expect(holding.props[1]!.position.y).toBeLessThan(
      pre.props[1]!.position.y - 20,
    );
    expect(holding.props[1]!.position).toEqual(holding.actors[0]!.hand);
    expect(evaluate(move.release).props[1]!.position).toEqual(
      evaluate(move.release + 1).props[1]!.position,
    );
    expect(evaluate(move.grip + 15)).toEqual(holding);
  });
});

describe("timed caption formats and language modes", () => {
  const cue = {
    words: [
      { text: "வெயில்", startMs: 185, endMs: 555 },
      { text: "கொளுத்துது.", startMs: 610, endMs: 1140 },
    ],
    translation: "It’s scorching.",
  };
  it("honors actual gaps and both subtitle timestamp formats", () => {
    expect(activeCaption([cue], 184)).toBeUndefined();
    expect(activeCaption([cue], 905)).toEqual(cue);
    expect(activeCaption([cue], 1140)).toBeUndefined();
    expect(writeSubtitles([cue], "ta", "ta", "srt")).toBe(
      "1\n00:00:00,185 --> 00:00:01,140\nவெயில் கொளுத்துது.\n",
    );
    expect(writeSubtitles([cue], "bilingual", "ta", "vtt")).toBe(
      "WEBVTT\n\n00:00:00.185 --> 00:00:01.140\nவெயில் கொளுத்துது.\nIt’s scorching.\n",
    );
  });

  it("supports English narration with Tamil or bilingual display and rejects overlaps", () => {
    const english = {
      words: [{ text: "Hot.", startMs: 100, endMs: 420 }],
      translation: "வெயில்.",
    };
    expect(captionLines(english, "bilingual", "en")).toEqual([
      "வெயில்.",
      "Hot.",
    ]);
    expect(captionLines(english, "en", "en")).toEqual(["Hot."]);
    expect(() => validateCaptions([cue, english], 3000)).toThrow(
      /nonoverlapping/,
    );
    expect(() => validateCaptions([cue], 1100)).toThrow(/inside the narration/);
  });
});
