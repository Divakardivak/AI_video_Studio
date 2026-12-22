# Phase 4 implementation report

## Local CreatorFlow workflow

[Specification V2.2](CREATORFLOW_AI_SPEC_V2.2.md) establishes Codex as the authoring tool and Remotion Studio as the local playback and review interface. The primary development and render host is an Apple M4 Mac with 16 GB RAM. Windows remains a secondary compatibility target.

- `npm run studio` validates episode manifests, prepares the local audio masters, and generates stable native Remotion compositions. The folders are **Components**, **Marma360**, **PickPannu**, and **Legacy-Fixtures**. Remotion folder names require hyphens where a display name would normally contain spaces.
- The Marma360 folder contains `Episode-clay-pot-cinematic` and `Episode-why-ice-floats`. Their different content-addressed WAV URLs both returned successfully during actual playback. Chromium advanced both timelines, displayed Tamil captions, and scheduled decoded audio buffers for each. The screenshot and playback JSON show the episode selections, native controls, and scene labels.
- Studio and CLI render from the same validated inputs and use the same named sequences, frame offsets, and composition logic. The inspector exposes caption language, visibility and style, listening volume, and mute. Studio overrides have no effect on canonical export settings. Use the episode manifest for any production change.
- [AGENTS.md](AGENTS.md) links the eight workflows for research, scripting, storyboarding, assets, animation, audio, review, and export. Creative approval and final picture and narration approval are recorded against content fingerprints.
- The canonical export checks the preview and narration fingerprints. It verifies the encoded video, then writes a thumbnail, six subtitle files, draft publishing metadata, credits, and an output manifest. Publishing remains an owner action.

## Ice production

The owner chose “Why does ice float?”, approved the five-shot Tamil plan, and requested a minimum duration of 45 seconds for this episode. The final cut runs 46.1 seconds across 1,383 frames. The [research record](episodes/phase-4/why-ice-floats/RESEARCH.md) cites USGS for water density, ACS for the structure of freezing water, and OpenStax for buoyancy. The [storyboard](episodes/phase-4/why-ice-floats/STORYBOARD.md) and the [scene plan](episodes/phase-4/why-ice-floats/scene-plan.json) document the shots.

Meena uses the pinned Phase 3 cinematic rig. She walks to the glass, lifts the ice cube, releases it, changes expression, and points. The cube transfers from a tracked prop to the glass animation on the next frame. The SVG diagrams animate the opening lattice, compare equal-volume blocks on a tipping balance, and show the opposing forces on a floating cube. The force graphics start at the aligned Tamil phrase for the upward force.

The 43.37-second draft was revised from the final scene beginning at frame 1,048. The runtime edit added 82 frames of animated payoff. The source narration, recorded word boundaries, and the first four scene objects were reused for that runtime change. The production pass also reframed Meena and the glass so the release and her expression remained visible. The [correction record](episodes/phase-4/why-ice-floats/review/runtime-correction.json) stores the isolated change and the superseded draft receipt. The owner approved the revised picture and Tamil pronunciation before the full render.

A1 uses local Piper Tamil Rasa Male under CC BY 4.0. A2 music, A3 effects, and A4 ambience are original synthesized stems. The mix prioritizes narration and ducks the music under speech. Local Whisper produced 75 measured word timestamps. An independent unconstrained transcription flagged the open-lattice and density beats for human listening. SRT and VTT are provided in Tamil, English, and bilingual modes. The cash production cost was ₹0. See the [asset provenance](episodes/phase-4/why-ice-floats/ASSET_PROVENANCE.md).

## Verification

- TypeScript, ESLint, and 75 automated tests passed. These include the 65 existing tests and added coverage for stable registration, duplicate rejection, episode isolation, approval invalidation, named scenes, Studio controls, the prop handoff, and narration-aligned force timing.
- Lantern Relay passed full and preview verification, including decoded prop and character motion. The Phase 2 clay-pot fixture passed its narrated preview regression. The Phase 3 cinematic copy played in Studio alongside the ice episode. Checksums of all three earlier review archives and their approved MP4s match the preserved evidence.
- The ice preview passed FFprobe with 360×640 H.264 at 30 FPS and stereo AAC. Waveform correlation against the Tamil source was 0.9978. Decoded frames captured independent ice drop, rebound, lattice, balance, and force animation. The ice RGB difference was 24.11 for the drop and 7.75 for the rebound, with corresponding reference-background differences of 0.59 and 0.00.

## Local use

```sh
npm ci
npm run studio
npm run episode:locate -- why-ice-floats --scene see-it-again
npm run render -- preview --episode episodes/phase-4/why-ice-floats/episode.json
npm run export -- --episode episodes/phase-4/why-ice-floats/episode.json --approval episodes/phase-4/why-ice-floats/review/final-approval.json
```

Review again after any inputs or the preview change. Run one export at a time. Studio starts on loopback and its Render button is for drafts. The package includes tests and evidence, so the owner can review a prepared release without regenerating the narration.

## Final export and performance

| Measurement | Draft preview | Approved preview | Final |
| --- | ---: | ---: | ---: |
| Resolution | 360×640 | 360×640 | 1080×1920 |
| Render and encode | 78.72 s | 83.84 s | 86.93 s |
| End-to-end elapsed | 84.31 s | 86.06 s | 88.82 s |
| Sampled peak process-tree RSS | 1,741 MiB | 1,153 MiB | 1,388 MiB |
| Render concurrency | 1 | 1 | 1 |

Measured on the arm64 Apple M4 Mac with 16 GB RAM, macOS Darwin 24.5.0, Node 24.13.0, and Remotion 4.0.550. These runs used cold bundle caches. The warmed Lantern Relay full regression took 19.37 seconds with 902 MiB sampled process-tree RSS. Windows was outside this benchmark.

The final MP4 has 1,383 frames at 30 FPS, H.264 video and stereo AAC audio. It measured −14.14 LUFS integrated and −1.96 dBTP. All five scenes passed the decoded preview/final parity comparison, with a largest sampled mean RGB-channel difference of 3.52 out of 255. At full resolution, the locked-camera ice drop and rebound checks produced mean RGB differences of 23.46 and 7.38 in the ice region versus 0.48 and 0.01 in the static background reference.

- [Approved preview](artifacts/phase-4/why-ice-floats/why-ice-floats-preview.mp4)
- [Verified final MP4](artifacts/phase-4/why-ice-floats/why-ice-floats.mp4)
- [Final FFprobe output](artifacts/phase-4/why-ice-floats/ffprobe-full.json)
- [Final verification and parity](artifacts/phase-4/why-ice-floats/verification-full.json)
- [Studio playback evidence](artifacts/phase-4/evidence/studio-playback.json)
- [Phase 4 review ZIP](Phase-4-Review.zip)

Phase 4 concluded with a local export and review archive. Phase 5 awaits explicit owner authorization.
