import { spawn } from "node:child_process";
import { cpSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { acquireRenderLock, assertPinnedCast } from "./render-files.mjs";
import { prepareEpisodeMix, stageEpisodeMix } from "./episode-media.mjs";
import {
  loadStudioEpisodes,
  studioFolders,
  updateGenerated,
} from "./studio-catalog.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const { values: options } = parseArgs({
  options: {
    prepare: { type: "boolean" },
    port: { type: "string", default: "3100" },
  },
});
if (!/^\d{4,5}$/.test(options.port) || Number(options.port) > 65535)
  throw new Error("Expected a local Studio port");
const artifacts = join(root, "artifacts");
const studio = join(artifacts, "studio-catalog");
const publicDirectory = join(studio, "public");
mkdirSync(publicDirectory, { recursive: true });
const release = acquireRenderLock(artifacts);
try {
  const entries = loadStudioEpisodes(join(root, "episodes"));
  cpSync(join(root, "public"), publicDirectory, { recursive: true });
  for (const { request } of entries) {
    assertPinnedCast(root, request.cast);
    stageEpisodeMix(
      publicDirectory,
      request,
      await prepareEpisodeMix(request, join(artifacts, "render-cache")),
    );
  }
  const registrations = entries.map(({ registration }) => registration);
  updateGenerated(
    join(studio, "catalog.json"),
    JSON.stringify(registrations, null, 2) + "\n",
  );
  // Literal declarations let Studio find each composition and edit its draft props.
  const compositions = [
    ...registrations,
    { id: "VisualLibraryPickPannu", folder: "PickPannu", input: {} },
  ];
  const folders = studioFolders.flatMap((folder) => [
    `  <Folder name=${JSON.stringify(folder)}>`,
    ...compositions
      .filter((entry) => entry.folder === folder)
      .map(({ id, input }) => {
        const key = JSON.stringify(id);
        const ref = `catalog[${key}]`;
        const media = input.media;
        const props = media
          ? JSON.stringify({
              captionLanguage:
                media.captionMode === "off"
                  ? media.language
                  : media.captionMode,
              showCaptions: media.captionMode !== "off",
              captionStyle: media.captionProfile ?? "standard",
              listeningVolume: 1,
              muteAudio: false,
            })
          : `${ref}.input`;
        return `    <Composition id=${key} component={${media ? `${ref}.Component` : "UniversalVideoComposition"}} {...${ref}.episode.viewport} durationInFrames={${ref}.episode.duration} ${media ? "schema={studioSettingsSchema} " : ""}defaultProps={${props}} />`;
      }),
    "  </Folder>",
  ]);
  updateGenerated(
    join(studio, "entry.tsx"),
    [
      'import { Composition, Folder, registerRoot } from "remotion";',
      'import { prepareStudioCatalog, studioSettingsSchema } from "../../packages/video-engine/src/studio-root";',
      'import { UniversalVideoComposition } from "../../packages/video-engine/src/composition";',
      'import inputs from "./catalog.json";',
      "const catalog = prepareStudioCatalog(inputs);",
      "const StudioRoot = () => (<>",
      ...folders,
      "</>);",
      "registerRoot(StudioRoot);",
      "",
    ].join("\n"),
  );
  console.log(
    `Prepared ${entries.length} episode registrations and the PickPannu gallery variant.`,
  );
} finally {
  release();
}
if (!options.prepare) {
  const cli = join(root, "node_modules", "@remotion", "cli", "remotion-cli.js");
  const child = spawn(
    process.execPath,
    [
      "--import",
      pathToFileURL(join(root, "scripts", "studio-loopback.mjs")).href,
      cli,
      "studio",
      join(studio, "entry.tsx"),
      `--public-dir=${publicDirectory}`,
      `--port=${options.port}`,
      "--no-open",
      "--disable-ask-ai",
      "--disable-git-source",
    ],
    { cwd: root, stdio: "inherit" },
  );
  process.on("SIGINT", () => child.kill("SIGINT"));
  process.on("SIGTERM", () => child.kill("SIGTERM"));
  child.on("exit", (code) => {
    process.exitCode = code ?? 0;
  });
}
