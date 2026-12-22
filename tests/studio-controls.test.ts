import { expect, it } from "vitest";
import {
  studioSettingsSchema,
  withStudioSettings,
} from "../packages/video-engine/src/studio-root";
import { sceneName } from "../packages/video-engine/src/composition";
import type { RenderInput } from "../packages/video-engine/src/render-input";

it("keeps episode audio and alignment immutable under the Studio controls", () => {
  const media = {
    audio: "mixed.wav",
    language: "ta" as const,
    captionMode: "ta" as const,
    captions: [],
    captionProfile: "cinematic" as const,
  };
  const input: RenderInput = {
    plan: {},
    cast: {},
    typography: { opening: "", closing: "" },
    media,
  };
  const settings = {
    captionLanguage: "bilingual",
    captionStyle: "large",
    showCaptions: false,
    listeningVolume: 0.65,
    muteAudio: false,
  };
  const changed = withStudioSettings(input, settings);
  expect(changed.media).toMatchObject({
    audio: "mixed.wav",
    captionMode: "off",
    captionProfile: "large",
    monitoringVolume: 0.65,
  });
  expect(changed.media?.captions).toBe(media.captions);
  expect(input.media?.captionMode).toBe("ta");
  expect(
    studioSettingsSchema.safeParse({ ...settings, listeningVolume: 1.3 })
      .success,
  ).toBe(false);
});
it("uses explicit shot names and readable fallback labels without changing scene IDs", () => {
  expect(sceneName("force-balance", "Two opposing forces")).toBe(
    "Two opposing forces",
  );
  expect(sceneName("force-balance")).toBe("Force Balance");
});
