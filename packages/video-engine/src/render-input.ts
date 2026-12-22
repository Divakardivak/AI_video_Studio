import { z } from "zod";
import {
  captionModeSchema,
  captionSchema,
  compileEpisode,
  validateCaptions,
} from "@creatorflow/shared";
import { polygonEngine } from "@creatorflow/animation-2d";
import marma360 from "../../../brands/marma360/brand.json";
import pickpannu from "../../../brands/pickpannu/brand.json";

const brands = new Map([
  ["marma360", marma360],
  ["pickpannu", pickpannu],
]);
export const sceneEngines = new Map([[polygonEngine.id, polygonEngine]]);
export const renderSchema = z.strictObject({
  plan: z.unknown(),
  cast: z.unknown(),
  typography: z.strictObject({
    opening: z.string().max(80),
    closing: z.string().max(80),
  }),
  media: z
    .strictObject({
      audio: z.union([
        z.literal("mixed.wav"),
        z.string().regex(/^episodes\/[a-z][a-z0-9-]{0,47}\/[a-f0-9]{64}\.wav$/),
      ]),
      language: z.enum(["ta", "en"]),
      captionMode: captionModeSchema,
      captions: z.array(captionSchema).max(300),
      captionProfile: z.enum(["cinematic", "large", "plain"]).optional(),
      monitoringVolume: z.number().min(0).max(1).optional(),
      monitoringMuted: z.boolean().optional(),
    })
    .optional(),
});
export type RenderInput = z.infer<typeof renderSchema>;
export type ProductionData = ReturnType<typeof prepareProduction>;

export function prepareProduction(raw: unknown) {
  const { plan, cast, media, typography } = renderSchema.parse(raw);
  const episode = compileEpisode(plan, cast, sceneEngines);
  const brand = brands.get(episode.brand);
  if (!brand) throw new Error(`Unknown brand: ${episode.brand}`);
  if (media)
    validateCaptions(
      media.captions,
      (episode.duration / episode.viewport.fps) * 1000,
    );
  return { episode, brand, media, typography };
}
