import { z } from "zod";
import { frameNumber, identifier, point } from "@creatorflow/shared";

const key = <T extends z.ZodType>(value: T) =>
  z.strictObject({ frame: frameNumber, value });
const track = <T extends z.ZodType>(value: T) =>
  z.array(key(value)).min(1).max(40);
const span = { start: frameNumber, end: frameNumber };
const action = z.strictObject({
  ...span,
  kind: z.enum([
    "idle",
    "walk",
    "run",
    "wave",
    "point",
    "sit",
    "stand",
    "turn",
  ]),
});
const cameraValue = z.strictObject({
  x: z.number().min(-360).max(360),
  y: z.number().min(-540).max(540),
  zoom: z.number().min(1).max(2.2),
  shot: z.enum(["wide", "medium", "close-up", "tracking", "detail"]).optional(),
  follow: identifier.optional(),
});

export const sceneSchema = z.strictObject({
  version: z.literal(1),
  environment: identifier,
  camera: track(cameraValue),
  actors: z
    .array(
      z.strictObject({
        id: identifier,
        path: track(point),
        facing: z.enum(["left", "right"]).optional(),
        posture: z.enum(["standing", "seated"]).optional(),
        expressions: track(
          z.enum(["neutral", "surprised", "concerned", "smile"]),
        ),
        actions: z.array(action).max(30),
      }),
    )
    .max(6),
  props: z
    .array(
      z.strictObject({
        id: identifier,
        asset: identifier,
        anchor: identifier,
        visibleUntil: frameNumber.optional(),
      }),
    )
    .max(10),
  interactions: z
    .array(
      z.strictObject({
        actor: identifier,
        prop: identifier,
        reach: frameNumber,
        grip: frameNumber,
        release: frameNumber,
        retract: frameNumber,
        carry: point,
        place: identifier,
        drink: z.strictObject(span).optional(),
      }),
    )
    .max(12),
  diagrams: z
    .array(
      z.strictObject({
        asset: identifier,
        anchor: identifier,
        ...span,
        visibleUntil: frameNumber.optional(),
      }),
    )
    .max(8),
});

export type ScenePlan = z.infer<typeof sceneSchema>;
export type Actor = ScenePlan["actors"][number];
export type Expression = Actor["expressions"][number]["value"];
export type Interaction = ScenePlan["interactions"][number];
