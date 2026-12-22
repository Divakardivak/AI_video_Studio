import {
  existsSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
} from "node:fs";
import { join } from "node:path";
import { loadEpisode } from "./episode-input.mjs";

export const studioFolders = [
  "Components",
  "Marma360",
  "PickPannu",
  "Legacy-Fixtures",
];
const filmFolders = { marma360: "Marma360", pickpannu: "PickPannu" };
const galleryIds = {
  "visual-gallery": "VisualLibraryMarma360",
  "character-motion": "CharacterMotionAndSets",
};

export function discoverManifests(directory) {
  const found = [];
  for (const entry of readdirSync(directory, { withFileTypes: true }).sort(
    (a, b) => a.name.localeCompare(b.name),
  )) {
    if (
      entry.name.startsWith(".") ||
      ["assets", "review", "node_modules"].includes(entry.name)
    )
      continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) found.push(...discoverManifests(path));
    else if (entry.isFile() && entry.name === "episode.json") found.push(path);
  }
  return found;
}

export function studioRegistration(request) {
  const { plan, manifest, inputs } = request;
  if (!Object.hasOwn(filmFolders, plan.brand))
    throw new Error(`Unknown Studio brand: ${plan.brand}`);
  const choice = manifest.studio?.folder;
  const folder =
    choice === "brand"
      ? filmFolders[plan.brand]
      : choice === "legacy" ||
          (!choice && ["phase-1", "phase-2"].includes(manifest.artifactGroup))
        ? "Legacy-Fixtures"
        : choice === "components" ||
            (!choice && !manifest.media && manifest.artifactGroup === "phase-3")
          ? "Components"
          : filmFolders[plan.brand];
  return {
    id: Object.hasOwn(galleryIds, plan.id)
      ? galleryIds[plan.id]
      : `Episode-${plan.id}`,
    episodeId: plan.id,
    title:
      manifest.studio?.title ||
      inputs.typography.opening ||
      plan.id
        .split("-")
        .map((word) => word[0]?.toUpperCase() + word.slice(1))
        .join(" "),
    folder,
    input: inputs,
  };
}

export function loadStudioEpisodes(directory) {
  const entries = new Set(["VisualLibraryPickPannu"]);
  return discoverManifests(directory).map((path) => {
    try {
      const request = loadEpisode(path);
      const registration = studioRegistration(request);
      if (entries.has(registration.id))
        throw new Error(`Duplicate stable composition ID: ${registration.id}`);
      entries.add(registration.id);
      return { request, registration };
    } catch (error) {
      throw new Error(`Cannot register ${path}: ${error.message}`, {
        cause: error,
      });
    }
  });
}

export function updateGenerated(path, content) {
  if (existsSync(path) && readFileSync(path, "utf8") === content) return false;
  const staged = `${path}.${process.pid}.tmp`;
  writeFileSync(staged, content);
  renameSync(staged, path);
  return true;
}
