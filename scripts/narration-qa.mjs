import { z } from "zod";

const sourceSchema = z.strictObject({
  language: z.enum(["ta", "en"]),
  beats: z
    .array(
      z.object({
        id: z.string().min(1),
        tamil: z.string().optional(),
        english: z.string().optional(),
      }),
    )
    .min(1)
    .max(80),
});
const transcriptSchema = z.strictObject({
  method: z.string().min(1),
  model: z.string().min(1),
  voiceSha256: z.string().regex(/^[a-f0-9]{64}$/),
  takes: z
    .array(
      z.strictObject({
        id: z.string().min(1),
        text: z.string().max(2000),
        words: z.array(z.unknown()).max(300).optional(),
      }),
    )
    .max(80),
});

function tokens(text) {
  return text
    .normalize("NFC")
    .toLocaleLowerCase("en")
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}
function distance(expected, observed) {
  let row = Array.from({ length: observed.length + 1 }, (_, i) => i);
  for (let i = 1; i <= expected.length; i++) {
    const next = [i];
    for (let j = 1; j <= observed.length; j++) {
      next[j] = Math.min(
        next[j - 1] + 1,
        row[j] + 1,
        row[j - 1] + Number(expected[i - 1] !== observed[j - 1]),
      );
    }
    row = next;
  }
  return row[observed.length];
}

export function compareNarration(scriptInput, transcriptInput, voiceSha256) {
  const script = sourceSchema.parse(scriptInput);
  const transcript = transcriptSchema.parse(transcriptInput);
  if (transcript.voiceSha256 !== voiceSha256)
    throw new Error(
      "Independent transcript does not match the narration digest",
    );
  const takes = new Map(transcript.takes.map((take) => [take.id, take]));
  if (
    takes.size !== transcript.takes.length ||
    takes.size !== script.beats.length
  )
    throw new Error(
      "Independent transcript must contain one take per approved beat",
    );
  const segments = new Intl.Segmenter(script.language, {
    granularity: "grapheme",
  });
  const chars = (values) =>
    [...segments.segment(values.join(""))].map(({ segment }) => segment);
  const beats = script.beats.map((beat) => {
    const approved = script.language === "ta" ? beat.tamil : beat.english;
    const observed = takes.get(beat.id)?.text;
    if (!approved || observed === undefined)
      throw new Error(
        `Missing approved or independent transcript for ${beat.id}`,
      );
    const expected = tokens(approved);
    const actual = tokens(observed);
    const expectedChars = chars(expected);
    const evidence = {
      wordErrorRate: distance(expected, actual) / Math.max(1, expected.length),
      graphemeErrorRate:
        distance(expectedChars, chars(actual)) /
        Math.max(1, expectedChars.length),
    };
    return {
      id: beat.id,
      approved,
      observed,
      ...evidence,
      significant:
        !actual.length ||
        evidence.graphemeErrorRate >= 0.22 ||
        (evidence.graphemeErrorRate >= 0.12 && evidence.wordErrorRate >= 0.52),
    };
  });
  return {
    model: transcript.model,
    method: transcript.method,
    voiceSha256,
    beats,
    flaggedBeats: beats
      .filter(({ significant }) => significant)
      .map(({ id }) => id),
    humanPronunciationReviewRequired: true,
  };
}

export function assertNarrationApproval(approval, review) {
  if (
    !review ||
    approval?.narration?.decision !== "approved" ||
    approval.narration.voiceSha256 !== review.voiceSha256
  ) {
    throw new Error(
      "Full story render requires human pronunciation and narration approval of this exact audio",
    );
  }
}
