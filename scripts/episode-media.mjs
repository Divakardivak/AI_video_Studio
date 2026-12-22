import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mixAudio } from "./audio.mjs";
import { hashJSON, sha256 } from "./episode-input.mjs";

export async function prepareEpisodeMix(request, cache) {
  if (!request.audioPaths) return undefined;
  mkdirSync(cache, { recursive: true });
  const key = hashJSON([
    request.mixInputKey,
    sha256(fileURLToPath(new URL("./audio.mjs", import.meta.url))),
  ]);
  const directory = join(cache, `mix-${key}`);
  const mixed = join(directory, "mixed.wav");
  const metrics = join(directory, "mix-metrics.json");
  if (existsSync(mixed) && existsSync(metrics)) return { mixed, metrics };
  const scratch = mkdtempSync(join(cache, "mix-work-"));
  try {
    await mixAudio(request.audioPaths, request.duration, scratch);
    rmSync(join(scratch, "unmastered.wav"), { force: true });
    renameSync(scratch, directory);
    return { mixed, metrics };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

export function stageEpisodeMix(publicDirectory, request, prepared) {
  if (!prepared || !request.inputs.media) return;
  const destination = join(publicDirectory, request.inputs.media.audio);
  mkdirSync(dirname(destination), { recursive: true });
  if (existsSync(destination) && sha256(destination) === sha256(prepared.mixed))
    return;
  const temporary = `${destination}.${process.pid}.tmp`;
  try {
    copyFileSync(prepared.mixed, temporary);
    renameSync(temporary, destination);
  } finally {
    rmSync(temporary, { force: true });
  }
}
