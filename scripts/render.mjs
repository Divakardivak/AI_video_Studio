import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  writeFileSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
} from "node:fs";
import { setInterval, clearInterval } from "node:timers";
import { performance } from "node:perf_hooks";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { arch, cpus, platform, release, totalmem } from "node:os";
import { parseArgs } from "node:util";
import { acquireRenderLock, assertPinnedCast } from "./render-files.mjs";
import {
  assertApprovedPreview,
  hashJSON,
  loadEpisode,
  sha256,
} from "./episode-input.mjs";
import { assertNarrationApproval } from "./narration-qa.mjs";
import { readAudioJson } from "./audio.mjs";
import { prepareEpisodeMix, stageEpisodeMix } from "./episode-media.mjs";
import { writeSubtitles } from "@creatorflow/shared";
import { bundle } from "@remotion/bundler";
import {
  makeCancelSignal,
  renderMedia,
  selectComposition,
} from "@remotion/renderer";

const root = fileURLToPath(new URL("../", import.meta.url));
const { positionals, values: options } = parseArgs({
  allowPositionals: true,
  options: {
    episode: { type: "string" },
    approval: { type: "string" },
    captions: { type: "string" },
    group: { type: "string" },
  },
});
const [mode = "full", ...extras] = positionals;
if (extras.length || !["full", "preview"].includes(mode))
  throw new Error("Expected preview or full and optional --episode <manifest>");
if (options.group && !/^[a-z][a-z0-9-]{0,40}$/.test(options.group))
  throw new Error("Invalid output group");
const request = loadEpisode(
  resolve(
    root,
    options.episode ?? "episodes/phase-1/lantern-relay/episode.json",
  ),
  options.captions,
);
const { id } = request.plan;
const artifactRoot = join(root, "artifacts");
const cache = join(artifactRoot, "render-cache");
const outputDir = join(
  artifactRoot,
  options.group ?? request.manifest.artifactGroup,
  id,
);
const scale = mode === "preview" ? 1 / 3 : 1;
const browserExecutable = process.env.CREATORFLOW_BROWSER_EXECUTABLE ?? null;
const previewPath = join(outputDir, `${id}-preview.mp4`);
const previewReceipt = join(outputDir, "preview-receipt.json");
const productionHash = hashJSON([
  request.digest,
  renderSourceKey(),
  sha256(join(root, "scripts/audio.mjs")),
  sha256(join(root, "scripts/render.mjs")),
  sha256(join(root, "scripts/episode-input.mjs")),
  sha256(join(root, "scripts/narration-qa.mjs")),
  sha256(join(root, "scripts/episode-media.mjs")),
]);

mkdirSync(cache, { recursive: true });
mkdirSync(outputDir, { recursive: true });

function sourceFiles(folder) {
  return readdirSync(join(root, folder), { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const name = join(folder, entry.name);
      if (entry.name === "node_modules") return [];
      return entry.isDirectory() ? sourceFiles(name) : [name];
    });
}

function digestFiles(paths) {
  const hash = createHash("sha256");
  for (const path of paths)
    hash
      .update(path)
      .update("\0")
      .update(readFileSync(join(root, path)))
      .update("\0");
  return hash.digest("hex");
}

function renderSourceKey() {
  return digestFiles([
    "package-lock.json",
    "tsconfig.json",
    ...sourceFiles("packages").filter(
      (file) => !/(?:studio-root|gallery|fixture)\.tsx?$/.test(file),
    ),
    `brands/${request.plan.brand}/brand.json`,
    ...sourceFiles("public"),
  ]);
}

function cacheKey() {
  return digestFiles([
    "package-lock.json",
    "tsconfig.json",
    ...sourceFiles("packages"),
    ...sourceFiles("brands"),
    ...sourceFiles("public"),
    ...sourceFiles("episodes/phase-3/visual-gallery"),
    ...sourceFiles("episodes/phase-3/character-motion"),
    ...sourceFiles("episodes/phase-1"),
  ]);
}

function sampleMemory() {
  if (platform() === "win32") return null;
  try {
    const processes = execFileSync("ps", ["-axo", "pid=,ppid=,rss="], {
      encoding: "utf8",
    })
      .trim()
      .split("\n")
      .map((line) => line.trim().split(/\s+/).map(Number));
    const children = new Map();
    for (const row of processes) {
      const [, parent] = row;
      if (children.has(parent)) children.get(parent).push(row);
      else children.set(parent, [row]);
    }
    const rss = (pid) =>
      (children.get(pid) ?? []).reduce(
        (sum, [child, , memory]) => sum + memory + rss(child),
        0,
      );
    return (process.memoryUsage().rss / 1024 + rss(process.pid)) / 1024;
  } catch {
    return null;
  }
}

assertPinnedCast(root, request.cast);
const releaseLock = acquireRenderLock(artifactRoot);
const { cancelSignal, cancel } = makeCancelSignal();
const handleSignal = () => {
  process.exitCode = 130;
  cancel();
};
process.on("SIGINT", handleSignal);
process.on("SIGTERM", handleSignal);
let scratch;
let publicScratch;
let stagedVideo;
let peakTreeMiB = null;
const sample = () => {
  const value = sampleMemory();
  if (value !== null) peakTreeMiB = Math.max(peakTreeMiB ?? 0, value);
};
const timer = setInterval(sample, 1000);
const clock = performance.now();

try {
  if (
    mode === "full" &&
    (request.audioPaths || request.manifest.artifactGroup === "phase-2")
  ) {
    if (
      !options.approval ||
      !existsSync(previewPath) ||
      !existsSync(previewReceipt)
    )
      throw new Error(
        "Final render requires an approved preview and an explicit --approval file",
      );
    const approval = readAudioJson(resolve(root, options.approval));
    if (["phase-3", "phase-4"].includes(request.manifest.artifactGroup))
      assertNarrationApproval(approval, request.narrationReview);
    assertApprovedPreview(
      approval,
      readAudioJson(previewReceipt),
      sha256(previewPath),
      productionHash,
    );
  }
  if (request.narrationReview)
    writeFileSync(
      join(outputDir, "narration-review.json"),
      JSON.stringify(request.narrationReview, null, 2) + "\n",
    );
  const prepared = await prepareEpisodeMix(request, cache);
  const mixed = prepared?.mixed;
  if (prepared) {
    copyFileSync(prepared.mixed, join(outputDir, "mixed.wav"));
    copyFileSync(prepared.metrics, join(outputDir, "mix-metrics.json"));
    const { captions, language } = request.inputs.media;
    for (const format of ["srt", "vtt"]) {
      for (const captionMode of ["ta", "en", "bilingual"]) {
        writeFileSync(
          join(outputDir, `subtitles-${captionMode}.${format}`),
          writeSubtitles(captions, captionMode, language, format),
        );
      }
    }
  }
  const key = hashJSON([
    cacheKey(),
    request.inputs.media?.audio,
    mixed ? sha256(mixed) : null,
  ]);
  const serveUrl = join(cache, key);
  const cacheHit = existsSync(join(serveUrl, "index.html"));
  if (!cacheHit) {
    scratch = mkdtempSync(join(cache, "bundle-"));
    let publicDir = join(root, "public");
    if (mixed) {
      publicScratch = mkdtempSync(join(cache, "public-"));
      cpSync(publicDir, publicScratch, { recursive: true });
      stageEpisodeMix(publicScratch, request, prepared);
      publicDir = publicScratch;
    }
    await bundle({
      entryPoint: join(root, "packages/video-engine/src/index.tsx"),
      outDir: scratch,
      enableCaching: true,
      askAIEnabled: false,
      keyboardShortcutsEnabled: false,
      publicDir,
    });
    renameSync(scratch, serveUrl);
    scratch = undefined;
  }
  if (process.exitCode) throw new Error("Render cancelled");
  const preparedAt = performance.now();
  const composition = await selectComposition({
    serveUrl,
    id: "Episode",
    inputProps: request.inputs,
    browserExecutable,
  });
  if (process.exitCode) throw new Error("Render cancelled");
  const filename = mode === "preview" ? `${id}-preview.mp4` : `${id}.mp4`;
  const output = join(outputDir, filename);
  stagedVideo = join(outputDir, `.${process.pid}-${filename}`);
  let reported = -1;
  const startedAt = performance.now();
  await renderMedia({
    composition,
    serveUrl,
    browserExecutable,
    scale,
    codec: "h264",
    pixelFormat: "yuv420p",
    outputLocation: stagedVideo,
    concurrency: 1,
    offthreadVideoThreads: 1,
    disallowParallelEncoding: true,
    x264Preset: "veryfast",
    muted: !mixed,
    ...(mixed
      ? {
          audioCodec: "aac",
          audioBitrate: "160k",
          mediaCacheSizeInBytes: 256 * 1024 * 1024,
        }
      : {}),
    inputProps: request.inputs,
    cancelSignal,
    onProgress: ({ progress }) => {
      const milestone = Math.floor(progress * 4);
      if (milestone > reported) {
        reported = milestone;
        console.log(`Render ${Math.min(100, milestone * 25)}%`);
      }
    },
  });
  const finishedAt = performance.now();
  sample();
  renameSync(stagedVideo, output);
  stagedVideo = undefined;
  if (
    mode === "preview" &&
    (request.audioPaths || request.manifest.artifactGroup === "phase-2")
  ) {
    writeFileSync(
      previewReceipt,
      JSON.stringify(
        {
          episode: id,
          previewSha256: sha256(output),
          inputsSha256: productionHash,
        },
        null,
        2,
      ) + "\n",
    );
  }
  const metrics = {
    mode,
    output: relative(root, output),
    bundleCacheHit: cacheHit,
    bundleHash: key,
    renderConcurrency: 1,
    encodingOverlapsRendering: false,
    bundlePreparationSeconds: Number(((preparedAt - clock) / 1000).toFixed(3)),
    compositionSelectionSeconds: Number(
      ((startedAt - preparedAt) / 1000).toFixed(3),
    ),
    renderAndEncodeSeconds: Number(
      ((finishedAt - startedAt) / 1000).toFixed(3),
    ),
    elapsedSeconds: Number(((finishedAt - clock) / 1000).toFixed(3)),
    sampledProcessTreeRssMiB:
      peakTreeMiB === null ? null : Math.round(peakTreeMiB),
    host: {
      os: platform(),
      release: release(),
      arch: arch(),
      cpu: cpus()[0]?.model,
      memoryGiB: totalmem() / 2 ** 30,
      node: process.version,
    },
  };
  writeFileSync(
    join(outputDir, `metrics-${mode}.json`),
    JSON.stringify(metrics, null, 2) + "\n",
  );
  console.log(JSON.stringify(metrics, null, 2));
} finally {
  clearInterval(timer);
  process.off("SIGINT", handleSignal);
  process.off("SIGTERM", handleSignal);
  if (publicScratch) rmSync(publicScratch, { recursive: true, force: true });
  if (scratch) rmSync(scratch, { recursive: true, force: true });
  if (stagedVideo) rmSync(stagedVideo, { force: true });
  releaseLock();
}
