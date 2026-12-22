import { createHash } from "node:crypto";
import {
  closeSync,
  mkdirSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

export function acquireRenderLock(directory) {
  mkdirSync(directory, { recursive: true });
  const lock = join(directory, "render.lock");
  let handle;
  try {
    handle = openSync(lock, "wx");
  } catch (error) {
    if (error.code === "EEXIST")
      throw new Error(
        `A render or still batch is active, or an interrupted job left ${lock}`,
        { cause: error },
      );
    throw error;
  }
  try {
    writeFileSync(
      handle,
      JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }),
    );
  } catch (error) {
    rmSync(lock, { force: true });
    throw error;
  } finally {
    closeSync(handle);
  }
  return () => rmSync(lock, { force: true });
}

export function assertPinnedCast(root, cast) {
  const dir = join(root, "packages/animation-2d/src");
  const registered = new Map([
    ["courier", ["rig.json", "character.tsx"]],
    ["courtyard-human", ["human-rig.json", "human.tsx"]],
    ["cinematic-human", ["cinematic-rig.json", "cinematic-human.tsx"]],
  ]);
  const checked = new Map();
  for (const { rig: id, rigVersion, assetHash } of cast.characters) {
    const pair = registered.get(id);
    if (!pair) throw new Error(`Unknown cast rig: ${id}`);
    if (!checked.has(id)) {
      const [metadata, source] = pair;
      const rig = JSON.parse(readFileSync(join(dir, metadata), "utf8"));
      const art = readFileSync(join(dir, source), "utf8").replace(
        /\r\n/g,
        "\n",
      );
      const hash = createHash("sha256")
        .update(JSON.stringify(rig))
        .update("\0")
        .update(art)
        .digest("hex");
      checked.set(id, { hash, version: rig.version });
    }
    const { hash, version } = checked.get(id);
    if (rigVersion !== version || assetHash !== hash)
      throw new Error(`Cast manifest does not match pinned artwork for ${id}`);
  }
}
