import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { parseArgs } from "node:util";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { HARDWARE_PROFILE } from "../src/core/config.js";
import { validateStoryboard } from "../src/core/storyboard.js";

const ROOT = resolve(import.meta.dirname, "..");
const CACHE_DIR = join(ROOT, "cache");
const SCENES_CACHE = join(CACHE_DIR, "scenes");
const USAGE_FILE = join(CACHE_DIR, "usage-log.json");
const STATE_FILE = join(CACHE_DIR, "render-state.json");
const RENDERS_DIR = join(ROOT, "renders");
mkdirSync(SCENES_CACHE, { recursive: true });
mkdirSync(RENDERS_DIR, { recursive: true });

const { values: args } = parseArgs({
  options: {
    storyboard: { type: "string", default: "storyboards/sheep-demo-10s.json" },
    resume: { type: "boolean", default: false },
    concurrency: { type: "string", default: String(HARDWARE_PROFILE.concurrency) },
    force: { type: "boolean", default: false },
  },
});

const concurrency = Math.max(1, Math.min(2, Number(args.concurrency) || 1));
const browserExecutable =
  process.env.CREATORFLOW_BROWSER_EXECUTABLE ||
  (existsSync("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe")
    ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
    : undefined);

// Locate FFmpeg (PATH -> imageio-ffmpeg fallback)
function findFfmpeg() {
  try {
    const out = execFileSync("ffmpeg", ["-version"], { stdio: "pipe", encoding: "utf8" });
    if (out.includes("ffmpeg version")) return "ffmpeg";
  } catch { /* fallback below */ }
  try {
    const pyOut = execFileSync(
      "python",
      ["-c", "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"],
      { encoding: "utf8" },
    ).trim();
    if (existsSync(pyOut)) return pyOut;
  } catch { /* none */ }
  throw new Error("FFmpeg not found. Install FFmpeg or `pip install imageio-ffmpeg`.");
}

// Test whether h264_nvenc actually works on the NVIDIA GPU (not just compiled in)
function detectEncoder(ffmpeg) {
    const probe = spawnSync(
    ffmpeg,
    [
      "-hide_banner", "-v", "error",
      "-f", "lavfi", "-i", "color=c=black:s=1280x720:d=0.2:r=24",
      "-c:v", "h264_nvenc", "-f", "null", "-",
    ],
    { encoding: "utf8" },
  );
  if (probe.status === 0) return "h264_nvenc";
  return "libx264";
}

function getGpuInfo() {
  try {
    return execFileSync(
      "nvidia-smi",
      ["--query-gpu=name,driver_version,memory.total,memory.used,memory.free", "--format=csv,noheader"],
      { encoding: "utf8" },
    ).trim();
  } catch {
    return "unavailable";
  }
}

// Daily 180-minute rendering limit tracker
function readUsage() {
  const today = new Date().toISOString().slice(0, 10);
  if (!existsSync(USAGE_FILE)) return { date: today, renderedSeconds: 0, sessions: [] };
  const data = JSON.parse(readFileSync(USAGE_FILE, "utf8"));
  if (data.date !== today) return { date: today, renderedSeconds: 0, sessions: [] };
  return data;
}

function addUsage(seconds, label) {
  const usage = readUsage();
  usage.renderedSeconds = Number((usage.renderedSeconds + seconds).toFixed(2));
  usage.sessions.push({ label, seconds: Number(seconds.toFixed(2)), at: new Date().toISOString() });
  writeFileSync(USAGE_FILE, JSON.stringify(usage, null, 2) + "\n");
  return usage;
}

function hashObject(obj) {
  return createHash("sha256").update(JSON.stringify(obj)).digest("hex").slice(0, 16);
}

// Allow graceful pause between scenes via Ctrl+C
let pauseRequested = false;
process.on("SIGINT", () => {
  console.log("\n[Pause requested] Will stop cleanly after the current scene finishes and save progress...");
  pauseRequested = true;
});

async function main() {
  const usageBefore = readUsage();
  const limitSeconds = HARDWARE_PROFILE.dailyRenderLimitMinutes * 60;
  if (usageBefore.renderedSeconds >= limitSeconds) {
    throw new Error(
      `Daily rendering limit reached (${(usageBefore.renderedSeconds / 60).toFixed(1)} / ${HARDWARE_PROFILE.dailyRenderLimitMinutes} min used today). Resume tomorrow.`,
    );
  }

  const sbPath = resolve(ROOT, args.storyboard);
  const rawSb = JSON.parse(readFileSync(sbPath, "utf8"));
  const compiled = validateStoryboard(rawSb);
  const ffmpeg = findFfmpeg();
  const encoder = HARDWARE_PROFILE.preferNvenc ? detectEncoder(ffmpeg) : "libx264";
  const gpuInfo = getGpuInfo();

  const outDir = join(RENDERS_DIR, compiled.id);
  mkdirSync(outDir, { recursive: true });

  console.log("========================================");
  console.log(`Story3D Studio Renderer`);
  console.log(`Storyboard  : ${compiled.title} (${compiled.scenes.length} scene(s), ${compiled.totalFrames} frames @ ${compiled.fps} FPS)`);
  console.log(`Resolution  : ${compiled.width}x${compiled.height}`);
  console.log(`Concurrency : ${concurrency} | GL: ${HARDWARE_PROFILE.glRenderer}`);
  console.log(`GPU         : ${gpuInfo}`);
  console.log(`FFmpeg Mux  : ${encoder}`);
  console.log(`Daily Quota : ${(usageBefore.renderedSeconds / 60).toFixed(2)} / ${HARDWARE_PROFILE.dailyRenderLimitMinutes} min used today`);
  console.log("========================================");

  const jobStart = performance.now();
  const bundleStart = performance.now();
  console.log("Bundling Remotion 3D project...");
  const serveUrl = await bundle({
    entryPoint: join(ROOT, "src", "Root.jsx"),
    publicDir: join(ROOT, "public"),
    enableCaching: true,
  });
  const bundleSeconds = (performance.now() - bundleStart) / 1000;
  console.log(`Bundle ready in ${bundleSeconds.toFixed(2)}s`);

  const sceneFiles = [];
  const sceneBenchmarks = [];
  let cacheHits = 0;
  let renderedSecondsThisRun = 0;
  let paused = false;

  for (let i = 0; i < compiled.scenes.length; i++) {
    const shot = compiled.scenes[i];
    const sceneKey = hashObject({
      storyboardId: compiled.id,
      width: compiled.width,
      height: compiled.height,
      fps: compiled.fps,
      shot,
      version: "v1",
    });
    const sceneMp4 = join(SCENES_CACHE, `${compiled.id}-${shot.id}-${sceneKey}.mp4`);

    const state = {
      storyboard: args.storyboard,
      totalScenes: compiled.scenes.length,
      completedScenes: sceneFiles.length,
      currentScene: shot.id,
      updatedAt: new Date().toISOString(),
      status: "in_progress",
    };
    writeFileSync(STATE_FILE, JSON.stringify(state, null, 2) + "\n");

    if (!args.force && existsSync(sceneMp4)) {
      console.log(`[Cache HIT] Scene ${i + 1}/${compiled.scenes.length}: ${shot.id} -> ${sceneMp4}`);
      cacheHits++;
      sceneFiles.push(sceneMp4);
      sceneBenchmarks.push({
        sceneId: shot.id,
        frames: shot.durationInFrames,
        cacheHit: true,
        renderSeconds: 0,
        fpsRendered: null,
      });
    } else {
      const curUsage = readUsage();
      if (curUsage.renderedSeconds >= limitSeconds) {
        console.log(`Daily limit of ${HARDWARE_PROFILE.dailyRenderLimitMinutes} min reached. Pausing before ${shot.id}.`);
        paused = true;
        break;
      }

      console.log(`\n[Render] Scene ${i + 1}/${compiled.scenes.length}: ${shot.id} (${shot.durationInFrames} frames)`);
      const sStart = performance.now();
      const inputProps = { storyboard: rawSb, sceneIndex: i };
      const composition = await selectComposition({
        serveUrl,
        id: "StoryboardPlayer",
        browserExecutable,
        inputProps,
      });

      let lastPct = -1;
      await renderMedia({
        composition,
        serveUrl,
        browserExecutable,
        inputProps,
        codec: "h264",
        audioCodec: "aac",
        audioBitrate: "192k",
        pixelFormat: "yuv420p",
        x264Preset: "veryfast",
        imageFormat: "jpeg",
        jpegQuality: 92,
        concurrency,
        chromiumOptions: {
          gl: HARDWARE_PROFILE.glRenderer,
        },
        timeoutInMilliseconds: 180000,
        outputLocation: sceneMp4,
        onProgress: ({ progress }) => {
          const pct = Math.floor(progress * 20) * 5;
          if (pct > lastPct) {
            lastPct = pct;
            process.stdout.write(`  ${shot.id}: ${pct}%\r`);
          }
        },
      });
      const elapsed = (performance.now() - sStart) / 1000;
      renderedSecondsThisRun += elapsed;
      addUsage(elapsed, `${compiled.id}/${shot.id}`);
      const fpsActual = shot.durationInFrames / elapsed;
      console.log(`\n  Done ${shot.id} in ${elapsed.toFixed(2)}s (${fpsActual.toFixed(2)} frames/sec)`);
      sceneFiles.push(sceneMp4);
      sceneBenchmarks.push({
        sceneId: shot.id,
        frames: shot.durationInFrames,
        cacheHit: false,
        renderSeconds: Number(elapsed.toFixed(2)),
        fpsRendered: Number(fpsActual.toFixed(2)),
      });
    }

    if (pauseRequested && i < compiled.scenes.length - 1) {
      paused = true;
      writeFileSync(
        STATE_FILE,
        JSON.stringify(
          {
            storyboard: args.storyboard,
            completedScenes: sceneFiles.length,
            totalScenes: compiled.scenes.length,
            nextSceneIndex: i + 1,
            status: "paused",
            updatedAt: new Date().toISOString(),
          },
          null,
          2,
        ) + "\n",
      );
      console.log(`\nPaused cleanly after scene ${i + 1}. Run with --resume to continue.`);
      return;
    }
  }

  if (paused || sceneFiles.length < compiled.scenes.length) return;

  // Concatenate & master via FFmpeg (NVENC hardware H.264 when supported, libx264 fallback)
  const concatList = join(CACHE_DIR, `${compiled.id}-concat.txt`);
  writeFileSync(
    concatList,
    sceneFiles.map((p) => `file '${p.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n") + "\n",
  );
  const finalMp4 = join(outDir, `${compiled.id}.mp4`);
  const muxStart = performance.now();
  console.log(`\nStitching & mastering with FFmpeg (${encoder}) -> ${finalMp4}`);
  const videoCodecArgs =
    encoder === "h264_nvenc"
      ? ["-c:v", "h264_nvenc", "-preset", "p4", "-cq", "21", "-pix_fmt", "yuv420p"]
      : ["-c:v", "libx264", "-preset", "fast", "-crf", "20", "-pix_fmt", "yuv420p"];

  const muxRes = spawnSync(
    ffmpeg,
    [
      "-y", "-hide_banner", "-v", "error",
      "-f", "concat", "-safe", "0", "-i", concatList,
      ...videoCodecArgs,
      "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
      "-af", "loudnorm=I=-14:TP=-1.5:LRA=9",
      "-movflags", "+faststart",
      finalMp4,
    ],
    { encoding: "utf8" },
  );
  if (muxRes.status !== 0) {
    console.warn(`Encoder ${encoder} failed, retrying with libx264...`);
    const retry = spawnSync(
      ffmpeg,
      [
        "-y", "-hide_banner", "-v", "error",
        "-f", "concat", "-safe", "0", "-i", concatList,
        "-c:v", "libx264", "-preset", "fast", "-crf", "20", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        "-movflags", "+faststart",
        finalMp4,
      ],
      { encoding: "utf8" },
    );
    if (retry.status !== 0) throw new Error(`FFmpeg stitch failed:\n${retry.stderr}`);
  }
  const muxSeconds = (performance.now() - muxStart) / 1000;
  const totalSeconds = (performance.now() - jobStart) / 1000;
  const finalSizeMB = (readFileSync(finalMp4).length / (1024 * 1024)).toFixed(2);
  const usageAfter = readUsage();

  const report = {
    storyboardId: compiled.id,
    output: finalMp4,
    resolution: `${compiled.width}x${compiled.height}`,
    fps: compiled.fps,
    totalFrames: compiled.totalFrames,
    durationSeconds: compiled.totalDurationSec,
    fileSizeMB: Number(finalSizeMB),
    encoderUsed: encoder,
    glRenderer: HARDWARE_PROFILE.glRenderer,
    concurrency,
    gpu: gpuInfo,
    bundleSeconds: Number(bundleSeconds.toFixed(2)),
    renderSeconds: Number(renderedSecondsThisRun.toFixed(2)),
    muxSeconds: Number(muxSeconds.toFixed(2)),
    totalWallClockSeconds: Number(totalSeconds.toFixed(2)),
    averageRenderFps: renderedSecondsThisRun > 0 ? Number((compiled.totalFrames / renderedSecondsThisRun).toFixed(2)) : null,
    cacheHits,
    scenes: sceneBenchmarks,
    dailyUsageMinutes: Number((usageAfter.renderedSeconds / 60).toFixed(2)),
    dailyLimitMinutes: HARDWARE_PROFILE.dailyRenderLimitMinutes,
    timestamp: new Date().toISOString(),
  };
  writeFileSync(join(outDir, "benchmark-report.json"), JSON.stringify(report, null, 2) + "\n");
  writeFileSync(
    STATE_FILE,
    JSON.stringify({ storyboard: args.storyboard, status: "complete", output: finalMp4, updatedAt: report.timestamp }, null, 2) + "\n",
  );

  console.log("\n=== BENCHMARK REPORT ===");
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
