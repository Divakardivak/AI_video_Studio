import type { ReactNode } from "react";
import { z } from "zod";
import { transitionSchema, visualSchema } from "./visual.ts";

export const identifier = z.string().regex(/^[a-z][a-z0-9-]{0,47}$/);
export const digest = z.string().regex(/^[a-f0-9]{64}$/);
export const frameNumber = z.number().int().min(0).max(10800);
export const point = z.strictObject({
  x: z.number().min(-1080).max(1620),
  y: z.number().min(-960).max(1920),
});
export type Point = z.infer<typeof point>;

export const appearanceSchema = z.strictObject({
  build: z.enum(["slender", "broad"]),
  face: z.enum(["oval", "angular", "round"]),
  hair: z.enum(["bun", "crop", "braid", "waves"]),
  skin: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  hairColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  top: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  lower: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  clothing: z.enum(["drape", "tunic", "workwear"]),
  accessory: z.enum(["none", "studs", "glasses", "scarf"]),
  height: z.number().min(0.88).max(1.15),
});
export type Appearance = z.infer<typeof appearanceSchema>;
export const castSchema = z.strictObject({
  version: z.literal(1),
  characters: z
    .array(
      z.strictObject({
        id: identifier,
        rig: identifier,
        rigVersion: z.number().int().positive(),
        assetHash: digest,
        appearance: appearanceSchema.optional(),
      }),
    )
    .min(1)
    .max(16),
});
export type Cast = z.infer<typeof castSchema>;
export const viewport = z.strictObject({
  width: z.number().int().min(240).max(1920),
  height: z.number().int().min(240).max(1920),
  fps: z.number().int().min(12).max(60),
});
export type Viewport = z.infer<typeof viewport>;

const sceneSchema = z.strictObject({
  id: identifier,
  label: z.string().trim().min(1).max(80).optional(),
  engine: identifier,
  duration: frameNumber.min(1),
  overlapIn: frameNumber.max(120),
  background: z.enum(["solid", "gradient"]),
  overlay: z.enum(["opening", "closing"]).optional(),
  payload: z.unknown(),
  transition: transitionSchema.optional(),
  components: z.array(visualSchema).max(20).optional(),
});

export const episodeSchema = z.strictObject({
  version: z.literal(1),
  id: identifier,
  brand: identifier,
  viewport,
  scenes: z.array(sceneSchema).min(1).max(60),
});

export interface SceneContext {
  cast: Cast;
  viewport: Viewport;
  duration: number;
}

export interface CompiledScene {
  assetIds: readonly string[];
  render: (frame: number, viewport: Viewport) => ReactNode;
}

export interface SceneEngine {
  id: string;
  compile: (input: unknown, context: SceneContext) => CompiledScene;
}

export function compileEpisode(
  input: unknown,
  castInput: unknown,
  engines: ReadonlyMap<string, SceneEngine>,
) {
  const episode = episodeSchema.parse(input);
  const cast = castSchema.parse(castInput);
  if (
    new Set(cast.characters.map(({ id }) => id)).size !== cast.characters.length
  ) {
    throw new Error("Cast manifest contains duplicate character IDs");
  }

  let duration = 0;
  let previousDuration = 0;
  let previousOverlap = 0;
  const ids = new Set<string>();
  const scenes = episode.scenes.map((scene) => {
    if (ids.has(scene.id)) throw new Error(`Duplicate scene ID: ${scene.id}`);
    ids.add(scene.id);
    if (
      scene.overlapIn >= scene.duration ||
      (scene.overlapIn > 0 &&
        scene.overlapIn + previousOverlap >= previousDuration)
    ) {
      throw new Error(`Invalid transition overlap: ${scene.id}`);
    }
    if (scene.components?.some(({ end }) => end >= scene.duration))
      throw new Error(`Component extends past scene ${scene.id}`);
    if (scene.transition && scene.overlapIn === 0)
      throw new Error(`Scene ${scene.id} transition needs overlap`);
    const engine = engines.get(scene.engine);
    if (!engine) throw new Error(`Unknown scene engine: ${scene.engine}`);
    const start = duration - scene.overlapIn;
    const compiled = engine.compile(scene.payload, {
      cast,
      viewport: episode.viewport,
      duration: scene.duration,
    });
    duration = start + scene.duration;
    previousDuration = scene.duration;
    previousOverlap = scene.overlapIn;
    return { ...scene, start, compiled };
  });
  if (duration > episode.viewport.fps * 180)
    throw new Error("Episode exceeds 180 seconds");
  return {
    id: episode.id,
    brand: episode.brand,
    viewport: episode.viewport,
    duration,
    scenes,
  };
}

export {
  activeCaption,
  captionLines,
  captionModeSchema,
  captionSchema,
  validateCaptions,
  wordSchema,
  writeSubtitles,
} from "./captions.ts";
export type { Caption, CaptionMode, Word } from "./captions.ts";

export {
  layers,
  transitionSchema,
  visualNames,
  visualSchema,
} from "./visual.ts";
export type {
  TransitionName,
  Visual,
  VisualBox,
  VisualName,
} from "./visual.ts";
