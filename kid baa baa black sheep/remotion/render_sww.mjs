import { join } from "node:path";
import { mkdirSync, readFileSync } from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";

const mode = process.argv[2] ?? "stills"; // "stills" | "preview" | "full" | "full-nocaptions"
const noCaptions = mode === "full-nocaptions";
const projectDir = join(process.cwd(), "kid baa baa black sheep", "remotion");
const entryPoint = join(projectDir, "src", "Root.tsx");
const publicDir = join(projectDir, "public");
const outDir = join(process.cwd(), "kid baa baa black sheep", "sww_output");
mkdirSync(outDir, { recursive: true });
const timelineData = JSON.parse(readFileSync(join(projectDir, "src", "timeline.json"), "utf8"));
const inputProps = noCaptions ? { ...timelineData, showCaptions: false } : timelineData;

console.log("Bundling StoryWonderWorld Remotion project...");
const serveUrl = await bundle({
  entryPoint,
  publicDir,
  enableCaching: true,
});

const browserExecutable =
  process.env.CREATORFLOW_BROWSER_EXECUTABLE ??
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const composition = await selectComposition({
  serveUrl,
  id: "StoryWonderWorld",
  browserExecutable,
  inputProps,
});
console.log(`Composition ready: ${composition.width}x${composition.height} @ ${composition.fps}fps, ${composition.durationInFrames} frames (${(composition.durationInFrames / composition.fps).toFixed(2)}s) | captions=${!noCaptions}`);

if (mode === "stills") {
  const data = timelineData;
  const picks = [
    ["s01_intro", data.scenes[0].startFrame + 35],
    ["s02_sparkles", data.scenes[1].startFrame + Math.floor(data.scenes[1].durationInFrames * 0.7)],
    ["portal_in_mid", data.portalInStartFrame + Math.floor(data.portalInDurationFrames * 0.45)],
    ["s03_farm", data.scenes[2].startFrame + 60],
    ["s06_count_3", data.scenes[5].startFrame + data.scenes[5].durationInFrames - 18],
    ["s07_farmer", data.scenes[6].startFrame + 45],
    ["s09_boy", data.scenes[8].startFrame + 45],
    ["portal_out_mid", data.portalOutStartFrame + Math.floor(data.portalOutDurationFrames * 0.5)],
    ["s12_moral", data.scenes[11].startFrame + 55],
    ["s13_goodbye", data.scenes[12].startFrame + 45],
    ["s14_logo", data.scenes[13].startFrame + 45],
  ];
  const stillsDir = join(outDir, "stills");
  mkdirSync(stillsDir, { recursive: true });
  for (const [name, frame] of picks) {
    const out = join(stillsDir, `${name}.png`);
    await renderStill({
      composition,
      serveUrl,
      browserExecutable,
      inputProps,
      frame: Math.max(0, Math.min(composition.durationInFrames - 1, frame)),
      output: out,
      scale: 0.5,
    });
    console.log(`Still saved: ${name}.png (frame ${frame})`);
  }
} else {
  const isPreview = mode === "preview";
  const output = join(
    outDir,
    isPreview
      ? "story_wonder_world_preview.mp4"
      : noCaptions
        ? "story_wonder_world_nocaptions_raw.mp4"
        : "story_wonder_world_final_raw.mp4",
  );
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
    scale: isPreview ? 1 / 3 : 1,
    concurrency: 1,
    outputLocation: output,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 10) * 10;
      if (pct > lastPct) {
        lastPct = pct;
        console.log(`Render ${pct}%`);
      }
    },
  });
  console.log("Rendered:", output);
}
