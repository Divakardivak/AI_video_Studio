import { expect, it } from "vitest";
import { mixSamples, assertAlignmentSource } from "../scripts/audio.mjs";
import {
  assertApprovedPreview,
  loadEpisode,
} from "../scripts/episode-input.mjs";

it("fails closed if the voice or approved preview hash changes", () => {
  expect(() =>
    assertAlignmentSource(
      { voiceSha256: "a", words: [{}], method: "Whisper" },
      "b",
    ),
  ).toThrow(/different narration/);
  const accepted = {
    decision: "approved",
    previewSha256: "one",
    inputsSha256: "two",
  };
  expect(() =>
    assertApprovedPreview(accepted, accepted, "one", "two"),
  ).not.toThrow();
  expect(() =>
    assertApprovedPreview(accepted, accepted, "other", "two"),
  ).toThrow(/owner approval/);
  expect(() =>
    assertApprovedPreview(accepted, accepted, "one", "other"),
  ).toThrow(/owner approval/);
});

it("loads either fixture through the same CLI manifest path", () => {
  const first = loadEpisode("episodes/phase-1/lantern-relay/episode.json");
  const second = loadEpisode(
    "episodes/phase-2/clay-pot-cooling/episode.json",
    "bilingual",
  );
  expect(first.duration).toBe(10);
  expect(first.audioPaths).toBeUndefined();
  expect(second.plan.id).toBe("clay-pot-cooling");
  expect(second.inputs.media.captionMode).toBe("bilingual");
  expect(
    second.inputs.media.captions.flatMap(({ words }) => words),
  ).toHaveLength(67);
});

it("ducks music under measured narration and leaves headroom", () => {
  const length = 48000;
  const music = new Float32Array(length).fill(0.5);
  const voice = new Float32Array(length);
  voice.fill(0.44, 14000, 33000);
  const silent = new Float32Array(length);
  const combined = mixSamples(voice, music, silent, silent, length);
  const bed = mixSamples(silent, music, silent, silent, length);
  expect(combined[24000] - 0.88 * voice[24000]).toBeLessThan(bed[24000] * 0.5);
  expect(Math.max(...combined)).toBeLessThan(0.97);
});
