import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { RenderInternals } from "@remotion/renderer";
import { acquireRenderLock } from "./render-files.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const directory = join(root, "artifacts", "phase-1");
const output = process.argv[2]
  ? join(root, "artifacts", process.argv[2], "lantern-relay")
  : join(directory, "lantern-relay");
const stills = join(output, "stills");
const full = join(output, "lantern-relay.mp4");
const preview = join(output, "lantern-relay-preview.mp4");
const width = 360;
const height = 640;
const fps = 30;
const allowedDelta = 0.01;
const at = (frame) => (frame / fps).toFixed(6);
const run = (bin, args, encoding = "utf8") =>
  RenderInternals.callFf({
    bin,
    args,
    logLevel: "error",
    indent: false,
    binariesDirectory: null,
    options: { encoding, stripFinalNewline: false, maxBuffer: 8 * 1024 * 1024 },
  });

async function probe(file, expectedWidth, expectedHeight) {
  const { stdout } = await run("ffprobe", [
    "-v",
    "error",
    "-count_frames",
    "-show_streams",
    "-show_format",
    "-of",
    "json",
    file,
  ]);
  const { streams, format } = JSON.parse(stdout);
  assert.equal(streams.length, 1, "Phase 1 is a silent animation fixture");
  const [video] = streams;
  assert.equal(video.codec_name, "h264");
  assert(
    ["yuv420p", "yuvj420p"].includes(video.pix_fmt),
    "Expected 8-bit 4:2:0 video",
  );
  assert.equal(video.width, expectedWidth);
  assert.equal(video.height, expectedHeight);
  assert.equal(video.avg_frame_rate, "30/1");
  assert.equal(video.r_frame_rate, "30/1");
  assert.equal(video.nb_read_frames, "300");
  assert(
    Math.abs(Number(format.duration) - 10) < allowedDelta,
    "Expected a 10-second fixture",
  );
  assert(format.format_name.split(",").includes("mp4"));
  return {
    format: format.format_name,
    codec: video.codec_name,
    pixelFormat: video.pix_fmt,
    colorRange: video.color_range,
    width: video.width,
    height: video.height,
    fps: video.avg_frame_rate,
    frames: Number(video.nb_read_frames),
    durationSeconds: Number(format.duration),
    audioStreams: 0,
    bytes: Number(format.size),
    sha256: createHash("sha256").update(readFileSync(file)).digest("hex"),
  };
}

async function decode(file, frame) {
  const { stdout } = await run(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-ss",
      at(frame),
      "-i",
      file,
      "-frames:v",
      "1",
      "-vf",
      `scale=${width}:${height}:flags=area`,
      "-pix_fmt",
      "rgb24",
      "-c:v",
      "rawvideo",
      "-f",
      "image2pipe",
      "pipe:1",
    ],
    null,
  );
  assert.equal(
    stdout.length,
    width * height * 3,
    `Expected a complete decoded frame at ${frame}`,
  );
  return stdout;
}

function difference(a, b, { x = 0, y = 0, w = width, h = height } = {}) {
  let delta = 0;
  for (let line = y; line < y + h; line++) {
    const begin = (line * width + x) * 3;
    for (let i = begin; i < begin + w * 3; i++) delta += Math.abs(a[i] - b[i]);
  }
  return delta / (w * h * 3);
}

function centroid(frame, { x, y, w, h }, contains) {
  let count = 0,
    sumX = 0,
    sumY = 0;
  for (let line = y; line < y + h; line++) {
    for (let col = x; col < x + w; col++) {
      const offset = (line * width + col) * 3;
      if (contains(frame[offset], frame[offset + 1], frame[offset + 2])) {
        count++;
        sumX += col;
        sumY += line;
      }
    }
  }
  assert(count > 20, "Expected to see the color of the character or prop");
  return { x: sumX / count, y: sumY / count, count };
}

const releaseLock = acquireRenderLock(join(root, "artifacts"));
try {
  const fullProbe = await probe(full, 1080, 1920);
  const previewProbe = await probe(preview, width, height);
  const frames = new Map();
  for (const frame of [34, 70, 95, 104, 124, 140, 145, 186, 217, 245, 286]) {
    frames.set(frame, await decode(full, frame));
  }
  const fixedCameraPatch = { x: 28, y: 245, w: 130, h: 58 };
  const wardrobe = { x: 58, y: 372, w: 134, h: 55 };
  const face = { x: 161, y: 339, w: 35, h: 34 };
  const prism = { x: 211, y: 365, w: 44, h: 62 };
  const amber = (r, g, b) =>
    r > 185 && g > 85 && g < 175 && b < 125 && r - g > 40;
  const gold = (r, g, b) => r > 205 && g > 170 && b < 145 && g - b > 54;
  const walkX =
    centroid(frames.get(70), wardrobe, amber).x -
    centroid(frames.get(34), wardrobe, amber).x;
  const liftY =
    centroid(frames.get(124), prism, gold).y -
    centroid(frames.get(140), prism, gold).y;
  const faceDelta = difference(frames.get(95), frames.get(104), face);
  const lockedDelta = Math.max(
    difference(frames.get(34), frames.get(70), fixedCameraPatch),
    difference(frames.get(95), frames.get(104), fixedCameraPatch),
    difference(frames.get(124), frames.get(140), fixedCameraPatch),
  );
  const movingCameraDelta = difference(frames.get(145), frames.get(186), {
    x: 225,
    y: 72,
    w: 78,
    h: 82,
  });
  assert(
    walkX > 35,
    `Walking jacket should advance across the locked frame. Measured ${walkX}px`,
  );
  assert(
    liftY > 15,
    `Prop should rise during a locked shot. Measured ${liftY}px`,
  );
  assert(
    faceDelta > 4,
    `Face should visibly change while stationary. Measured RGB delta ${faceDelta}`,
  );
  assert(
    lockedDelta < 2.5,
    `The locked camera background moved. RGB delta ${lockedDelta}`,
  );
  assert(
    movingCameraDelta > 3,
    `Expected the background to shift during the camera move. RGB delta ${movingCameraDelta}`,
  );

  const parity = [];
  for (const f of [34, 140, 217, 245, 286]) {
    const delta = difference(frames.get(f), await decode(preview, f));
    assert(
      delta < 5,
      `Preview does not match full-resolution composition at frame ${f}. RGB delta ${delta}`,
    );
    parity.push({ frame: f, meanRgbDelta: delta });
  }
  mkdirSync(stills, { recursive: true });
  const stillFrames = {
    "restore-the-beacon": [34, 104, 140, 217],
    "signal-restored": [228, 245, 269, 286],
  };
  for (const [scene, selection] of Object.entries(stillFrames)) {
    for (const frame of selection) {
      await run("ffmpeg", [
        "-loglevel",
        "error",
        "-y",
        "-ss",
        at(frame),
        "-i",
        full,
        "-frames:v",
        "1",
        "-update",
        "1",
        join(stills, `${scene}-${frame}.png`),
      ]);
    }
  }
  const result = {
    full: fullProbe,
    preview: previewProbe,
    decodedMotionAt360px: {
      lockedCameraJacketAdvancePx: walkX,
      lockedCameraPrismLiftPx: liftY,
      lockedCameraFaceMeanRgbDelta: faceDelta,
      lockedCameraBackgroundMaxMeanRgbDelta: lockedDelta,
      movingCameraBackgroundMeanRgbDelta: movingCameraDelta,
    },
    previewParity: parity,
    stillFrames,
  };
  writeFileSync(
    join(output, "verification.json"),
    JSON.stringify(result, null, 2) + "\n",
  );
  console.log(JSON.stringify(result, null, 2));
} finally {
  releaseLock();
}
