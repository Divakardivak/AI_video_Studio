# CreatorFlow AI · Phase 3 implementation report

## Scope and release gate

The owner approved the Phase 2 technical foundation and authorized Phase 3. Implementation keeps the original animation adapter, Remotion pipeline, offline assets, and concurrency-one render lock. The approved Phase 1 and Phase 2 MP4s and review archives are preserved separately. Phase 4 requires separate approval.

The upgraded clay-pot episode uses the licensed Phase 2 Tamil narration and its measured Whisper alignment. An independent, unconstrained Whisper pass compared the actual recording to the approved script. It flagged four beats for human pronunciation review. The automated flags identify likely disagreements and do not distinguish speech issues from recognition errors. Both the visual preview and the narration must receive explicit human approval tied to the exact preview and narration hashes.

## Engine and visual library

- The cinematic human rig uses cast-pinned face and hair styles, colors, body proportions, wardrobe, and accessories. Meena and Arul demonstrate distinct appearances across the same reusable action system. The frame evaluator computes hip and knee articulation, shoulder and elbow motion, blink and idle cues, position changes, and eased sitting, standing, and turning. The legacy cast rigs remain registered.
- Prop pickup, carry, sip tilt, set-down, and release use a single evaluated grip position. Reach constraints and action windows are validated before rendering. The camera supports tracking and close framing over the same world coordinates.
- The cinematic courtyard and six additional sets use layered original SVG geometry, restricted particles and atmosphere, and static layer memoization. Cross-sections, vapor, heat transfer, airflow, mapping, step reveals, highlights, and before/after components are reusable.
- The [component inventory](PHASE_3_COMPONENT_INVENTORY.md) maps each L1–L8 visual to a concrete gallery fixture. The Remotion Studio folder exposes Marma360, PickPannu, and character motion compositions. The media layer examples use registered local assets.
- The [seven-shot storyboard](episodes/phase-3/clay-pot-cinematic/STORYBOARD.md), [asset provenance](episodes/phase-3/clay-pot-cinematic/ASSET_PROVENANCE.md), and original script are available with the episode. Tamil, English, and bilingual captions use the alignment already bound to the licensed source WAV.

## Reproduction

Use Node 24 and the checked-in npm lockfile. Set CREATORFLOW_BROWSER_EXECUTABLE to an existing compatible Chrome executable when required by the host.

~~~sh
npm ci
npm run build
npm run lint
npm test
npm run studio
npm run render -- preview --episode episodes/phase-3/clay-pot-cinematic/episode.json
npm run verify:episode -- preview --episode episodes/phase-3/clay-pot-cinematic/episode.json
node scripts/verify-phase3.mjs episodes/phase-3/clay-pot-cinematic/episode.json preview
npm run render -- full --episode episodes/phase-3/visual-gallery/episode.json
npm run render -- full --episode episodes/phase-3/character-motion/episode.json
~~~

Motion and visual gallery exports are internal technical fixtures. The final story command requires the approval record for the exact rendered preview and actual source narration. No provider call or upload is part of this workflow.

## Story verification

The owner approved the reviewed 360×640 preview and Tamil narration before rendering the 1080×1920 output. Both story files contain 963 H.264 frames at 30 FPS and stereo AAC. The audio measured −14.04 LUFS integrated and −1.99 dBTP. Its waveform correlation with the source narration at the expected offset was 0.9983. The sampled caption and picture regions were reviewed in both resolutions. The largest mean RGB difference across the seven matched preview/final samples was 3.48 on a 0–255 scale after downscaling.

In the final decoded frames, Meena advanced 61.8 pixels and the cup rose 48.2 pixels at 360×640 comparison scale with the camera fixed. Four independent diagram tests verified motion in the porous wall, evaporation, heat transfer, and airflow shots. The cutaway uses a separate visual language for water, vapor, and heat transfer. The temperature indicator is qualitative, and the airflow comparison shows stronger evaporation in dry moving air. The science reference uses evaporative cooler geometry, while the story presents a single porous water pot. [MIT D-Lab evaporative cooling guide](https://d-lab.mit.edu/sites/default/files/inline-files/Evaporative%20Cooling%20Best%20Practices%20Guide.pdf#page=20) · [American Ceramic Society review](https://ceramics.org/ceramic-tech-today/terracotta-evaporative-cooling-systems/)

## Fixtures and measured performance

Measured on macOS 15.5, Apple M4 with 16 GiB RAM, Node 24.13.0, Chrome 159, and Remotion 4.0.550. All exports used one render job, concurrency one, and sequential encoding. Peak RSS is a sampled process-tree sum and may count shared pages more than once. Windows compatibility remains secondary and has not been measured in this run.

| Output | Frame count | Render and encode | End to end | Peak sampled RSS |
| --- | ---: | ---: | ---: | ---: |
| Clay pot preview at 360×640 | 963 | 58.33 s | 60.63 s | 1,504 MiB |
| Clay pot final at 1080×1920 | 963 | 61.12 s | 61.77 s | 988 MiB |
| Visual library at 1080×1920 | 1,176 | 74.66 s | 76.30 s | 1,464 MiB |
| Character motion at 1080×1920 | 717 | 45.09 s | 45.62 s | 922 MiB |

The evidence includes 100 gallery stills, 28 motion stills, and 28 full-story stills, four per scene. The gallery uses the silent original Lantern Relay derivative in the video layers. Chrome emitted a nonfatal object-fit usage warning for the gallery video component. Its footage is visible in the decoded frames.

The final story played through in Chrome with all 963 decoded frames presented and zero drops. Remotion enumerated the normal episode composition, both brand gallery variants, and the character motion composition. Both Lantern Relay regression encodes matched the prior M4-optimized copies byte-for-byte, and the approved archives and final MP4s passed their unchanged SHA-256 checks.

The legacy Phase 2 story rerender passed FFprobe, fixed-camera walking and prop lift checks, diagram motion checks, caption cues, and narration synchronization, with loudness at −14.04 LUFS. Its production assets and approved delivery files remain separate from Phase 3. Silent gallery cue intervals are for component demonstrations. The narrated story uses the Whisper timing tied to the actual WAV.

TypeScript, ESLint, and all 65 tests passed. A separate Vitest benchmark evaluated all scene-local frames without browser capture or encoding. Mean times were 0.0817 ms per Lantern Relay pass, 0.1232 ms per legacy clay-pot pass, 0.1314 ms per cinematic clay-pot pass, and 0.1951 ms per character-motion pass. The legacy passes are slower than the previous optimized measurements of 0.0751 and 0.1140 ms, and still faster than the original M4 baselines of 0.0989 and 0.1395 ms. The regression render times and raw frame benchmark are included with the test evidence.

Phase 3 is complete. The release is a local review archive. Nothing was published. Phase 4 awaits owner approval.
