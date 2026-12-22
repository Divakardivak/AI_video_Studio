# CreatorFlow AI · Phase 2 implementation report

## Scope and approval

Phase 1 was approved after independent review. The owner then approved the Phase 2 creative package and local Tamil narration. The approved subject is evaporative cooling in an unglazed clay water pot. The script distinguishes the movement of water through pores, evaporation and heat transfer, and the effect of humidity. Scientific sources, cast design, the five-scene storyboard, and the ₹0 estimate are in [the creative review](episodes/phase-2/clay-pot-cooling/CREATIVE_REVIEW.md).

The owner separately approved the verified 360×640 animated preview for local full-resolution rendering and review packaging. The renderer checks the exact preview SHA-256 and production inputs against the [approval record](artifacts/phase-2/clay-pot-cooling/owner-approval.json). Phase 3 and public release require separate owner action.

## Reusable engine

- `UniversalVideoComposition` takes generic episode props. The CLI accepts an episode manifest that selects the scene plan, cast manifest, narration, supporting audio, alignment, and subtitle translations. It verifies that referenced assets resolve inside the episode folder. The scene engine interface and validated component registry still support Lantern Relay without changes to its artwork, timeline, or approved output.
- The polygon registry now includes Meena’s versioned human rig, the pottery courtyard and study room environments, clay pot and steel tumbler props, and reusable porosity, heat transfer, and airflow diagrams. Walk, reach, grip, carry, release, point, and expression calculations are deterministic. The same rig fingerprint is checked wherever Meena appears.
- Remotion renders a low-resolution preview at 360×640 and serves the mixed audio through `@remotion/media`. Full output uses 1080×1920 at the same 30 FPS. Source and audio caches are keyed by content. The render and verification scripts share a single lock, and Remotion frame concurrency is one.
- Phase 2 adds a narration-first four-track mixer, detected speech ducking, FFmpeg loudness normalization, bundled Noto Sans Tamil, and word-highlighted captions. Tamil, English, and bilingual SRT/VTT exports are generated from the same cue boundaries. New episode manifests can select English narration with matched alignment and Tamil translation.

## Narration and timing

Tamil narration was synthesized offline with the publicly licensed Piper Tamil Rasa Male voice. The five takes were resampled to 16 kHz. Whisper-small aligned the approved transcript to audio features using cross-attention and dynamic time warping. The original timestamps and unconstrained audit transcription are included in `alignment-evidence.json`. Take offsets are measured from sample counts. Word endings that exceed the recorded take are capped at that take's actual duration. Each caption cue uses the first and last aligned words. Existing timestamps are rejected if their source audio fingerprint changes.

The canonical timeline is 963 frames (32.10 seconds) across five scenes. It was derived from the 67 aligned words, recorded take lengths, short pauses between beats, and the final hold. A2 music, A3 effects, and A4 ambience are original synthesized stems. See [asset provenance and licensing](episodes/phase-2/clay-pot-cooling/ASSET_PROVENANCE.md).

## Reproduce the preview

```sh
npm ci
npm run build
npm run lint
npm test
npm run render -- preview --episode episodes/phase-2/clay-pot-cooling/episode.json
npm run verify:episode -- preview --episode episodes/phase-2/clay-pot-cooling/episode.json
```

Set `CREATORFLOW_BROWSER_EXECUTABLE` to use an existing compatible Chrome executable. The checked-in sound and alignment fixture files allow reproduction without a narration model or credentials. The optional `scripts/align-whisper-fixtures.mjs` is for authoring new alignment fixtures from an installed local Whisper runtime.

For the approved full render and its verification, use the approval attached to this exact episode and preview.

```sh
npm run render -- full --episode episodes/phase-2/clay-pot-cooling/episode.json --approval artifacts/phase-2/clay-pot-cooling/owner-approval.json
npm run verify:episode -- full --episode episodes/phase-2/clay-pot-cooling/episode.json
```

Measurements made on macOS with an Apple M4 and 16 GiB RAM do not establish performance on the Windows Ryzen 5 target.

## Verified preview

The [animated preview](artifacts/phase-2/clay-pot-cooling/clay-pot-cooling-preview.mp4) is 360×640 H.264 at 30 FPS, with an AAC soundtrack. FFprobe decoded all 963 frames. The encoded soundtrack measured −14.04 LUFS integrated and −1.99 dBTP. The waveform correlation between the source narration and the encoded soundtrack was 0.9983. Meena advanced 73.5 pixels and lifted the cup 49.6 pixels in locked-camera measurements at preview scale. Independent motion checks passed for all three explanatory diagrams. Four decoded frames per scene were produced for visual review. Rendering and encoding took 58.32 seconds, and the end-to-end render took 60.20 seconds with 1,672 MiB peak sampled process-tree RSS.

## Verified full-resolution release candidate

The [final video](artifacts/phase-2/clay-pot-cooling/clay-pot-cooling.mp4) is 1080×1920 H.264 at 30 FPS, with stereo AAC. FFprobe decoded all 963 frames and confirmed the audio duration against picture. Integrated loudness is −14.04 LUFS and true peak is −1.99 dBTP. The final and preview audio align with the source narration at the approved timeline offset. All five matched preview/final samples passed, with a maximum mean RGB difference of 3.34 on a 0–255 scale after downscaling. The full render and encode took 60.35 seconds, and the end-to-end render took 60.91 seconds with 1,007 MiB peak sampled process-tree RSS. Bundle cache reuse was verified. Remotion concurrency was one for both runs. RSS is a sampled process-tree sum and can count shared pages more than once.

| Visual evidence | What to inspect |
| --- | --- |
| [Courtyard and walk](artifacts/phase-2/clay-pot-cooling/stills-full/courtyard-hook-53.png) and [cup lift](artifacts/phase-2/clay-pot-cooling/stills-full/courtyard-hook-87.png) | Meena’s articulated walk, expression change, and movement of the tumbler from its support to her hand. |
| [Pores](artifacts/phase-2/clay-pot-cooling/stills-full/porous-wall-254.png), [heat transfer](artifacts/phase-2/clay-pot-cooling/stills-full/evaporation-478.png), and [airflow](artifacts/phase-2/clay-pot-cooling/stills-full/dry-air-648.png) | Distinct water, vapor, and heat cues animate in locked shots. The dry and humid panels use qualitative differences. |
| [Payoff](artifacts/phase-2/clay-pot-cooling/stills-full/courtyard-payoff-835.png) | The same human rig, wardrobe, and palette return in the courtyard. The tumbler follows Meena’s hand. |

Build, lint, all 14 tests, and Lantern Relay’s rendered regression checks passed. In the real-time Chrome checks, the final presented all 963 decoded frames with zero drops. The preview reached the end and presented 961 of 963 frames in its playback run. The package contains both playback records, raw FFprobe results, the automated test transcript, 20 representative full-resolution frames, SHA-256 checksums, the thumbnail, draft publishing metadata, narration, stereo mix, and all six subtitle files. No upload or publication occurred. Phase 3 is awaiting owner approval.
