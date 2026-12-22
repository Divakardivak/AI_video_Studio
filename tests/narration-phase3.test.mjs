import { expect, it } from "vitest";
import {
  compareNarration,
  assertNarrationApproval,
} from "../scripts/narration-qa.mjs";
import { loadEpisode } from "../scripts/episode-input.mjs";

it("binds independent speech analysis and human approval to the real recorded audio", () => {
  const episode = loadEpisode(
    "episodes/phase-3/clay-pot-cinematic/episode.json",
  );
  const review = episode.narrationReview;
  expect(review.beats).toHaveLength(5);
  expect(review.flaggedBeats).toContain("evaporation");
  expect(() =>
    assertNarrationApproval(
      { narration: { decision: "approved", voiceSha256: review.voiceSha256 } },
      review,
    ),
  ).not.toThrow();
  expect(() =>
    assertNarrationApproval({ decision: "approved" }, review),
  ).toThrow(/human pronunciation/);
  expect(() =>
    assertNarrationApproval(
      { narration: { decision: "approved", voiceSha256: "0".repeat(64) } },
      review,
    ),
  ).toThrow();
});

it("flags a missing narration beat and rejects a mismatched fingerprint", () => {
  const script = {
    language: "en",
    beats: [{ id: "hook", english: "A small test." }],
  };
  const evidence = {
    voiceSha256: "f".repeat(64),
    method: "Independent Whisper",
    model: "whisper",
    takes: [{ id: "hook", text: "" }],
  };
  expect(() => compareNarration(script, evidence, "0".repeat(64))).toThrow(
    /digest/,
  );
  expect(
    compareNarration(script, evidence, evidence.voiceSha256).flaggedBeats,
  ).toEqual(["hook"]);
});
