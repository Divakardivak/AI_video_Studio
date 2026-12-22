import { z } from "zod";
import "@fontsource/noto-sans-tamil/tamil-400.css";
import "@fontsource/noto-sans-tamil/tamil-600.css";
import { captionModeSchema } from "@creatorflow/shared";
import { UniversalVideoComposition } from "./composition";
import {
  prepareProduction,
  renderSchema,
  type RenderInput,
} from "./render-input";
import { studioGallery } from "./gallery";

const folders = [
  "Components",
  "Marma360",
  "PickPannu",
  "Legacy-Fixtures",
] as const;
const entrySchema = z.strictObject({
  id: z.string().regex(/^[a-zA-Z0-9-]+$/),
  episodeId: z.string(),
  title: z.string().trim().min(1).max(80),
  folder: z.enum(folders),
  input: renderSchema,
});
export const studioSettingsSchema = z.object({
  captionLanguage: captionModeSchema,
  showCaptions: z.boolean(),
  captionStyle: z.enum(["standard", "cinematic", "large", "plain"]),
  listeningVolume: z.number().min(0).max(1),
  muteAudio: z.boolean(),
});
type StudioSettings = z.infer<typeof studioSettingsSchema>;

export function withStudioSettings(
  input: RenderInput,
  raw: unknown,
): RenderInput {
  const settings = studioSettingsSchema.parse(raw);
  if (!input.media) return input;
  return {
    ...input,
    media: {
      ...input.media,
      captionMode: settings.showCaptions ? settings.captionLanguage : "off",
      captionProfile:
        settings.captionStyle === "standard"
          ? undefined
          : settings.captionStyle,
      monitoringMuted: settings.muteAudio,
      monitoringVolume: settings.listeningVolume,
    },
  };
}

export function prepareStudioCatalog(raw: unknown) {
  const entries = z.array(entrySchema).parse(raw);
  const pickpannu = studioGallery.find(
    ({ id }) => id === "VisualLibraryPickPannu",
  )!;
  entries.push({
    id: pickpannu.id,
    episodeId: "visual-gallery-pickpannu",
    title: "Visual library · PickPannu",
    folder: "PickPannu",
    input: pickpannu.input,
  });
  return Object.fromEntries(
    entries.map(({ input, ...entry }) => {
      const { episode } = prepareProduction(input);
      const Component = (settings: StudioSettings) => (
        <UniversalVideoComposition {...withStudioSettings(input, settings)} />
      );
      return [entry.id, { episode, Component, input }] as const;
    }),
  );
}
