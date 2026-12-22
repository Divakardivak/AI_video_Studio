# CreatorFlow AI project status

Primary development, rendering, and performance-validation hardware is the **Apple M4 Mac with 16 GB RAM** on macOS arm64. Windows remains a secondary compatibility requirement. Mac timings apply to the measured host.

## Phase 0 — complete

The owner approved V2.1 and Phases 0–1. The workspace had no Git metadata or application source at preflight. Existing `.studio/` media and database, `.env.example`, `.gitignore`, and `.github/workflows/verify.yml` were present. The existing CI job targets a pnpm/Playwright application absent from this checkout. Phase 1 verification uses the approved npm workspace.

| Environment check | Verified result |
| --- | --- |
| Host | macOS arm64, Apple M4, 16 GiB RAM. This is the primary development and rendering configuration. |
| Node and npm | Node 24.13.0 and npm 11.6.2 |
| Browser and Remotion | Chrome 159.0.8154.110, Remotion 4.0.550. Rendered a two-frame H.264 smoke MP4 at 30 FPS with concurrency one. |
| FFmpeg and FFprobe | Remotion's bundled n7.1 binaries. FFprobe verified the smoke output, and FFmpeg decoded the first frame. |
| Noto Sans Tamil | Installed the bundled font package in the temporary preflight workspace and visually checked `தமிழ்` in the decoded smoke frame. |

## Phase 1 — complete and technically approved

### Completed features

- Added the npm workspace, strict TypeScript, ESLint, Prettier, and Vitest. Added config-driven Marma360 and PickPannu brand presets.
- Implemented a reusable React/TypeScript/SVG scene engine, a versioned adapter registry, a canonical scene timeline, and Remotion composition over core visual layers L1, L2, L5, L7, and L8.
- Implemented polygon character rigs, neutral, surprised, concerned, and smiling faces, walking and running cycles, pointing and waving, and prop reach, grip, carry, placement, and retraction. Added layered environments, animated signal paths and step reveals, and bounded camera pan, zoom, and tracking.
- Added strict Zod schemas and semantic checks for asset references, rig identity, finite values, frame ranges, camera cues, allowed actions, prop ownership, and unreachable poses. Both scenes use the same cast ID and content fingerprint, which covers the rig data and character artwork. Scene JSON is interpreted as data through registered components.
- Created **Lantern Relay**, an original two-scene fixture. A courier restores a hillside beacon by retrieving and placing a prism. Both shots reuse the courier rig and the placed prop state. All art and animation instructions are local fixtures. AI cost was ₹0.
- Added a shared local lock for renders and verification still batches, Remotion concurrency of one, sequential encoding, and a content-hashed bundle cache that reuses compiled scene and vector assets across preview and full renders.

### Run and verify

```sh
npm ci
npm run build
npm run lint
npm test
npm run render -- preview
npm run render -- full
npm run verify:render
```

Remotion can provision its supported headless browser on first use. Set `CREATORFLOW_BROWSER_EXECUTABLE` to a compatible local Chrome binary to use an existing installation. This run used `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`. The verification command uses Remotion's bundled FFmpeg and FFprobe and writes eight full-resolution PNG stills, four per scene.

### Test and render evidence

| Check | Result |
| --- | --- |
| TypeScript, ESLint, Vitest | Pass. Seven tests cover frame evaluation, invalid JSON and references, cast integrity, transitions, camera tracking, and prop continuity. |
| Single active job | Pass. While the shared lock was held, both a second render and a verification still batch were rejected. |
| FFprobe | H.264 MP4, 1080×1920, 30 FPS, all 300 frames decoded, duration 10.000 seconds, 1,450,110 bytes. The preview is 360×640 with the same duration and frame count. |
| Locked-camera motion | At 360×640 comparison scale, the courier's jacket advanced 52.7 px and the prism rose 24.9 px. The face region changed while the fixed background's maximum mean change was 0.0011 RGB levels. A separate comparison verified the camera move. |
| Visual review and preview parity | Reviewed the eight decoded stills for walk, expression, pickup, release, signal reveal, and gestures. Five matched preview/full frames differed by at most 1.42 mean RGB levels on a 0–255 scale. |
| Real-time Chrome playback | The final MP4 reached its end and presented all 300 frames with zero dropped frames in the playback check. The playback record and FFprobe report identify the same file by SHA-256. |

| Output | Render and encode | End to end | Peak sampled process-tree RSS | Bundle cache |
| --- | ---: | ---: | ---: | --- |
| Preview 360×640 | 18.16 s | 20.11 s | 1,056 MiB | Miss |
| Full 1080×1920 | 18.91 s | 19.35 s | 831 MiB | Hit |

Measured on macOS 15.5, Apple M4, 16 GiB RAM with concurrency one. End-to-end time includes bundle lookup or creation and composition selection. RSS is a sampled sum across the process tree and can count shared pages more than once.

- [Full-resolution MP4](artifacts/phase-1/lantern-relay/lantern-relay.mp4)
- [Preview MP4](artifacts/phase-1/lantern-relay/lantern-relay-preview.mp4)
- [Media verification](artifacts/phase-1/lantern-relay/verification.json) and [playback check](artifacts/phase-1/lantern-relay/playback.json)

### Files created or modified

| Path | Contents |
| --- | --- |
| `AGENTS.md`, `PROJECT_STATUS.md` | Workspace instructions, preflight, commands, and this report. |
| `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.mjs` | Workspace, reproducible dependencies, and local checks. |
| `packages/shared/` | Workspace manifest, episode/cast schemas, scene adapter contract, and canonical timing. |
| `packages/animation-2d/` | Workspace manifest, scene schemas, motion evaluation, SVG art and rig, and polygon engine adapter. |
| `packages/video-engine/` | Workspace manifest, brand and fixture wiring, layer registry, and Remotion composition. |
| `brands/marma360/brand.json`, `brands/pickpannu/brand.json` | Brand settings and visual tokens. |
| `episodes/phase-1/lantern-relay/cast.json`, `scene-plan.json` | Pinned cast and deterministic episode instructions. |
| `scripts/render.mjs`, `scripts/render-files.mjs`, `scripts/verify-render.mjs` | Rendering, cache and resource controls, media checks, and still extraction. |
| `tests/polygon.test.ts` | Schema, timeline, identity, continuity, motion, and prop handoff regressions. |
| `artifacts/phase-1/lantern-relay/` | Full and preview MP4s, measurements, verification JSON, playback check, and stills. |

### Known issues and remaining requirements

- The render measurements are from the primary Apple M4 Mac with 16 GiB RAM. Windows performance has not been measured.
- The existing CI workflow targets the absent pnpm/Playwright application. Existing workflow, environment configuration, ignore rules, and studio files were preserved. Phase 1 checks were run through npm locally.
- The 10-second fixture is silent by design. The four-track mix, narration and Whisper alignment, Tamil and English caption timing, SRT/VTT, thumbnail and manual export packaging, and the 30–45 second CLI story begin with Phase 2 after owner approval.
- Phase 1 used its original render guard. Later phases moved the shared lock to `artifacts/render.lock`. V2.2 supersedes the early dashboard and backend roadmap.

## Phase 2 — complete and technically approved

The owner approved Phase 1 after independent review, then approved the Phase 2 script, storyboard, human cast design, local Tamil narration, and ₹0 cost estimate. The approved packet is [CREATIVE_REVIEW.md](episodes/phase-2/clay-pot-cooling/CREATIVE_REVIEW.md). The story is five scenes and 963 frames, with 67 words aligned from the licensed local narration using Whisper-small. The temporary macOS system voice was replaced with the CC BY 4.0 Piper Tamil Rasa Male voice before the shareable preview. Scientific references and asset provenance are recorded with the episode.

- Added generic Remotion input props and a CLI episode manifest. Extended the polygon adapter with a reusable human rig, a pottery courtyard, a study room, terracotta and steel props, and animated porosity, evaporative heat transfer, and airflow diagrams. The scene engine boundary and the original Lantern Relay fixture are preserved.
- Added the A1–A4 mixer with speech-driven ducking and a normalized stereo master, Tamil and English narration inputs, bundled Tamil fonts, Tamil/English/bilingual captions, and six subtitle files. The raw take alignment and audio proof are part of the fixture.
- Added one shared lock under `artifacts/render.lock`, content-keyed bundling and audio mastering, and a final-render gate tied to the exact preview and production input fingerprints. Render concurrency is one.
- Re-ran Lantern Relay through the generalized CLI in `artifacts/phase-2-regression/lantern-relay/` at preview and full resolution. Its frame-level motion checks, FFprobe, and preview parity passed. The owner-approved Phase 1 archive and outputs were preserved.
- TypeScript, ESLint, and 14 tests passed. The test transcript and machine-readable results are in `artifacts/phase-2/clay-pot-cooling/test-results/`.

The owner approved the verified [32.1-second preview](artifacts/phase-2/clay-pot-cooling/clay-pot-cooling-preview.mp4) for the full local render and review archive. The [final MP4](artifacts/phase-2/clay-pot-cooling/clay-pot-cooling.mp4) passed FFprobe at 1080×1920 and 30 FPS with all 963 frames decoded, and stereo AAC. Both encoded versions measured −14.04 LUFS with −1.99 dBTP true peak. Decoded motion, caption timing, voice synchronization, and preview parity checks passed.

| Render | Render and encode | End to end | Peak sampled process-tree RSS |
| --- | ---: | ---: | ---: |
| Preview 360×640 | 58.32 s | 60.20 s | 1,672 MiB |
| Full 1080×1920 | 60.35 s | 60.91 s | 1,007 MiB |

The [implementation report](PHASE_2_IMPLEMENTATION_REPORT.md) and [Phase-2-Review.zip](Phase-2-Review.zip) contain the approval record, MP4s, mixing and subtitle evidence, thumbnail, source, tests, and asset credits.

No paid inference calls were made. This phase was tested on the primary Apple M4 Mac with 16 GiB RAM. Secondary Windows compatibility remains in scope, and Windows performance is unmeasured.

### Apple M4 optimization and benchmark

The polygon engine now computes each actor pose once per frame and reuses it for camera tracking and prop handoffs. It resolves actor indexes and diagram anchors during scene preparation, samples tracks without slicing, and memoizes static SVG environment and prop components. The engine interface, rig assets, cues, and audio inputs are the same for the baseline and optimized runs.

Frame evaluation was measured independently of Chrome and encoding with Vitest 4.1.12 on macOS 15.5, Apple M4, 16 GiB RAM, and Node 24.13.0. Each benchmark ran all scene-local frames, including scene overlap, with a 500 ms warm-up and 1.5 seconds of sampling.

| Fixture | Baseline mean per episode evaluation | Optimized mean | Reduction |
| --- | ---: | ---: | ---: |
| Lantern Relay | 0.0989 ms | 0.0751 ms | 24.1% |
| Marma360 clay pot | 0.1395 ms | 0.1140 ms | 18.3% |

Run the frame benchmark with `npm exec -- vitest bench --run tests/animation.bench.ts`. Raw results are in [the baseline](artifacts/m4-benchmark/frame-evaluation-baseline.json) and [optimized](artifacts/m4-benchmark/frame-evaluation-optimized.json) JSON reports.

End-to-end runs used Chrome 159.0.8154.110, Remotion 4.0.550, H.264 at 30 FPS, concurrency one, and sequential encoding. Each row is one measured render on each code version with the indicated bundle cache status.

| Fixture and resolution | Bundle cache | Render and encode, baseline → optimized | End to end, baseline → optimized | Peak sampled process-tree RSS, baseline → optimized |
| --- | --- | ---: | ---: | ---: |
| Lantern Relay preview, 360×640 | Miss | 18.35 → 18.22 s | 20.39 → 22.89 s | 1,249 → 1,621 MiB |
| Lantern Relay full, 1080×1920 | Hit | 18.94 → 18.99 s | 19.43 → 19.45 s | 892 → 894 MiB |
| Marma360 clay pot preview, 360×640 | Hit | 58.51 → 58.46 s | 59.01 → 59.00 s | 976 → 1,012 MiB |

The measured gain is in polygon frame evaluation. Render-and-encode time stayed within 0.14 seconds of the baseline for each pair. The cold Lantern Relay run took longer end to end and had higher sampled memory. Its bundle preparation took 3.95 seconds versus 1.34 seconds in the baseline. These measurements apply to the primary Mac. Windows performance was not measured.

TypeScript, ESLint, and all 14 tests passed. FFprobe and decoded motion checks passed for the optimized [Lantern Relay renders](artifacts/m4-optimized/lantern-relay/verification.json) and the [Marma360 preview](artifacts/m4-optimized-warm/clay-pot-cooling/verification-preview.json), including Phase 2 audio and caption checks. Across 40 sampled frames, the baseline-to-optimized maximum mean RGB-channel difference was 0.0097 on a 0–255 scale. Both sampled previews matched exactly. The [render comparison JSON](artifacts/m4-benchmark/render-comparison.json) records timings, memory, and frame parity.

Baseline and optimized MP4s are stored under `artifacts/m4-baseline/`, `artifacts/m4-optimized/`, and `artifacts/m4-optimized-warm/`. The approved Phase 1 and Phase 2 final MP4s and review ZIPs retain their original checksums. The optimized Phase 2 preview is a benchmark copy. A new full-resolution Phase 2 release would follow the existing preview approval process.

## Phase 3 — complete and technically approved

The owner technically approved Phase 2 after independent review and authorized Phase 3. The M4 Mac with 16 GB RAM remains the primary target. Windows compatibility is secondary. The owner technically approved Phase 3 after independent review and authorized Phase 4.

- Added the configurable cinematic human rig, Meena and Arul cast variants, articulated limbs, deterministic posture, turning and blinking, continuous cup handoff and drinking, and wide through close-up camera framing. The original rigs and public scene-engine adapter remain available.
- Added layered interior, outdoors, historical archive, village street, temple court, and product stage sets. Completed the [L1–L8 component inventory](PHASE_3_COMPONENT_INVENTORY.md), including effect caps, media allowlists, safe screen bounds, and fixture coverage.
- Added a Phase 3 Studio folder with Marma360 and PickPannu gallery variants and the character and environment motion fixture. Start the internal gallery with `npm run studio`.
- The seven-shot [clay-pot storyboard](episodes/phase-3/clay-pot-cinematic/STORYBOARD.md) uses the approved Phase 2 script and narration assets. The independent Whisper transcript flagged the hook, evaporation, humidity, and closing beats. The preview requires human pronunciation and narration-quality approval before the full render and release packaging.

The owner approved the Phase 3 [32.1-second preview](artifacts/phase-3/clay-pot-cinematic/clay-pot-cinematic-preview.mp4) and the exact Tamil narration after reviewing the flagged beats. The approval record binds both hashes. The preview passed H.264 and stereo AAC verification, decoded motion, and narration synchronization. Its mix measured −14.04 LUFS integrated with a true peak of −1.99 dBTP.

The [visual gallery](artifacts/phase-3/visual-gallery/visual-gallery.mp4) and [character motion fixture](artifacts/phase-3/character-motion/character-motion.mp4) both passed FFprobe at 1080×1920 and 30 FPS. The visual gallery has 1,176 frames over 25 scenes. The seven-scene motion fixture has 717 frames. Four stills per scene were extracted and verified for both.

The approved [final story MP4](artifacts/phase-3/clay-pot-cinematic/clay-pot-cinematic.mp4) passed FFprobe and playback at 1080×1920, 30 FPS, and 963 presented frames. The preview/final comparison passed in all seven scenes. The Apple M4 rendered and encoded the final in 61.12 seconds with concurrency one. All 65 tests, TypeScript, ESLint, and the Phase 1 and Phase 2 rendered regressions passed. Earlier approved final MP4s and archives retain their original hashes.

[Phase-3-Review.zip](Phase-3-Review.zip) contains the story preview and final, the two technical fixture MP4s, source and scene files, provenance, test and performance evidence, verification stills, and SHA-256 manifest. See the [Phase 3 implementation report](PHASE_3_IMPLEMENTATION_REPORT.md) for benchmark comparisons, quality evidence, and the production checks. Nothing was published.

## Phase 4 — complete and technically approved

- [V2.2 specification](CREATORFLOW_AI_SPEC_V2.2.md), [AGENTS.md](AGENTS.md), and eight agent workflows establish the local Codex and Remotion Studio workflow. The studio discovers validated episode folders, generates stable native compositions, shows named scene sequences, and exposes caption and listening controls.
- Marma360's cinematic clay-pot episode and the new ice story played in separate Remotion Studio compositions with their own media. The Phase 1 and Phase 2 fixture regressions passed, and prior approved MP4s and archives match their preserved checksums.
- The owner approved the original Tamil creative package, a minimum running time of 45 seconds, and the exact revised picture and narration. The [ice episode](episodes/phase-4/why-ice-floats/CREATIVE_REVIEW.md) runs 46.1 seconds across five scenes. The final shot was extended to meet the requested runtime using the same voice and alignment. The local cost was ₹0.
- TypeScript, ESLint, and all 75 tests passed. FFprobe confirmed 1,383 frames at 1080×1920 and 30 FPS, H.264 and stereo AAC. Decoded motion, sampled preview/final parity in five scenes, and narration checks passed. Final loudness was −14.14 LUFS, with a −1.96 dBTP true peak.
- On the Apple M4 with 16 GB RAM, the approved preview took 86.06 seconds end-to-end with 1,153 MiB sampled peak process-tree RSS. The final took 88.82 seconds with 1,388 MiB, including 86.93 seconds of render and encode. Both used concurrency one. Windows performance remains unmeasured.

[Phase-4-Review.zip](Phase-4-Review.zip) contains the approved preview and final MP4, source and workflow files, production records, audio, subtitles, thumbnail, verification stills, tests, and SHA-256 manifest. See the [implementation report](PHASE_4_IMPLEMENTATION_REPORT.md) and [verified final video](artifacts/phase-4/why-ice-floats/why-ice-floats.mp4). The export is local. The owner technically approved Phase 4 and authorized Phase 5 readiness and handover.

## Phase 5 — handover approved

- Consolidated the eight agent workflows around the [episode production guide](docs/EPISODE_PRODUCTION_GUIDE.md) and [README commands](README.md). Added [Marma360 and PickPannu templates](templates/episodes/README.md) and a [reusable Codex prompt](docs/NEW_EPISODE_PROMPT.md).
- New production episodes use stable automatic Studio registration and the existing isolated media pipeline. Production validation checks the approved cast and cost record, narration language, and any owner-approved minimum at final export. Duration remains content-driven. The monthly cash cap is ₹1,000 across both brands. Paid services require explicit owner authorization.
- A clean local npm install on Apple M4 passed TypeScript, ESLint, and 82 tests. Native Studio played both narrated Marma360 episodes with distinct WAVs and Tamil captions. English alignment was verified with a scratch reading of the approved ice hook. No new production episode was created.
- An isolated scene edit preserved the unchanged audio and other episode’s inputs, and the stale approval was rejected. A historical export from its archived source passed current media checks in a scratch workspace. All four review archives and their embedded MP4s match their preserved hashes.
- Clean-workspace Lantern Relay preview and full-size regression passed. The 46.1-second ice preview rendered in 86.21 seconds, regenerated byte-for-byte, and passed media checks. Render concurrency was one. Windows performance remains unmeasured.
- See the [handover report](PHASE_5_HANDOVER_REPORT.md) for changed source, commands, regression evidence, and render measurements. The owner approved the handover and authorized normal episode production.

## Marma360 EP001 — preview ready for owner review

- Produced all seven approved story scenes for **தஞ்சைப் பெரிய கோயில் எப்படி கட்டப்பட்டது?** using the existing pinned rig, new reusable masonry graphics, and original episode-local illustrations. The [shared inventory](PHASE_3_COMPONENT_INVENTORY.md) documents the reusable additions. Cost ₹0.
- The [85.23-second preview](artifacts/production/ep001/ep001-preview.mp4) passed media checks at 360×640 and 30 FPS. The opening question finishes at 2.61 seconds. Native Studio plays the episode using its isolated Tamil narration mix and captions. The [review notes](episodes/production/ep001/PREVIEW_REVIEW.md) include all scene start times and two pronunciation passages for owner review.
- TypeScript, ESLint, and 86 tests passed. The Apple M4 with 16 GB RAM rendered the review copy in 160.55 seconds at concurrency one, with 1292 MiB sampled peak process-tree RSS. Prior approved MP4s and archives passed checksum verification.
- Final rendering awaits explicit approval of the preview picture and Tamil narration. Publishing remains manual.

## Production caption and cast controls

- Narrated episodes use one caption layer. Tamil cues advance on measured word boundaries and fit in one line. Verified rendered Studio caption layout for the Phase 2 clay-pot story, Phase 3 cinematic clay-pot story, Why Does Ice Float, and EP001.
- The shared character rig supports new episode-specific appearances. Production validation detects exact appearance reuse across registered episodes and within a cast. Dialogue scripts can assign distinct voice IDs to each speaking role. The optional Studio voiceTake prop switches between licensed episode-local takes together with their matching caption timings.
- TypeScript, ESLint, and 99 tests passed on the primary Mac. The prior review archives, approved MP4s, and existing EP001 preview match their preserved hashes. The revised EP001 story and narration are still in creative review.
