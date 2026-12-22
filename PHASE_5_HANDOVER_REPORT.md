# Phase 5 production readiness and handover

CreatorFlow AI is ready for one-at-a-time local episode production after handover approval. Phase 5 reused the approved projects and did not create a new production episode. The production path remains Codex for authoring, native Remotion Studio for review, and the approval-checked CLI for local export.

## Handover

| Deliverable | What it covers |
| --- | --- |
| [README](README.md) | Mac setup and commands to launch or refresh Studio, locate a scene, render and verify a preview, run tests, and export an approved episode. |
| [Episode production guide](docs/EPISODE_PRODUCTION_GUIDE.md) | Topic and creative gates, a ₹1,000 monthly cap across both brands, rights, Tamil and English narration and captions, exact approval records, local corrections and final checks. |
| [Brand templates](templates/episodes/README.md) | A Marma360 courtyard starter with Meena and a PickPannu demo-stage starter with Arul. Their draft manifests stay outside discovery until an approved production episode has its required inputs. |
| [Reusable Codex prompt](docs/NEW_EPISODE_PROMPT.md) | A prompt for one topic and one episode, with explicit checkpoints for the creative plan and exact picture and narration. |
| [Workspace instructions](AGENTS.md) | The eight existing agent workflows consolidated around one production guide and command reference. |

Production episodes use an independent `production` output group and retain stable `Episode-<id>` registrations. Phase 5 added release validation for the existing manifest pipeline. It requires narration QA, an approved cast and cost estimate, and a 1080×1920 timeline at 30 FPS. An episode-specific minimum is checked at full export. Draft pacing can be reviewed without imposing a global duration. The 45-second instruction for the ice story remains episode-specific. Monthly spend tracking is a manual production record and paid services require direct owner approval.

## Verification on the primary Mac

- A fresh scratch workspace with no dependencies or render caches installed 376 locked packages from the local npm cache. TypeScript, ESLint and 82 tests passed. The catalog discovered six episode manifests plus the PickPannu gallery variant. The locator resolved the ice episode at five seconds to `drop-in-the-glass`, local frame 150, and resolved the payoff to frame 1,048. [Clean setup transcript](artifacts/phase-5/evidence/clean-setup.txt)
- The Marma360 and PickPannu template tests validate the starter scene and cast, and confirm automatic registration of completed temporary manifests. The optional local Whisper helper aligned 20 English words from a scratch reading of the existing ice hook and generated an independent transcript. This test did not produce English release media. [Test JSON](artifacts/phase-5/evidence/vitest.json) · [English alignment evidence](artifacts/phase-5/evidence/english-alignment-smoke.json)
- Native Remotion Studio ran on loopback from the clean setup. The two narrated Marma360 episodes played with distinct content-addressed WAVs, visible Tamil captions, and named scenes. Studio showed a scratch label edit after preparation and browser reload, and then showed the restored label after a second refresh. During a render, a second preparation command was rejected by the shared lock. [Studio playback evidence](artifacts/phase-5/evidence/studio-playback.json) · [Studio refresh evidence](artifacts/phase-5/evidence/studio-refresh.json) · [Single-job lock evidence](artifacts/phase-5/evidence/single-job-lock.txt)
- The archived Phase 4 source accepted the existing owner approval and produced a verified full-resolution H.264/AAC replay. It contained 1,383 frames, passed parity in all five scenes, and measured −14.14 LUFS. It took 97.32 seconds end to end, with 2,202 MiB sampled peak process-tree RSS and render concurrency one. The replay was written to an isolated workspace. Its MP4 bytes differ from the original encoding, which remains the preserved approved release. [Replay metrics](artifacts/phase-5/evidence/archive-replay/metrics-full.json) · [Replay verification](artifacts/phase-5/evidence/archive-replay/verification-full.json)
- A scratch correction changed only Meena’s expression at five seconds in the intended shot. It reused the ice mix and left the other narrated episode’s digest and mix unchanged. The same archived CLI then rejected the old preview approval. The current CLI also rejected the earlier approval after the shared release scripts changed. [Correction proof](artifacts/phase-5/evidence/correction-proof.json) · [Stale approval rejection](artifacts/phase-5/evidence/stale-approval.txt) · [Shared-source approval rejection](artifacts/phase-5/evidence/source-approval-gate.txt)

- All four prior review archives match their preserved hashes. Each archived MP4 entry also matches its archived checksum and the corresponding workspace file. [Archive checks](artifacts/phase-5/evidence/preserved-verification.txt) · [Archived MP4 checks](artifacts/phase-5/evidence/archived-media-verification.txt)

## Render regressions

| Output | Runtime | End-to-end render | Sampled peak process-tree RSS |
| --- | ---: | ---: | ---: |
| Lantern Relay preview at 360×640 | 10 s | 23.29 s | 1,706 MiB |
| Lantern Relay final-size regression at 1080×1920 | 10 s | 19.37 s | 895 MiB |
| Ice preview at 360×640 | 46.1 s | 86.21 s | 1,191 MiB |

Each render used concurrency one. Both full-size and preview Lantern Relay files passed FFprobe, decoded character and prop motion, and sampled parity. The Ice preview regenerated byte-for-byte against the owner-approved preview and passed decoded action, speech synchronization, captions and loudness checks. [Render transcript](artifacts/phase-5/evidence/render-regressions.txt)

## Changed source

- [Episode input validation](scripts/episode-input.mjs) adds the production output group, creative requirements, narration-language checks, and per-episode minimum validation.
- [Render](scripts/render.mjs) and [episode verification](scripts/verify-episode.mjs) apply the minimum at full resolution and use the existing narration approval gate.
- [Whisper fixture alignment](scripts/align-whisper-fixtures.mjs) reads the approved script language for Tamil or English. The [handover tests](tests/production-handover.test.mjs) cover both template brands, production discovery, creative invalidation, duration, and English caption routing.
- Engine components, rigs, brand presets, approved episode files, and review archives retain their earlier contents. Windows remains a compatibility target and was outside this verification.
