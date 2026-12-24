import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const id = process.argv[2] || "sheep-demo-10s";
const outDir = join(ROOT, "renders", id);
const videoPath = join(outDir, `${id}.mp4`);
const stillsDir = join(outDir, "stills");
mkdirSync(stillsDir, { recursive: true });

if (!existsSync(videoPath)) throw new Error(`Missing rendered video: ${videoPath}`);

const ffmpeg = execFileSync(
  "python",
  ["-c", "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"],
  { encoding: "utf8" },
).trim();

const probe = spawnSync(ffmpeg, ["-hide_banner", "-i", videoPath], { encoding: "utf8" });
const info = probe.stderr;
const durMatch = info.match(/Duration:\s*(\d+:\d+:\d+(?:\.\d+)?)/);
const resMatch = info.match(/Video:.*?(\d{3,4}x\d{3,4}).*?(\d+(?:\.\d+)?)\s*fps/);
const hasAudio = /Audio:/.test(info);

console.log(`Video   : ${videoPath}`);
console.log(`Size MB : ${(readFileSync(videoPath).length / (1024 * 1024)).toFixed(2)}`);
console.log(`Duration: ${durMatch ? durMatch[1] : "unknown"}`);
console.log(`Video   : ${resMatch ? `${resMatch[1]} @ ${resMatch[2]} fps` : "unknown"}`);
console.log(`Audio   : ${hasAudio ? "present" : "MISSING"}`);

const sampleTimes = [0.6, 2.5, 5.2, 7.6, 9.2];
const extracted = [];
for (const sec of sampleTimes) {
  const out = join(stillsDir, `frame_${sec.toFixed(1).replace(".", "p")}s.png`);
  const r = spawnSync(ffmpeg, ["-y", "-hide_banner", "-v", "error", "-ss", String(sec), "-i", videoPath, "-frames:v", "1", out], {
    encoding: "utf8",
  });
  if (r.status === 0 && existsSync(out)) {
    extracted.push(out);
    console.log(`Still saved: ${out}`);
  }
}

writeFileSync(
  join(outDir, "verification.json"),
  JSON.stringify(
    {
      videoPath,
      sizeMB: Number((readFileSync(videoPath).length / (1024 * 1024)).toFixed(2)),
      duration: durMatch ? durMatch[1] : null,
      resolution: resMatch ? resMatch[1] : null,
      fps: resMatch ? Number(resMatch[2]) : null,
      hasAudio,
      stills: extracted,
    },
    null,
    2,
  ) + "\n",
);
