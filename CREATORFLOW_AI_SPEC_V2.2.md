# CreatorFlow AI V2.2 — Personal Agent-Driven 2D Storytelling Studio

**Status:** Phase 4 technically approved. Phase 5 covers final readiness and handover. After owner approval of the handover, work proceeds one owner-approved episode at a time.

## 1. Product direction

CreatorFlow AI is a personal, local studio for producing vertical animated stories. Codex researches, prepares, creates, and revises episodes in the workspace. Remotion Studio provides the local preview, named scene timeline, props controls, and manual review. The approval-checked CLI is the canonical final export path.

The primary computer is an **Apple M4 Mac with 16 GB RAM**. Windows remains a secondary compatibility target. Phase 1 Lantern Relay, Phase 2 Marma360 clay-pot cooling, and the Phase 3 cinematic story, component gallery, rigs, review archives, and regression tests are retained as successful snapshots. React, TypeScript, SVG, Remotion, FFmpeg, Zod, Tamil fonts, aligned narration, deterministic animation, and shared 2D assets remain the technical foundation.

The project scope is limited to local authoring, review, and export. Custom dashboards and editors, Express, SQLite, authentication, cloud deployment, automated publishing, and 3D engines are outside the roadmap. The monthly cash budget across both brands is capped at ₹1,000. Paid services require explicit owner approval.

## 2. Brand configuration

Load all brand behavior from `brands/<brandId>/brand.json`. Each configuration defines `name`, `logo`, `watermark`, `colors`, `fonts`, `defaultLanguage`, `voice`, `captionStyle`, `musicMood`, `transitionStyle`, `intro/outro`, `ctaTemplates`, `categories`, `promptTemplates`, `publishingAccounts`, and `affiliateSettings`. Support bundled Tamil Unicode fonts such as Noto Sans Tamil and Noto Serif Tamil.

| Brand | Categories | Visual direction | Initial colors | Tagline |
| --- | --- | --- | --- | --- |
| Marma360 (`marma360`) | Tamil history, ancient civilizations, temples and temple architecture, Tamil culture and traditions, historical mysteries, science and engineering, archaeology, educational stories | Cinematic documentary with atmospheric polygon environments, dark backgrounds, gold typography, and historically respectful reconstructions. Distinguish verified facts from theories and legends. | Primary `#D6AC56`, background `#10151E`, secondary `#FFFFFF` | Discover the Unknown. |
| PickPannu (`pickpannu`) | Useful gadgets, product discovery, affiliate products, office, developer, mobile, bike, gym, travel, and home accessories, and budget comparisons | Energetic, high-contrast typography and fast-paced animated product demonstrations. Show verified prices and disclose affiliate relationships. | Primary `#B9FA60`, background `#102820`, secondary `#FFFFFF` | Smart Finds. Smart Life. |

## 3. Output requirements

- Primary output is `1080×1920` (`9:16`) at a configurable `30 FPS` default, encoded as H.264 MP4 with AAC audio. General episode length is `15–180s` with a target around `45s`. Future output presets include `1920×1080` (`16:9`) and `1080×1080` (`1:1`) from the same canonical timeline, with layout revalidated for each preset.
- Derive duration from actual narration and media timing. The timeline compiler subtracts transition overlap from the sum of scene durations and accounts for intentional intro, outro, and tail frames. Verify that transitions preserve the complete narration, captions, and required action beats. Meet a target runtime by editing or retiming the story and its narration.
- Support natural spoken Tamil, including appropriate code-mixing, and English narration. Export Tamil, English, or bilingual burned-in captions and `.srt` and `.vtt` files. Keep subtitle translation synchronized to aligned narration spans.
- Export the MP4, thumbnail, subtitles, and publishing metadata, with asset license records, affiliate disclosures, AI content disclosures where applicable, and output verification evidence.

## 4. Local architecture

- Node and npm workspaces provide validation and local commands. The existing scene-engine interface, polygon engine, L1–L8 registry, A1–A4 mix, and canonical timeline remain shared libraries.
- Episode manifests are organized in phase or production directories under episodes/. Each production episode owns its research, script, storyboard, cast, scene plan, narration, alignment, subtitle sources, audio beds, asset provenance, and approvals. Paths are resolved within the owning episode.
- The Studio command discovers validated manifests, prepares content-addressed local media, and generates registration data. Stable composition IDs come from immutable episode IDs. Studio folders are **Components**, **Marma360**, **PickPannu**, and **Legacy-Fixtures**. New episodes require no animation engine edit.
- Media assets are local and episode-specific. Studio and the CLI use the same render props, scene offsets, source timestamps, and normalized mix when using the same settings. Controls validate caption treatment and visibility plus a local listening level and mute flag. Listening overrides in Studio do not override an approved render without an explicit revision.
- Draft renders in Remotion Studio are review artifacts. Only the CLI export with matching creative, audio, preview, and current-input records qualifies as an approved local release.

### 4.1 Scene engine boundary

The canonical timeline supplies each scene’s ID, engine ID, timing, viewport, transition boundaries, and asset references. Engine-specific payloads are versioned and pass through the selected adapter’s schema and semantic validator. Each adapter validates its input, declares required assets for preloading, compiles a render plan, and evaluates it as a deterministic React scene at a given local frame, FPS, and viewport. Remotion mounts that scene in the existing visual layer stack. Audio, captions, branding, transitions, jobs, and publishing remain application services. `polygon-2d` is the only scene engine shipped in V2.1. A future engine can register its own payload schema and adapter against the same boundary without replacing the production pipeline.

### 4.2 Reusable polygon 2D animation engine

- **Characters and expressions.** Define reusable, named SVG body parts, joint anchors, face variants, silhouettes, proportions, wardrobe, and palettes. Support expression changes through approved face controls, including a neutral pose and expressive alternatives such as surprise and concern. Use reusable actions for idle, walking, running, and gestures such as pointing and waving. Calculate pose, root motion, and easing from the frame so playback and CLI rendering match.
- **Interactions.** Support typed reach, grip, carry, and release actions with prop anchors. Define the handoff frame and resolve the prop transform continuously when it changes between world space and a character’s hand. Validate overlapping ownership and action conflicts.
- **Environments and diagrams.** Build reusable layered polygon sets with scene coordinates, foreground and background depth, and prop anchors. Animate diagram paths, highlights, step reveals, map markers, and labels using timed tracks. Environments and imported assets can support the action within the scene.
- **Camera.** Support bounded pan, zoom, tracking, and reframing over the world. Keep screen-space captions and branding stable. Evaluate actor, prop, and diagram animation independently of the camera. Static imagery with zoom, pan, or parallax, overlay motion, and transitions alone do not count as completed 2D animation.
- **Continuity.** Approve and pin an episode cast manifest mapping each persistent character ID to a versioned rig, palette, proportions, face set, wardrobe, and asset hashes. Scenes reference those IDs and cannot override identity fields. A story-required costume variant must be defined in the manifest and approved while retaining the same character identity. Resume and scene regeneration reuse the pinned definitions. Any cast revision invalidates affected renders and downstream approvals.

### 4.3 Structured scene instructions

Keep `intent.json`, `layout.json`, and `choreography.json` as structured AI outputs. Scene instructions describe cast and environment references, placements, action and expression tracks, prop interactions, diagram beats, camera cues, and timing references. A trusted compiler resolves those cues against the approved asset manifest and actual narration alignment into a versioned `scene-plan.json` with canonical frame ranges. Engine actions, easing, components, and asset references come from allowlisted registries.

Validate the JSON shape with strict Zod schemas. Validate references, rig compatibility, asset provenance, finite coordinate and scale ranges, frame bounds, overlapping action channels, prop ownership, complexity limits, and brand safe areas before rendering. Reject invalid instructions with actionable diagnostics and support stage-level regeneration or a reviewed edit. AI supplies data only. Never execute AI-generated JavaScript, inject executable markup, or accept arbitrary component names, file paths, or remote URLs in scene plans. Keep SVG rendering inside trusted React components and load assets through the validated manifest.

## 5. Eight visual layers and four audio tracks

| Layer | Responsibility and component inventory |
| --- | --- |
| **L1 Background** | `SolidBackground`, `GradientBackground`, `ImageBackground`, `VideoBackground`, `TextureBackground`, and polygon environment backdrops. |
| **L2 Main visual** | Compose polygon actors, props, environments, and animated diagrams as the primary story action. Retain `CinematicImage` (zoom/pan/Ken Burns/parallax), `AIVideoClip`, `ProductShowcase`, `ImageSlideshow`, `SplitScreen`, `BeforeAfter`, and `AnimatedMap` for supported visual beats. |
| **L3 Commentary** | `Arrow`, `Spotlight`, `Highlight`, `FactCallout`, `LocationMarker`, `FeaturePointer`. |
| **L4 Atmosphere** | `Vignette`, `ColorOverlay`, `LightLeak`, `FilmGrain`. `Particles` and `Fog` are optional and performance-capped. |
| **L5 Typography** | `HookText`, `CinematicTitle`, `KineticText`, `FactReveal`, `NumberCounter`, `PriceReveal`, `FeatureList`, `CallToAction`. Enable Tamil Unicode and English wrapping, contrast, and coexistence with L2 in safe areas. |
| **L6 Captions** | `WordByWordCaption`, `HighlightedCaption`, `BilingualCaption`, `KaraokeCaption`. Burned-in captions and subtitle exports share real word alignment timing. |
| **L7 Branding** | `BrandLogo`, `Watermark`, `SocialHandle`, `AffiliateDisclosure`, `AIContentDisclosure`. |
| **L8 Transitions** | `Fade`, `CrossDissolve`, `ZoomTransition`, `SlideTransition`, with scene overlap included in the canonical duration. |

| Track | Responsibility |
| --- | --- |
| **A1 Voiceover** | Tamil and English TTS through providers such as Azure Speech (`ta-IN`), Sarvam AI, Google Cloud TTS, or Kokoro-82M for English. Use Whisper word-level alignment (`WordTimestamp[]`). |
| **A2 Music** | Mood-matched cinematic, mysterious, energetic, or product BGM, with ducking during narration and smooth fades. |
| **A3 Sound effects** | Frame-timed whoosh, impact, reveal, click, and chime cues. |
| **A4 Ambient** | Subtle temple ambience, wind, rain, and nature beds. |

The FFmpeg mixer prioritizes narration and targets `−14 LUFS` integrated. Verify loudness, clipping, silence, and audio/video alignment in the final output. Use consistent preview and export timing for all four tracks.

## 6. Episode workflow

Follow the authoring instructions in .agents/workflows/. Use the eight-stage sequence from research to export, with local files as the resumable checkpoints.

| Stage | Episode record |
| --- | --- |
| Research | Findings, claim-to-source mapping, rights and scope notes |
| Script | Owner-facing draft with intended timing and the language required for narration |
| Storyboard | Named visual beats, cast, shot durations, motion, captions, and safe areas |
| Character and assets | Pinned cast, assets, provenances, costs, and location-only changes where possible |
| Animation | Validated scene plan, deterministic choreography, registered assets, and transition overlap |
| Voiceover and audio | Actual audio, word alignment, independent narration QA, translations, four local tracks, and master |
| Preview and review | Independent Studio playback, review MP4, media checks, and a content-addressed review receipt |
| Manual export | Matching human approval, final MP4, thumbnail, Tamil/English/bilingual SRT and VTT, metadata, credits, and verification |

Ask the owner to choose and approve a topic once Studio registration works, then present the creative plan before creating production assets. Record approval of the actual preview and pronunciation quality before final export. Save drafts and evidence locally. Publishing is a separate manual owner activity.

## 7. Corrections and approval invalidation

Resolve each correction to an episode and a scene ID or absolute timestamp in the canonical timeline. During a transition, identify both overlapping scenes and ask only if the intended edit cannot be inferred. Update the relevant scene or episode-local settings. Reuse unchanged, content-addressed source assets, audio masters, and dependencies. Re-run validation and refresh the Studio registration. A changed preview input invalidates its prior approval through fingerprint mismatch. Creative changes also require review of the revised creative plan. Another episode’s content and approvals remain independent when its inputs and shared render code are unchanged.

## 8. Rendering and validation

Keep one active canonical render or verification job and Remotion concurrency one. Cache local mixes and bundles by content. Use 360×640 H.264 previews at 30 FPS, and 1080×1920 H.264 with AAC at 30 FPS for approved exports. Preserve audio onset, transition overlaps, caption timestamps, Tamil glyphs, and viewport safe areas. Report render time and sampled memory on the Mac. Keep decoded frame comparisons, FFprobe, source-audio checks, loudness, and proof of independent playback of two narrated episodes.

## 9. Phase gates

| Phase | Scope |
| --- | --- |
| 0–3 | Approved existing environment, polygon engine, audio and captions, and cinematic visual library. Preserve the original releases. |
| 4 | Local Studio discovery, named scenes, isolated audio, documented agent workflows, corrections, approval-gated export, and one new owner-approved Marma360 episode. Deliver Phase-4-Review.zip and stop for review. |
| 5 | Consolidate authoring workflows, deliver brand templates and operating guides, verify a clean Apple M4 setup and previously approved episodes, and stop for owner handover approval. |
| Production | After handover approval, produce one owner-approved episode at a time using the established workflow. |

## 10. Tests and review package

Keep the 65 existing regression tests and add tests for manifest validation, unique registration, scene timing, episode-isolated media, correction targeting, controls, and approval invalidation. Verify legacy compositions and actual Studio playback of both narrated episodes. Include actual rendered outputs, Studio screenshots, implementation report, project status, source, workflows, test reports, and SHA-256 checksums in the Phase 4 review package. Exclude credentials, environment files, dependencies, caches, and unrelated private workspace data.
