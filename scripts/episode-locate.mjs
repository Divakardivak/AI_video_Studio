import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { loadStudioEpisodes } from "./studio-catalog.mjs";

export function locateScene(plan, target) {
  let cursor = 0;
  const scenes = plan.scenes.map((shot) => {
    const start = cursor - shot.overlapIn;
    cursor = start + shot.duration;
    return { id: shot.id, label: shot.label ?? shot.id, start, end: cursor };
  });
  if (target.scene) {
    const result = scenes.find(({ id }) => id === target.scene);
    if (!result) throw new Error(`Unknown scene: ${target.scene}`);
    return [result];
  }
  const seconds = Number(target.at);
  if (
    (typeof target.at !== "string" && typeof target.at !== "number") ||
    (typeof target.at === "string" && !/^\d+(?:\.\d+)?$/.test(target.at)) ||
    !Number.isFinite(seconds) ||
    seconds < 0
  )
    throw new Error("Supply a scene ID or a nonnegative number of seconds");
  const frame = Math.floor(seconds * plan.viewport.fps + 1e-8);
  const matches = scenes.filter(
    ({ start, end }) => frame >= start && frame < end,
  );
  if (!matches.length) throw new Error("Timestamp is outside the episode");
  return matches.map((shot) => ({
    ...shot,
    frame,
    localFrame: frame - shot.start,
  }));
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { scene: { type: "string" }, at: { type: "string" } },
  });
  if (
    positionals.length !== 1 ||
    Number(Boolean(values.scene)) + Number(values.at !== undefined) !== 1
  )
    throw new Error(
      "Usage: npm run episode:locate -- <episode ID> --scene <scene ID> or --at <seconds>",
    );
  const root = fileURLToPath(new URL("../", import.meta.url));
  const episode = loadStudioEpisodes(join(root, "episodes")).find(
    ({ request }) => request.plan.id === positionals[0],
  );
  if (!episode) throw new Error(`Unknown episode: ${positionals[0]}`);
  console.log(
    JSON.stringify(
      {
        episode: positionals[0],
        scenes: locateScene(episode.request.plan, values),
      },
      null,
      2,
    ),
  );
}
