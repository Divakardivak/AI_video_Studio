import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ff } from "./audio.mjs";
import { loadEpisode, sha256 } from "./episode-input.mjs";
import { acquireRenderLock } from "./render-files.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const [, , manifest, mode = "full"] = process.argv;
if (!manifest || !["preview", "full"].includes(mode))
  throw new Error(
    "Usage: node scripts/verify-phase3.mjs <episode manifest> [preview|full]",
  );
const data = loadEpisode(resolve(root, manifest));
if (data.manifest.artifactGroup !== "phase-3")
  throw new Error("Expected a Phase 3 manifest");
const directory = join(root, "artifacts", "phase-3", data.plan.id);
const video = join(
  directory,
  `${data.plan.id}${mode === "preview" ? "-preview" : ""}.mp4`,
);
const fps = data.plan.viewport.fps;
const width = data.plan.viewport.width / (mode === "preview" ? 3 : 1);
const height = data.plan.viewport.height / (mode === "preview" ? 3 : 1);
const expectedFrames = Math.round(data.duration * fps);
const frameTime = (f) => (f / fps).toFixed(6);
const stillRoot = join(directory, `stills-${mode}`);
const release = acquireRenderLock(join(root, "artifacts"));
const motionWidth = 360,
  motionHeight = 640;
const decoded = new Map();

async function frame(frameNumber) {
  if (!decoded.has(frameNumber)) {
    const { stdout } = await ff(
      "ffmpeg",
      [
        "-v",
        "error",
        "-ss",
        frameTime(frameNumber),
        "-i",
        video,
        "-frames:v",
        "1",
        "-vf",
        `scale=${motionWidth}:${motionHeight}:flags=area`,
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
    assert.equal(stdout.length, motionWidth * motionHeight * 3);
    decoded.set(frameNumber, stdout);
  }
  return decoded.get(frameNumber);
}

function diff(
  first,
  second,
  { x = 0, y = 0, w = motionWidth, h = motionHeight } = {},
) {
  let delta = 0;
  for (let row = y; row < y + h; row++) {
    for (
      let i = (row * motionWidth + x) * 3;
      i < (row * motionWidth + x + w) * 3;
      i++
    ) {
      delta += Math.abs(first[i] - second[i]);
    }
  }
  return delta / (w * h * 3);
}

function colorCentroid(image, region, match) {
  let count = 0,
    x = 0,
    y = 0;
  for (let row = region.y; row < region.y + region.h; row++) {
    for (let col = region.x; col < region.x + region.w; col++) {
      const idx = (row * motionWidth + col) * 3;
      if (match(image[idx], image[idx + 1], image[idx + 2])) {
        count++;
        x += col;
        y += row;
      }
    }
  }
  assert(count > 8, "Expected a visible prop or wardrobe region");
  return { x: x / count, y: y / count };
}

async function verifyStory(shots) {
  const { payload } = shots[0];
  const handoff = payload.interactions[0];
  const walk = payload.actors[0].actions[0];
  const w1 = Math.round(walk.start + (walk.end - walk.start) * 0.32);
  const w2 = walk.end - 3;
  const stationaryA = await frame(handoff.grip);
  const stationaryB = await frame(handoff.grip + 10);
  const shared = { x: 8, y: 181, w: 48, h: 33 };
  assert(
    diff(stationaryA, stationaryB, shared) < 3,
    "Expected a stationary camera during cup lift",
  );
  const wardrobe = { x: 60, y: 362, w: 150, h: 63 };
  const turquoise = (r, g, b) =>
    g > 70 && g < 174 && g - r > 24 && b - r > 12 && g - b > 2 && g - b < 65;
  const actorTravel =
    colorCentroid(await frame(w2), wardrobe, turquoise).x -
    colorCentroid(await frame(w1), wardrobe, turquoise).x;
  const steel = (r, g, b) =>
    g > 137 && b > 129 && r > 103 && b >= r && g - r > 10 && g - r < 72;
  const cupRect = { x: 205, y: 361, w: 30, h: 75 };
  const lift =
    colorCentroid(stationaryA, cupRect, steel).y -
    colorCentroid(stationaryB, cupRect, steel).y;
  assert(
    actorTravel > 18,
    `Expected walking independently of the camera, measured ${actorTravel}`,
  );
  assert(
    lift > 12,
    `Expected cup lift independently of the camera, measured ${lift}`,
  );
  const explanation = [];
  for (const shot of shots.filter(
    ({ payload }) => payload.diagrams.length > 0,
  )) {
    const picks = [
      shot.start + Math.round(shot.duration * 0.18),
      shot.start + Math.round(shot.duration * 0.71),
    ];
    const rgbDelta = diff(await frame(picks[0]), await frame(picks[1]), {
      x: 38,
      y: 177,
      w: 283,
      h: 250,
    });
    assert(
      rgbDelta > 0.17,
      `Expected independent diagram motion in ${shot.id}`,
    );
    explanation.push({ id: shot.id, frames: picks, meanRgbDelta: rgbDelta });
  }
  return {
    actorTravelPx: actorTravel,
    propLiftPx: lift,
    lockedFrames: [handoff.grip, handoff.grip + 10],
    explanation,
  };
}

try {
  const { stdout } = await ff("ffprobe", [
    "-v",
    "error",
    "-count_frames",
    "-show_streams",
    "-show_format",
    "-of",
    "json",
    video,
  ]);
  const probe = JSON.parse(stdout);
  const picture = probe.streams.find(
    ({ codec_type }) => codec_type === "video",
  );
  assert.equal(picture.codec_name, "h264");
  assert.equal(picture.width, width);
  assert.equal(picture.height, height);
  assert.equal(picture.avg_frame_rate, `${fps}/1`);
  assert.equal(Number(picture.nb_read_frames), expectedFrames);
  assert.equal(
    Boolean(probe.streams.find(({ codec_type }) => codec_type === "audio")),
    Boolean(data.audioPaths),
  );
  let start = 0;
  const shots = data.plan.scenes.map((shot) => {
    start -= shot.overlapIn;
    const current = { ...shot, start };
    start += shot.duration;
    return current;
  });
  const motion = data.audioPaths ? await verifyStory(shots) : [];
  mkdirSync(stillRoot, { recursive: true });
  const stills = [];
  for (const shot of shots) {
    const selected = [0.16, 0.36, 0.59, 0.82].map(
      (p) => shot.start + Math.round((shot.duration - 1) * p),
    );
    const motionStart =
      data.plan.id === "visual-gallery" ? shot.start + 1 : selected[0];
    const pair = diff(await frame(motionStart), await frame(selected[2]));
    assert(
      pair > 0.025,
      `Fixture ${shot.id} should have visibly different decoded frames`,
    );
    if (Array.isArray(motion)) motion.push({ id: shot.id, meanRgbDelta: pair });
    for (const f of selected) {
      const file = `${shot.id}-${f}.png`;
      const path = join(stillRoot, file);
      const quality = data.audioPaths
        ? []
        : ["-vf", "scale=540:960:flags=area"];
      try {
        if (!readFileSync(path).length) throw new Error("empty still");
      } catch {
        await ff("ffmpeg", [
          "-v",
          "error",
          "-y",
          "-ss",
          frameTime(f),
          "-i",
          video,
          "-frames:v",
          "1",
          ...quality,
          "-update",
          "1",
          path,
        ]);
      }
      stills.push({ scene: shot.id, frame: f, file });
    }
  }
  const evidence = {
    episode: data.plan.id,
    mode,
    width,
    height,
    fps,
    frames: expectedFrames,
    sha256: sha256(video),
    motion,
    stills,
  };
  writeFileSync(
    join(directory, `phase3-verification-${mode}.json`),
    JSON.stringify(evidence, null, 2) + "\n",
  );
  if (!data.audioPaths)
    writeFileSync(join(directory, `ffprobe-${mode}.json`), stdout + "\n");
  console.log(
    `${data.plan.id} ${mode}: ${width}×${height} at ${fps} FPS, ${expectedFrames} decoded frames, ${stills.length} verified stills`,
  );
  if (!Array.isArray(motion)) console.log(JSON.stringify(motion, null, 2));
} finally {
  release();
}
