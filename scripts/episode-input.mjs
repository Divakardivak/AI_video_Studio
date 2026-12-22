import { createHash } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { z } from "zod";
import {
  captionModeSchema,
  castSchema,
  episodeSchema,
  validateCaptions,
  wordSchema,
} from "@creatorflow/shared";
import { compareNarration } from "./narration-qa.mjs";
import { assertAlignmentSource, readAudioJson } from "./audio.mjs";

const pathField = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[a-zA-Z0-9_. /-]+$/);
const manifestSchema = z.strictObject({
  version: z.literal(1),
  artifactGroup: z.enum(["phase-1", "phase-2", "phase-3", "phase-4"]),
  scenePlan: pathField,
  castManifest: pathField,
  studio: z
    .strictObject({
      title: z.string().trim().min(1).max(80),
      folder: z.enum(["brand", "legacy", "components"]).optional(),
    })
    .optional(),
  release: z
    .strictObject({
      creativePlan: pathField,
      creativeApproval: pathField,
      metadata: pathField,
      credits: pathField,
    })
    .optional(),
  typography: z.strictObject({
    opening: z.string().max(80),
    closing: z.string().max(80),
  }),
  media: z
    .strictObject({
      language: z.enum(["ta", "en"]),
      captionMode: captionModeSchema,
      voice: pathField,
      music: pathField,
      effects: pathField,
      ambience: pathField,
      alignment: pathField,
      translations: pathField,
      captionProfile: z.enum(["cinematic", "large", "plain"]).optional(),
      narrationTailLimitMs: z.number().int().min(3000).max(6000).optional(),
      script: pathField.optional(),
      transcript: pathField.optional(),
    })
    .optional(),
});
const translationsSchema = z
  .array(
    z.strictObject({
      through: z.number().int().positive(),
      translation: z.string().trim().min(1).max(140),
    }),
  )
  .min(1)
  .max(300);

export const sha256 = (file) =>
  createHash("sha256").update(readFileSync(file)).digest("hex");
export const hashJSON = (data) =>
  createHash("sha256").update(JSON.stringify(data)).digest("hex");

export function loadEpisode(path, captionOverride) {
  const manifestPath = realpathSync(path);
  const folder = dirname(manifestPath);
  const read = (file) => {
    const resolved = realpathSync(resolve(folder, file));
    const from = relative(folder, resolved);
    if (
      !from ||
      from === ".." ||
      from.startsWith("../") ||
      from.startsWith("..\\") ||
      isAbsolute(from)
    ) {
      throw new Error("Episode assets must resolve inside the episode folder");
    }
    return resolved;
  };
  const manifest = manifestSchema.parse(readAudioJson(manifestPath));
  const planPath = read(manifest.scenePlan);
  const plan = episodeSchema.parse(readAudioJson(planPath));
  const castPath = read(manifest.castManifest);
  const cast = castSchema.parse(readAudioJson(castPath));
  const inputs = { plan, cast, typography: manifest.typography };
  const duration =
    plan.scenes.reduce(
      (total, scene) => total + scene.duration - scene.overlapIn,
      0,
    ) / plan.viewport.fps;
  let audioPaths;
  let alignment;
  let narrationReview;
  let mixInputKey;
  let release;
  const files = [manifestPath, planPath, castPath];
  if (
    manifest.artifactGroup === "phase-4" &&
    manifest.media &&
    !manifest.release
  )
    throw new Error(
      "Phase 4 narrated episodes require creative approval and release materials",
    );
  if (manifest.release) {
    const materials = Object.fromEntries(
      Object.entries(manifest.release).map(([key, file]) => [key, read(file)]),
    );
    const approved = z
      .object({
        decision: z.literal("approved"),
        creativeSha256: z.string().regex(/^[a-f0-9]{64}$/),
      })
      .parse(readAudioJson(materials.creativeApproval));
    if (approved.creativeSha256 !== sha256(materials.creativePlan))
      throw new Error("Creative plan has changed and needs owner approval");
    const creative = z
      .object({
        episode: z.literal(plan.id),
        creativeInputs: z.record(pathField, z.string().regex(/^[a-f0-9]{64}$/)),
      })
      .parse(readAudioJson(materials.creativePlan));
    if (
      manifest.media?.script &&
      !Object.hasOwn(creative.creativeInputs, manifest.media.script)
    )
      throw new Error(
        "The narration script is missing from the approved creative plan",
      );
    for (const [file, fingerprint] of Object.entries(creative.creativeInputs)) {
      const attachment = read(file);
      if (sha256(attachment) !== fingerprint)
        throw new Error(
          `Creative input changed and requires a fresh review: ${file}`,
        );
      files.push(attachment);
    }
    const metadata = z
      .object({
        title: z.string().min(1).max(160),
        description: z.string().min(1).max(2000),
        language: z.enum(["ta", "en"]),
        status: z.literal("draft"),
      })
      .passthrough()
      .parse(readAudioJson(materials.metadata));
    if (manifest.media && metadata.language !== manifest.media.language)
      throw new Error("Publishing metadata language differs from the episode");
    release = materials;
    files.push(...Object.values(materials));
  }
  if (manifest.media) {
    const {
      language,
      captionMode,
      voice,
      music,
      effects,
      ambience,
      alignment: wordFile,
      translations,
      captionProfile,
      script,
      transcript,
    } = manifest.media;
    audioPaths = {
      voice: read(voice),
      music: read(music),
      effects: read(effects),
      ambience: read(ambience),
    };
    const alignmentPath = read(wordFile);
    const translationsPath = read(translations);
    alignment = readAudioJson(alignmentPath);
    const voiceDigest = sha256(audioPaths.voice);
    assertAlignmentSource(alignment, voiceDigest);
    if (["phase-3", "phase-4"].includes(manifest.artifactGroup)) {
      if (!script || !transcript)
        throw new Error(
          "Narrated stories require an approved script and an independent transcript",
        );
      const scriptPath = read(script),
        transcriptPath = read(transcript);
      narrationReview = compareNarration(
        readAudioJson(scriptPath),
        readAudioJson(transcriptPath),
        voiceDigest,
      );
      files.push(scriptPath, transcriptPath);
    }
    if (alignment.language !== language)
      throw new Error("Narration and alignment languages differ");
    const tailLimit = manifest.media.narrationTailLimitMs ?? 3000;
    if (
      !Number.isFinite(alignment.voiceDurationMs) ||
      alignment.voiceDurationMs > duration * 1000 ||
      duration * 1000 - alignment.voiceDurationMs > tailLimit
    )
      throw new Error(
        `Timeline must follow narration duration, with at most ${tailLimit} ms of outro`,
      );
    const words = z.array(wordSchema).min(1).max(2500).parse(alignment.words);
    let previous = 0;
    const captions = translationsSchema
      .parse(readAudioJson(translationsPath))
      .map(({ through, translation }) => {
        if (
          through <= previous ||
          through > words.length ||
          through - previous > 20
        )
          throw new Error(
            "Translation captions must partition all aligned words",
          );
        const cue = { words: words.slice(previous, through), translation };
        previous = through;
        return cue;
      });
    if (previous !== words.length)
      throw new Error("Translation captions do not cover the narration");
    validateCaptions(captions, alignment.voiceDurationMs);
    mixInputKey = hashJSON([Object.values(audioPaths).map(sha256), duration]);
    inputs.media = {
      audio: `episodes/${plan.id}/${mixInputKey}.wav`,
      language,
      captionMode: captionModeSchema.parse(captionOverride ?? captionMode),
      captions,
      ...(captionProfile ? { captionProfile } : {}),
    };
    files.push(...Object.values(audioPaths), alignmentPath, translationsPath);
  }
  const digest = hashJSON([files.map(sha256), inputs.media?.captionMode]);
  return {
    manifest,
    plan,
    cast,
    inputs,
    duration,
    audioPaths,
    alignment,
    narrationReview,
    mixInputKey,
    release,
    digest,
  };
}

export function assertApprovedPreview(
  approval,
  receipt,
  expectedPreview,
  inputsSha256,
) {
  if (
    !approval ||
    approval.decision !== "approved" ||
    approval.previewSha256 !== expectedPreview ||
    approval.inputsSha256 !== inputsSha256 ||
    receipt.previewSha256 !== expectedPreview ||
    receipt.inputsSha256 !== inputsSha256
  ) {
    throw new Error(
      "Final render requires owner approval of the exact current preview and episode inputs",
    );
  }
}
