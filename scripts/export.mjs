import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadEpisode, sha256 } from "./episode-input.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const {
  values: { episode, approval },
} = parseArgs({
  options: { episode: { type: "string" }, approval: { type: "string" } },
});
if (!episode || !approval)
  throw new Error(
    "Usage: npm run export -- --episode <manifest> --approval <owner approval>",
  );
const manifest = resolve(root, episode);
const request = loadEpisode(manifest);
if (!request.audioPaths || !request.release)
  throw new Error(
    "An approved production manifest with narration and release materials is required",
  );
assert.deepEqual(
  [
    request.plan.viewport.width,
    request.plan.viewport.height,
    request.plan.viewport.fps,
  ],
  [1080, 1920, 30],
  "Release must use 1080×1920 at 30 FPS",
);
function run(...args) {
  execFileSync(process.execPath, args, { cwd: root, stdio: "inherit" });
}
run(
  "scripts/render.mjs",
  "full",
  "--episode",
  manifest,
  "--approval",
  resolve(root, approval),
);
run("scripts/verify-episode.mjs", "full", "--episode", manifest);
const directory = join(
  root,
  "artifacts",
  request.manifest.artifactGroup,
  request.plan.id,
);
const media = join(directory, `${request.plan.id}.mp4`);
const verification = JSON.parse(
  readFileSync(join(directory, "verification-full.json"), "utf8"),
);
assert.equal(
  verification.sha256,
  sha256(media),
  "Verification must describe the exact rendered MP4",
);
assert(
  verification.previewParity.length,
  "The final and reviewed preview must be comparable",
);
copyFileSync(request.release.metadata, join(directory, "publishing.json"));
copyFileSync(request.release.credits, join(directory, "ASSET_CREDITS.md"));
copyFileSync(resolve(root, approval), join(directory, "owner-approval.json"));
const names = [
  `${request.plan.id}.mp4`,
  "thumbnail.png",
  "publishing.json",
  "ASSET_CREDITS.md",
  "ffprobe-full.json",
  "verification-full.json",
  ...["ta", "en", "bilingual"].flatMap((mode) =>
    ["srt", "vtt"].map((extension) => `subtitles-${mode}.${extension}`),
  ),
];
writeFileSync(
  join(directory, "export-manifest.json"),
  JSON.stringify(
    {
      episode: request.plan.id,
      approvalSha256: sha256(resolve(root, approval)),
      outputs: Object.fromEntries(
        names.map((name) => [name, sha256(join(directory, name))]),
      ),
      distribution: "Owner-managed local export",
    },
    null,
    2,
  ) + "\n",
);
console.log(`Verified local export in ${directory}`);
