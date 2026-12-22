import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { ff, measureLoudness, readAudio } from "./audio.mjs";
import { loadEpisode, sha256 } from "./episode-input.mjs";
import { acquireRenderLock } from "./render-files.mjs";

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: { episode: { type: "string" }, group: { type: "string" } },
});
const root = fileURLToPath(new URL("../", import.meta.url));
const request = loadEpisode(
  resolve(
    root,
    options.episode ?? "episodes/phase-2/clay-pot-cooling/episode.json",
  ),
);
assert(request.audioPaths, "Expected an episode with narration");
const mode = positionals[0] ?? "preview";
assert(
  ["preview", "full"].includes(mode) && positionals.length <= 1,
  "Expected preview or full",
);
const artifactRoot = join(root, "artifacts");
assert(
  !options.group || /^[a-z][a-z0-9-]{0,40}$/.test(options.group),
  "Invalid output group",
);
const directory = join(
  artifactRoot,
  options.group ?? request.manifest.artifactGroup,
  request.plan.id,
);
const { width, height, fps } = request.plan.viewport;
const motionWidth = width / 3;
const motionHeight = height / 3;
const preview = join(directory, `${request.plan.id}-preview.mp4`);
const video =
  mode === "full" ? join(directory, `${request.plan.id}.mp4`) : preview;
const frames = Math.round(request.duration * fps);
const time = (frame) => (frame / fps).toFixed(6);
const release = acquireRenderLock(artifactRoot);

async function probe(path, w, h) {
  const { stdout } = await ff("ffprobe", [
    "-v",
    "error",
    "-count_frames",
    "-show_streams",
    "-show_format",
    "-of",
    "json",
    path,
  ]);
  const result = JSON.parse(stdout);
  const picture = result.streams.find(
    ({ codec_type }) => codec_type === "video",
  );
  const audio = result.streams.find(({ codec_type }) => codec_type === "audio");
  assert.equal(result.streams.length, 2);
  assert.equal(picture.codec_name, "h264");
  assert.equal(picture.width, w);
  assert.equal(picture.height, h);
  assert.equal(picture.avg_frame_rate, `${fps}/1`);
  assert.equal(Number(picture.nb_read_frames), frames);
  assert.equal(audio.codec_name, "aac");
  assert(
    Math.abs(Number(audio.duration) - request.duration) < 0.075,
    "Audio and picture streams have different durations",
  );
  assert(
    Math.abs(Number(result.format.duration) - request.duration) < 0.075,
    "Container duration differs from timeline",
  );
  return result;
}

async function decode(path, frame) {
  const { stdout } = await ff(
    "ffmpeg",
    [
      "-v",
      "error",
      "-ss",
      time(frame),
      "-i",
      path,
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
  return stdout;
}

function delta(a, b, region = { x: 0, y: 0, w: motionWidth, h: motionHeight }) {
  let diff = 0;
  for (let row = region.y; row < region.y + region.h; row++) {
    for (
      let i = (row * motionWidth + region.x) * 3;
      i < (row * motionWidth + region.x + region.w) * 3;
      i++
    )
      diff += Math.abs(a[i] - b[i]);
  }
  return diff / (region.w * region.h * 3);
}

function centroid(image, region, pixel) {
  let count = 0,
    x = 0,
    y = 0;
  for (let row = region.y; row < region.y + region.h; row++) {
    for (let col = region.x; col < region.x + region.w; col++) {
      const i = (row * motionWidth + col) * 3;
      if (pixel(image[i], image[i + 1], image[i + 2])) {
        count++;
        x += col;
        y += row;
      }
    }
  }
  assert(count > 6, "Color-coded feature missing from the decoded frame");
  return { x: x / count, y: y / count, count };
}

function correlation(source, mixed, delay = 0) {
  let a = 0,
    b = 0,
    ab = 0,
    n = 0;
  for (let i = 2400; i < source.length - 4800; i += 17) {
    if (Math.abs(source[i]) < 0.028) continue;
    a += source[i] * source[i];
    b += mixed[i + delay] * mixed[i + delay];
    ab += source[i] * mixed[i + delay];
    n++;
  }
  assert(n > 200, "Too little speech energy to check synchronization");
  return ab / Math.sqrt(a * b);
}

try {
  const report = await probe(
    video,
    mode === "full" ? width : motionWidth,
    mode === "full" ? height : motionHeight,
  );
  const loudness = await measureLoudness(video);
  assert(
    Math.abs(loudness.input_i + 14) < 0.85,
    `Encoded loudness is ${loudness.input_i} LUFS`,
  );
  assert(
    loudness.input_tp <= -1,
    `Encoded true peak is ${loudness.input_tp} dBTP`,
  );
  const voice = await readAudio(request.audioPaths.voice);
  const mixed = await readAudio(video);
  const aligned = correlation(voice, mixed);
  assert(
    aligned > 0.77,
    `Encoded audio diverges from the aligned voice, correlation ${aligned}`,
  );
  let start = 0;
  const shots = request.plan.scenes.map((scene) => {
    start -= scene.overlapIn;
    const shot = { ...scene, start };
    start += scene.duration;
    return shot;
  });
  const checks = [];
  if (request.plan.id === "clay-pot-cooling") {
    const [hook, pore, heat, air] = shots;
    const motion = hook.payload.interactions[0];
    const before = await decode(video, motion.grip);
    const lifted = await decode(video, motion.grip + 15);
    const background = { x: 12, y: 188, w: 55, h: 30 };
    const cupRegion = { x: 204, y: 354, w: 28, h: 76 };
    const steel = (r, g, b) =>
      g > 136 && b > 125 && r >= 105 && b >= r && g - r > 10 && g - r < 65;
    const lift =
      centroid(before, cupRegion, steel).y -
      centroid(lifted, cupRegion, steel).y;
    const lockedBackground = delta(before, lifted, background);
    assert(
      lift > 12,
      `Cup did not rise in the locked frame, measured ${lift}px`,
    );
    assert(
      lockedBackground < 2,
      `Background moved during cup test, RGB change ${lockedBackground}`,
    );
    checks.push({
      id: "locked-cup-lift",
      frames: [motion.grip, motion.grip + 15],
      liftPx: lift,
      backgroundMeanRgbDelta: lockedBackground,
    });
    const walkAction = hook.payload.actors[0].actions.find(
      ({ kind }) => kind === "walk",
    );
    const walkFrames = [0.2, 0.87].map((p) =>
      Math.round(walkAction.start + p * (walkAction.end - walkAction.start)),
    );
    const firstWalk = await decode(video, walkFrames[0]);
    const lastWalk = await decode(video, walkFrames[1]);
    const actorRegion = { x: 62, y: 373, w: 130, h: 50 };
    const teal = (r, g, b) =>
      g > 72 && g < 164 && g - r > 23 && g - b > 1 && g - b < 75;
    const walk =
      centroid(lastWalk, actorRegion, teal).x -
      centroid(firstWalk, actorRegion, teal).x;
    assert(walk > 20, `Character did not advance, measured ${walk}px`);
    checks.push({
      id: "locked-character-walk",
      frames: walkFrames,
      advancePx: walk,
    });
    for (const shot of [pore, heat, air]) {
      const range = [
        shot.start + Math.round(shot.duration * 0.18),
        shot.start + Math.round(shot.duration * 0.72),
      ];
      const difference = delta(
        await decode(video, range[0]),
        await decode(video, range[1]),
        { x: 32, y: 224, w: 290, h: 200 },
      );
      assert(
        difference > 0.13,
        `${shot.id} does not show independent diagram motion`,
      );
      checks.push({
        id: shot.id,
        frames: range,
        diagramMeanRgbDelta: difference,
      });
    }
  }

  if (request.plan.id === "why-ice-floats") {
    assert(frames >= fps * 45, "The owner's 45-second minimum was not met");
    const hook = shots[0];
    const handoff = hook.payload.interactions[0].release;
    const ice = { x: 213, y: 286, w: 95, h: 103 };
    const fixedWall = { x: 14, y: 450, w: 66, h: 30 };
    const pairs = [
      ["locked-ice-drop", handoff + 2, handoff + 30],
      ["locked-ice-rebound", handoff + 30, handoff + 57],
    ];
    for (const [id, a, b] of pairs) {
      const first = await decode(video, a);
      const second = await decode(video, b);
      const iceMeanRgbDelta = delta(first, second, ice);
      const backgroundMeanRgbDelta = delta(first, second, fixedWall);
      assert(iceMeanRgbDelta > 2, `${id} has too little decoded ice motion`);
      assert(
        backgroundMeanRgbDelta < 3 && iceMeanRgbDelta > 2 * backgroundMeanRgbDelta,
        `${id} background moved too much (ice RGB ${iceMeanRgbDelta}, background RGB ${backgroundMeanRgbDelta})`,
      );
      checks.push({
        id,
        frames: [a, b],
        iceMeanRgbDelta,
        backgroundMeanRgbDelta,
      });
    }
    for (const shot of shots.slice(1, 4)) {
      const range = [
        shot.start + Math.round(shot.duration * 0.12),
        shot.start + Math.round(shot.duration * 0.73),
      ];
      const diagramMeanRgbDelta = delta(
        await decode(video, range[0]),
        await decode(video, range[1]),
        { x: 23, y: 211, w: 315, h: 234 },
      );
      assert(diagramMeanRgbDelta > 0.85, `${shot.id} did not animate`);
      checks.push({ id: shot.id, frames: range, diagramMeanRgbDelta });
    }
  }

  const stills = join(directory, `stills-${mode}`);
  mkdirSync(stills, { recursive: true });
  let captionObservations = 0;
  const parity = [];
  for (const shot of shots) {
    const chosen = [0.16, 0.36, 0.59, 0.82].map(
      (ratio) => shot.start + Math.round((shot.duration - 1) * ratio),
    );
    for (const frame of chosen) {
      await ff("ffmpeg", [
        "-v",
        "error",
        "-y",
        "-ss",
        time(frame),
        "-i",
        video,
        "-frames:v",
        "1",
        "-update",
        "1",
        join(stills, `${shot.id}-${frame}.png`),
      ]);
      const milliseconds = (frame / fps) * 1000;
      if (
        request.inputs.media.captions.some(
          ({ words }) =>
            words[0].startMs <= milliseconds &&
            words.at(-1).endMs > milliseconds,
        )
      )
        captionObservations++;
    }
    if (mode === "full") {
      const frame = chosen[1];
      const diff = delta(
        await decode(video, frame),
        await decode(preview, frame),
      );
      assert(diff < 6, `Preview/final composition mismatch at frame ${frame}`);
      parity.push({ frame, meanRgbDelta: diff });
    }
  }
  assert(
    captionObservations >= shots.length,
    "Too few extracted frames intersect timed captions",
  );
  if (mode === "full") {
    await ff("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-ss",
      time(shots[0].start + 38),
      "-i",
      video,
      "-frames:v",
      "1",
      "-update",
      "1",
      join(directory, "thumbnail.png"),
    ]);
  }
  const evidence = {
    mode,
    sha256: sha256(video),
    durationSeconds: request.duration,
    frames,
    loudness: {
      integratedLufs: loudness.input_i,
      truePeakDbtp: loudness.input_tp,
    },
    waveformCorrelation: aligned,
    checks,
    captionStillCount: captionObservations,
    previewParity: parity,
  };
  writeFileSync(
    join(directory, `ffprobe-${mode}.json`),
    JSON.stringify(report, null, 2) + "\n",
  );
  writeFileSync(
    join(directory, `verification-${mode}.json`),
    JSON.stringify(evidence, null, 2) + "\n",
  );
  console.log(JSON.stringify(evidence, null, 2));
} finally {
  release();
}
