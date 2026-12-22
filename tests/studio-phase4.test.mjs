import {
  mkdtempSync,
  rmSync,
  cpSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { it, expect } from "vitest";
import {
  discoverManifests,
  loadStudioEpisodes,
  studioRegistration,
} from "../scripts/studio-catalog.mjs";
import {
  loadEpisode,
  assertApprovedPreview,
} from "../scripts/episode-input.mjs";
import { locateScene } from "../scripts/episode-locate.mjs";

const cinematic = "episodes/phase-3/clay-pot-cinematic";
const legacy = "episodes/phase-2/clay-pot-cooling";

it("discovers manifests into stable brand and legacy registrations", () => {
  const catalog = loadStudioEpisodes("episodes");
  const film = catalog.find(
    ({ registration }) => registration.episodeId === "clay-pot-cinematic",
  );
  expect(film.registration).toMatchObject({
    id: "Episode-clay-pot-cinematic",
    folder: "Marma360",
  });
  expect(
    catalog.find(
      ({ registration }) => registration.episodeId === "lantern-relay",
    ).registration.folder,
  ).toBe("Legacy-Fixtures");
  expect(
    catalog.some(
      ({ registration }) => registration.id === "CharacterMotionAndSets",
    ),
  ).toBe(true);
  expect(new Set(catalog.map(({ registration }) => registration.id)).size).toBe(
    catalog.length,
  );
  expect(discoverManifests("episodes").length).toBe(catalog.length);
});

it("uses episode-specific media references even for the same reused source narration", () => {
  const first = loadEpisode(join(legacy, "episode.json"));
  const second = loadEpisode(join(cinematic, "episode.json"));
  expect(first.alignment.voiceSha256).toBe(second.alignment.voiceSha256);
  expect(first.inputs.media.audio).toMatch(/^episodes\/clay-pot-cooling\//);
  expect(second.inputs.media.audio).toMatch(/^episodes\/clay-pot-cinematic\//);
  expect(first.inputs.media.audio).not.toBe(second.inputs.media.audio);
});

it("isolates a scene correction, preserves unchanged audio and detects invalidated approval", () => {
  const temp = mkdtempSync(join(tmpdir(), "creatorflow-correction-test-"));
  try {
    cpSync(cinematic, join(temp, "film"), { recursive: true });
    cpSync(legacy, join(temp, "legacy"), { recursive: true });
    const path = join(temp, "film", "episode.json");
    const otherPath = join(temp, "legacy", "episode.json");
    const before = loadEpisode(path),
      other = loadEpisode(otherPath);
    const planPath = join(temp, "film", "scene-plan.json");
    const plan = JSON.parse(readFileSync(planPath, "utf8"));
    plan.scenes[0].payload.camera[0].value.x = 1;
    writeFileSync(planPath, JSON.stringify(plan));
    const after = loadEpisode(path);
    expect(after.digest).not.toBe(before.digest);
    expect(studioRegistration(after).id).toBe(studioRegistration(before).id);
    expect(after.inputs.media.audio).toBe(before.inputs.media.audio);
    expect(loadEpisode(otherPath).digest).toBe(other.digest);
    const old = {
      decision: "approved",
      previewSha256: "clip",
      inputsSha256: before.digest,
    };
    expect(() => assertApprovedPreview(old, old, "clip", after.digest)).toThrow(
      /exact current preview/,
    );
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

it("locates both shots in a cross-dissolve without guessing an edit target", () => {
  const plan = {
    viewport: { fps: 30 },
    scenes: [
      { id: "a", duration: 100, overlapIn: 0 },
      { id: "b", duration: 80, overlapIn: 10 },
    ],
  };
  expect(locateScene(plan, { at: "3.2" })).toEqual([
    { id: "a", label: "a", start: 0, end: 100, frame: 96, localFrame: 96 },
    { id: "b", label: "b", start: 90, end: 170, frame: 96, localFrame: 6 },
  ]);
  expect(locateScene(plan, { scene: "b" })[0].start).toBe(90);
  expect(() => locateScene(plan, { at: "NaN" })).toThrow();
});

it("fails clearly on duplicate IDs rather than overriding another episode", () => {
  const temp = mkdtempSync(join(tmpdir(), "creatorflow-duplicates-"));
  try {
    mkdirSync(join(temp, "assets"));
    cpSync("episodes/phase-1/lantern-relay", join(temp, "a"), {
      recursive: true,
    });
    cpSync("episodes/phase-1/lantern-relay", join(temp, "b"), {
      recursive: true,
    });
    expect(() => loadStudioEpisodes(temp)).toThrow(
      /Duplicate stable composition ID/,
    );
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
