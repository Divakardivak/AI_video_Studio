# CreatorFlow AI — Complete From-Scratch Architecture & Build Blueprint

This document specifies every package, schema, validation rule, animation primitive, audio mastering formula, CLI script, Remotion Studio integration, and approval gate required to build **CreatorFlow AI** from scratch without missing any logic.

---

## 1. Core Principles & Tech Stack

- **Runtime & Tooling**: Node.js `>= 22` (ESM `"type": "module"`), npm workspaces (`packages/*`), TypeScript `~5.9.3` (`strict`), ESLint `^10`, Prettier, Vitest `^4.0.0`, Zod.
- **Rendering & Media**: Remotion (`remotion`, `@remotion/cli`, `@remotion/bundler`, `@remotion/renderer`, `@remotion/media`), `@fontsource/noto-sans-tamil`, and Remotion's bundled FFmpeg/FFprobe (`RenderInternals.callFf`).
- **Architecture Constraints**:
  - Local-first React + TypeScript + SVG + Remotion + FFmpeg.
  - **No** custom web dashboard, Express/HTTP backend, SQLite/database, user auth, cloud rendering, 3D engine (Blender/Three.js), or automatic publishing.
  - Primary target: Apple M4 Mac (16 GB RAM), render concurrency `1`, `1080×1920` (9:16) @ `30 FPS` final exports, `360×640` @ `30 FPS` lightweight previews.
  - Two owner approval gates: **Creative Plan Approval** before production assets, and **Preview + Narration Approval** before canonical `1080×1920` export.

---

## 2. Directory & Workspace Layout

```text
package.json                        # Root npm workspace & scripts
tsconfig.json                       # Strict TS config with workspace paths
eslint.config.mjs
brands/
  marma360/brand.json               # Documentary brand tokens (colors, fonts, name, tagline)
  pickpannu/brand.json              # Product explainer brand tokens
packages/
  shared/src/                       # Core schemas, episode compiler, captions, L1–L8 visual registry
    index.ts
    captions.ts
    visual.ts
  animation-2d/src/                 # Deterministic polygon-2d SceneEngine, rigs, motion, sets, art
    index.tsx
    schema.ts
    motion.ts
    rig.json / character.tsx        # Courier rig
    human-rig.json / human.tsx      # Courtyard human rig
    cinematic-rig.json / cinematic-human.tsx  # Configurable cinematic rig
    arctic-rig.json / arctic-human.tsx        # Arctic parka rig with rounded joint caps
    sets.tsx, art.tsx, clay-art.tsx, science.tsx, masonry.tsx, water-art.tsx, arctic.tsx
  video-engine/src/                 # Remotion composition, visual layers, Studio catalog adapter
    index.tsx
    composition.tsx
    visual-components.tsx
    render-input.ts
    studio-root.tsx
    fixture.ts
    gallery.ts
scripts/                            # CLI pipeline: Studio, audio mix, render, verify, export
  studio.mjs
  studio-catalog.mjs
  studio-address.mjs
  studio-loopback.mjs
  studio-remotion.config.mjs
  episode-input.mjs
  episode-media.mjs
  episode-locate.mjs
  audio.mjs
  narration-qa.mjs
  render-files.mjs
  render.mjs
  verify-episode.mjs
  verify-render.mjs
  export.mjs
  align-whisper-fixtures.mjs
episodes/
  phase-1/ ... phase-4/             # Regression fixtures & phase releases
  production/<episode-id>/          # Isolated production episodes
templates/episodes/                 # marma360 & pickpannu starter templates
.agents/
  workflows/01-research.md ... 08-export.md
  skills/creatorflow-episode-craft/SKILL.md
```

---

## 3. `packages/shared` — Schemas, Compiler, Captions & Visual Layers

### 3.1 Core Schemas (`packages/shared/src/index.ts`)
- `identifier`: `/^[a-z][a-z0-9-]{0,47}$/`
- `digest`: `/^[a-f0-9]{64}$/` (SHA-256 hex)
- `frameNumber`: integer `0..10800`
- `point`: `{ x: -1080..1620, y: -960..1920 }`
- `appearanceSchema`:
  - `build`: `"slender" | "broad"`
  - `face`: `"oval" | "angular" | "round"`
  - `hair`: `"bun" | "crop" | "braid" | "waves"`
  - `skin`, `hairColor`, `top`, `lower`: `#RRGGBB`
  - `clothing`: `"drape" | "tunic" | "workwear"`
  - `accessory`: `"none" | "studs" | "glasses" | "scarf"`
  - `height`: `0.88..1.15`
- `castSchema`: `{ version: 1, characters: [{ id, rig, rigVersion, assetHash, appearance? }] }` (1–16 characters).
- `castAppearanceKey(character)`: Returns `JSON.stringify([rig, lowercasedAppearanceValues])` to detect duplicate character appearances within an episode or across registered production episodes.
- `viewport`: `{ width: 240..1920, height: 240..1920, fps: 12..60 }`.
- `episodeSchema`: `{ version: 1, id, brand, viewport, scenes: [1..60] }`, where each scene has `{ id, label?, engine, duration (1..10800), overlapIn (0..120), background: "solid"|"gradient", overlay?: "opening"|"closing", payload, transition?, components? }`.

### 3.2 Canonical Timeline Compiler (`compileEpisode`)
1. Parse `episodeSchema` and `castSchema`; reject duplicate character IDs.
2. Walk `episode.scenes` sequentially, maintaining `duration = 0`, `previousDuration = 0`, `previousOverlap = 0`:
   - Reject duplicate scene IDs.
   - Reject `overlapIn >= scene.duration` or `overlapIn > 0 && overlapIn + previousOverlap >= previousDuration`.
   - Reject any L1–L8 `component` with `end >= scene.duration`.
   - Reject `scene.transition` if `scene.overlapIn === 0`.
   - Compute `start = duration - scene.overlapIn`, compile `scene.payload` via `engines.get(scene.engine).compile(payload, { cast, viewport, duration: scene.duration })`, then update `duration = start + scene.duration`.
3. Reject total `duration > episode.viewport.fps * 180` (max 180 seconds).

### 3.3 Captions & Subtitles (`packages/shared/src/captions.ts`)
- `wordSchema`: `{ text, startMs: 0..180000, endMs: 1..180000 }`.
- `captionSchema`: `{ words: [1..20], translation: string (1..140) }`.
- `captionModeSchema`: `"ta" | "en" | "bilingual" | "off"`.
- **Tamil Line Wrapping (`captionDisplayCues`)**: Uses `Intl.Segmenter("ta", { granularity: "grapheme" })` to split Tamil cues into single lines of at most `21` graphemes (`captionGraphemeCount`).
- **`validateCaptions(captions, durationMs)`**: Verifies every word has `startMs >= previousEnd`, `endMs > startMs`, and `endMs <= durationMs`.
- **`activeCaption(captions, ms)`**: Finds the cue where `ms >= words[0].startMs && ms < words.at(-1).endMs`.
- **`writeSubtitles(captions, mode, language, format)`**: Generates `.srt` (1-indexed, `,` ms separator) and `.vtt` (`WEBVTT`, `.` ms separator) using `captionDisplayCues` and `captionLines`.

### 3.4 Visual Layer Registry (`packages/shared/src/visual.ts`)
- **8 Layers (L1–L8)** across 45 allowlisted `visualNames`:
  - L1 Background: `SolidBackground`, `GradientBackground`, `ImageBackground`, `VideoBackground`, `TextureBackground`
  - L2 Main Visual: `CinematicImage`, `AIVideoClip`, `ProductShowcase`, `ImageSlideshow`, `SplitScreen`, `BeforeAfter`, `AnimatedMap`
  - L3 Commentary: `Arrow`, `Spotlight`, `Highlight`, `FactCallout`, `LocationMarker`, `FeaturePointer`
  - L4 Atmosphere: `Vignette`, `ColorOverlay`, `LightLeak`, `FilmGrain`, `Particles`, `Fog`
  - L5 Typography: `HookText`, `CinematicTitle`, `KineticText`, `FactReveal`, `NumberCounter`, `PriceReveal`, `FeatureList`, `CallToAction`
  - L6 Captions: `WordByWordCaption`, `HighlightedCaption`, `BilingualCaption`, `KaraokeCaption`
  - L7 Branding: `BrandLogo`, `Watermark`, `SocialHandle`, `AffiliateDisclosure`, `AIContentDisclosure`
  - L8 Transitions: `Fade`, `CrossDissolve`, `ZoomTransition`, `SlideTransition`
- **Safe Area (`safeBox`)**: `x: 6..90`, `y: 6..90`, `w: 4..88`, `h: 4..88`, `x + w <= 94`, `y + h <= 94` (enforces 6% outer margin on all non-L1/L4 elements).

---

## 4. `packages/animation-2d` — Deterministic Polygon 2D Engine

### 4.1 Scene Payload Schema (`packages/animation-2d/src/schema.ts`)
- `sceneSchema`:
  - `version: 1`, `environment: identifier`, `masonryArt?`
  - `camera`: keyframe track `[{ frame, value: { x: -360..360, y: -540..540, zoom: 1..2.2, rotate?: -12..12, shot?: "wide"|"medium"|"close-up"|"tracking"|"detail", follow?: identifier } }]`
  - `actors`: max 6 actors, each with `id`, `path` keyframe track (`Point`), `facing?: "left"|"right"`, `posture?: "standing"|"seated"`, `expressions` track (`"neutral"|"surprised"|"concerned"|"smile"`), `actions` (`"idle"|"walk"|"run"|"wave"|"point"|"sit"|"stand"|"turn"`).
  - `props`: max 10 props (`{ id, asset, anchor, visibleUntil? }`).
  - `interactions`: max 12 handoffs (`{ actor, prop, reach, grip, release, retract, carry: Point, place: identifier, drink?: { start, end } }`).
  - `diagrams`: max 8 animated diagrams (`{ asset, anchor, start, end, visibleUntil? }`).

### 4.2 Semantic Validation (`packages/animation-2d/src/index.tsx`)
Before compiling any scene:
1. Verify `environment` exists in `environments` map and `masonryArt` is provided if required.
2. Verify every actor's `rig`, `rigVersion`, and `assetHash` match the pinned rig digest (`rigs` map). Verify `appearance` is present iff the rig is `cinematic-human` or `arctic-human`.
3. Verify `path` and `expressions` start at frame `0`, are strictly increasing, `< duration`, and all `path` points stay within world bounds `x in [28, 510]`, `y in [270, 850]`.
4. Verify non-overlapping `locomotion` actions and non-overlapping `hand` actions (`wave`/`point` + `reach..retract` interactions).
5. Verify prop ownership ranges do not overlap, `reach < grip < release < retract < duration`, `Math.hypot(carry.x, carry.y) <= (armUpper + armLower) * height`, and run `compilePolygon` over every frame `reach..retract` to ensure `distance(actor.shoulder, actor.hand) <= (armUpper + armLower) * height + 0.001`.

### 4.3 Deterministic Frame Evaluation (`packages/animation-2d/src/motion.ts`)
- **`prepareScene(plan, context, designs)`**: Precomputes actor indices, prop move chains, and diagram anchors once at compile time, returning `(frame) => { actors, props, camera, diagrams }`.
- **`actorPose`**:
  - Evaluates `position` (`blend`), `expression`, walk/run sinusoidal `stride` and vertical `bob` (with 5-frame smooth ramp-in/out), `humanControls` (`sit`/`stand` seat interpolation, `turn` cosine facing flip, deterministic blink `(frame + id.length * 11) % (fps * 3.73)`, breathing `Math.sin((frame / fps) * 2.2) * 1.6`), and `wave`/`point` gesture hand targets.
- **`interactionHand`**: Smoothly blends `rest -> pickup -> carry (with optional drink lift) -> place -> rest`.
- **`cameraAt`**:
  - Resolves `follow` actor offsets (`270 - root.x`, `480 - (root.y - offset)`).
  - For `>= 3` camera keyframes, uses **Catmull-Rom cubic spline** interpolation across `[p0, p1, p2, p3]` for `x`, `y`, `zoom`, and `rotate` so camera motion has zero velocity hitches at interior keyframes; for `2` keyframes, uses smoothstep `ease(t)`.
  - Clamps `x` to `±270 * (zoom - 1)` and `y` to `±480 * (zoom - 1)` so zoomed views never expose out-of-bounds margins.
- **Rendering**: Mounts `<svg viewBox="0 0 540 960">` with `<g transform="translate(270+x, 480+y) rotate(rotate) scale(zoom) translate(-270, -480)">` containing `<Environment />`, `<ActorComponent />`s, visible `<Prop />`s, active `<Diagram />`s, and `<Front />`.

### 4.4 Pinned Character Rigs
- `courier` (`rig.json` + `character.tsx`)
- `courtyard-human` (`human-rig.json` + `human.tsx`)
- `cinematic-human` (`cinematic-rig.json` + `cinematic-human.tsx`)
- `arctic-human` (`arctic-rig.json` + `arctic-human.tsx` — smooth rounded `limbPath` joint caps, fur-trimmed hood/cuffs/mukluk boots, mittens, optional translucent waterproof gut parka via `clothing: "drape"`).
- **Rig Integrity**: `assertPinnedCast` hashes `JSON.stringify(rig) + "\0" + source.replace(/\r\n/g, "\n")` with SHA-256. Never modify an existing rig's files without bumping or adding a new rig ID so earlier episodes remain valid.

---

## 5. `packages/video-engine` — Remotion Composition & Studio Controls

- **`UniversalVideoComposition` / `EpisodeComposition`** (`composition.tsx`):
  - Memoizes `prepareProduction(props)` (parses `renderSchema`, compiles episode, resolves `brands/<brand>/brand.json`, validates captions).
  - Mounts each scene in `<Sequence from={shot.start} durationInFrames={shot.duration} name={sceneName(shot.id, shot.label)}>`.
  - Renders `L8.Transition` (`Fade`, `CrossDissolve`, `ZoomTransition`, `SlideTransition`), `L1.Background`, `L2.MainVisual`, `L5.Title` (if `overlay`), L1–L8 `VisualElement`s, `Audio` (`@remotion/media` with `staticFile(media.audio)`), `Captions`, and `Watermark`.
  - **`Captions`**: Wraps Tamil via `captionDisplayCues`, auto-scales Tamil font size via `useLayoutEffect` so lines never overflow horizontally, and highlights the active spoken word (`milliseconds >= startMs && milliseconds < endMs`) in `#ffd68d`.
- **`prepareStudioCatalog` & `withStudioSettings`** (`studio-root.tsx`):
  - Exposes Remotion Studio props schema: `captionLanguage`, `showCaptions`, `captionStyle` (`standard|cinematic|large|plain`), `listeningVolume` (`0..1`), `muteAudio`, and optional `voiceTake` (`"default"` + alternate keys from `episode.json`).

---

## 6. `scripts/` — Audio Mastering, Studio, Render, Verify & Export

### 6.1 Shared Lock & Cast Pinning (`scripts/render-files.mjs`)
- `acquireRenderLock(artifactsDir)`: Atomically creates `artifacts/render.lock` (`openSync(lock, "wx")`) with `{ pid, startedAt }`, rejecting concurrent renders or verification runs.
- `assertPinnedCast(root, cast)`: Verifies every character's `rigVersion` and `assetHash` against the registered rig JSON + TSX SHA-256.

### 6.2 Episode Manifest & Validation (`scripts/episode-input.mjs` & `scripts/narration-qa.mjs`)
- `loadEpisode(manifestPath, captionOverride?, studioVoiceTake?)`:
  1. Enforces all relative asset paths resolve strictly inside the episode folder (`realpathSync`).
  2. Validates `episode.json`, `scene-plan.json`, `cast.json`.
  3. For `production` episodes: enforces `1080×1920 @ 30 FPS`, unique `castAppearanceKey` per character, `media` + `release` blocks, `cashCostInr <= 1000`, `script.json` & `cast.json` included in `creativeInputs` SHA-256 map, and `review/creative-approval.json` matching `creativeSha256`.
  4. Validates `alignment.json` (`voiceSha256` matches `assets/narration.wav`, `language` matches, `voiceDurationMs <= timelineMs`, `timelineMs - voiceDurationMs <= narrationTailLimitMs` [default 3000ms]), `caption-translations.json` partitions all words cleanly, and `validateCaptions` passes.
  5. Validates `transcript.json` against `script.json` via `compareNarration` (computes per-beat `wordErrorRate` and `graphemeErrorRate`, flagging beats where `graphemeErrorRate >= 0.22` or `graphemeErrorRate >= 0.12 && wordErrorRate >= 0.52`).
  6. For dialogue scripts (`beat.speaker`), enforces `media.speakerVoices` has one distinct voice ID per speaker.
  7. Computes content-addressed `mixInputKey = hashJSON([audioPathsSha256s, duration])` and episode `digest`.

### 6.3 Four-Track Audio Mixing & Loudness Mastering (`scripts/audio.mjs` & `scripts/episode-media.mjs`)
- Reads A1 (`voice`), A2 (`music`), A3 (`effects`), A4 (`ambience`) at `48 kHz` mono PCM16.
- `assertSpeech`: Verifies voice fits episode duration and RMS `>= 0.008` (not silent).
- `mixSamples`:
  - Computes 10 ms RMS speech blocks (`threshold > 0.017`) with a 6-block (`60 ms`) look-ahead ducking window.
  - Smoothly ducks A2 music gain between `0.38` (silence) and `0.115` (speech), mixes `0.88 * voice + fade * (gain * music + 0.4 * effects + 0.32 * ambience)` with `180 ms` fade-in / `300 ms` fade-out and `0.96` peak limiter, writing stereo `unmastered.wav`.
- Two-pass FFmpeg `loudnorm=I=-14:TP=-2:LRA=7:linear=true` mastering to `mixed.wav`, asserting `|integratedLufs + 14| <= 0.7` and `truePeakDbtp <= -1`.
- Cached under `artifacts/render-cache/mix-<hash>/`.

### 6.4 Studio Discovery (`scripts/studio-catalog.mjs` & `scripts/studio.mjs`)
- `npm run studio` / `npm run studio:prepare`:
  - Discovers all `episode.json` files under `episodes/` (skipping `episode.draft.json`, `assets/`, `review/`).
  - Enforces cross-episode `castAppearanceKey` uniqueness for all `production` episodes.
  - Stages mixed WAVs into `artifacts/studio-catalog/public/episodes/<id>/<mixKey>.wav` and generates `artifacts/studio-catalog/catalog.json` + `entry.tsx`.
  - Launches Remotion Studio on `http://127.0.0.1:3100` (or `--port <port>`).

### 6.5 Canonical Render, Verification & Export (`scripts/render.mjs`, `verify-episode.mjs`, `export.mjs`)
- `npm run render -- <preview|full> --episode <path> [--approval <path>]`:
  - Acquires `artifacts/render.lock`, enforces `minimumRuntimeSeconds` on `full`, and for `full` narrated renders verifies `review/final-approval.json` matches both `preview-receipt.json` (`previewSha256`, `inputsSha256`) and `narration-review.json` (`narration.voiceSha256`).
  - Prepares mix, writes 6 subtitle files (`subtitles-{ta,en,bilingual}.{srt,vtt}`), bundles `packages/video-engine/src/index.tsx` into content-hashed `artifacts/render-cache/<key>`, and renders with `concurrency: 1` (`scale: 1/3` for `preview`, `1` for `full`).
  - Writes `preview-receipt.json` (on preview) and `metrics-<mode>.json`.
- `npm run verify:episode -- <preview|full> --episode <path>`:
  - Runs FFprobe (verifies H.264, dimensions, FPS, exact frame count, stereo AAC, duration within `0.075 s`), checks loudness (`|I + 14| < 0.85`, `TP <= -1`), computes voice-to-mix waveform correlation (`> 0.77`), decodes 4 stills per scene, verifies caption intersections, extracts `thumbnail.png` on `full`, and verifies preview/final RGB parity (`meanRgbDelta < 6` across all scenes).
- `npm run export -- --episode <path> --approval <path>`:
  - Runs `render.mjs full` + `verify-episode.mjs full`, copies `publishing.json`, `ASSET_CREDITS.md`, `owner-approval.json`, and writes `export-manifest.json` with SHA-256 digests of every deliverable.

---

## 7. Episode Craft & Visual Quality Standards (`.agents/skills/creatorflow-episode-craft/SKILL.md`)

1. **Fully Finished Reusable Characters**: Smooth gap-free joint caps, layered clothing/cuffs/boots, complete facial features, and distinct cast appearances.
2. **Physical Grounding & Connected Hands**: Never float characters above seats/boats or draw disembodied hands/floating inset boxes over characters. Use full-frame top-down/high-angle compositions for craft beats and real `interactions` tracks for prop handling.
3. **Scroll-Stopping Camera Choreography**: Use 3+ camera keyframes per scene (Catmull-Rom spline) combining wide establishing shots, lateral pans, tracking, tight craft close-ups, pull-back reveals, subtle `rotate` tilts, and varied `ZoomTransition` / `SlideTransition` / `CrossDissolve` transitions.
4. **Visual Verification**: Always run `npm run build && npm run lint && npm test`, render preview, run `npm run verify:episode`, and inspect extracted stills across scenes before presenting for manual owner review.
