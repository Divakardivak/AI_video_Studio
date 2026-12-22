# CreatorFlow AI — V2.1 · AI-Powered 2D Storytelling Studio

**Status:** Approved for phased implementation. Each phase and release checkpoint remains subject to owner approval.

## 1. Product vision and delivery constraints

CreatorFlow AI is a local-first production studio for faceless YouTube Shorts, YouTube videos, and Instagram Reels. The primary production mode is polygon-style 2D animated storytelling. A creator supplies a topic or product URL and uses the studio to research, script, storyboard, animate, narrate, review, and export a finished episode without manual editing in CapCut, Premiere Pro, or VN Editor. The product is intended for YouTube monetization, Instagram growth, affiliate marketing, product discovery, and sponsored content.

The first product milestone is a complete, verified **30–45 second animated story** produced by the CLI. It must contain a hook, development, and payoff, with narration, captions, and a final audio mix. Approve this story before dashboard development starts. Keep the wider production duration range and dashboard in the roadmap.

Plan for approximately two development hours per day. Deliver working, tested increments and document architecture and commands for a React and TypeScript developer learning backend development. The primary development, rendering, and performance-validation hardware is an **Apple M4 Mac with 16 GB RAM**. Windows compatibility is a secondary requirement. Keep the local-first architecture portable to Windows and Linux, with zero mandatory cloud databases or Docker. Use existing AI providers and Remotion. Blender, Sculta, Three.js, and all other 3D engines are outside the current scope.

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

## 4. Architecture and repository structure

Use an npm workspace modular monolith with strict TypeScript, ESLint, and Prettier. The local CLI and, later, Express API call the same production services. The timeline compiler owns timing, the renderer dispatches to the scene engine selected in a trusted registry, and Remotion owns composition, preview, and frame rendering. FFmpeg and FFprobe handle audio mixing and media verification.

```text
creatorflow-ai/
├── AGENTS.md
├── .agents/workflows/
├── story-engine/               # Hooks, story structure, tone, and editorial rules
├── brands/                     # Marma360 and PickPannu configuration
├── episodes/                   # Versioned episode artifacts and verified outputs
├── packages/
│   ├── shared/                 # Zod schemas, engine contracts, canonical timeline compiler
│   ├── animation-2d/           # React/TypeScript/SVG rigs, actions, diagrams, and scene adapter
│   ├── video-engine/           # Remotion Root, UniversalVideoComposition, L1–L8, A1–A4
│   ├── ai-engine/              # Research, script, intent, layout, choreography, providers
│   ├── storage/                # Local files and repository/storage interfaces
│   └── publishing/             # Manual export pack and optional approved social integrations
├── apps/
│   ├── api/                    # Express REST + SSE, SQLite job state and usage
│   └── web/                    # React/Vite dashboard and Remotion Player editor
├── assets/                     # Bundled fonts, BGM, SFX, reusable art, and fixtures
├── scripts/                    # CLI create, render, validate, and verify commands
└── tests/
```

- Keep `remotion`, `@remotion/cli`, `@remotion/media`, `@remotion/media-utils`, `@remotion/google-fonts`, `@remotion/transitions`, `sharp`, `ffmpeg`, and `ffprobe`. Use `<Audio>` and `<Video>` from `@remotion/media` for the browser preview and CLI render, with bundled fonts available locally.
- Keep Node.js, Express, TypeScript, Zod, and SSE (`text/event-stream`) in the API. Persist jobs and usage in SQLite (`better-sqlite3` or an existing SQLite adapter) and artifacts in `episodes/` and `storage/`. Use repository and storage interfaces to preserve future portability. Persist stage state, artifact references, retries, cancellation, and approval records. Resume from valid checkpoints and invalidate dependent artifacts when approved inputs change.
- Keep React, TypeScript, Vite, React Router, TanStack Query, and `@remotion/player` for the later dashboard.
- Every AI provider has a deterministic local fixture fallback so the entire pipeline runs at ₹0 in tests and local fixture production.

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

## 6. Resumable nine-stage production pipeline

| Stage and artifact | Requirements |
| --- | --- |
| **1. Research** · `research.json` | Verify facts, claims, prices, and product specs. Store source URLs and distinguish evidence from theories, legends, or unverifiable claims. Treat external content as untrusted. |
| **2. Script** · `script.json` | Use hook, curiosity, story or explanation, payoff, and CTA. A typical 45-second outline is 0–3s, 3–10s, 10–30s, 30–40s, and 40–45s respectively. Fit beats to the actual recorded or generated narration. Support natural Tamil or English and English translation for Tamil scripts. |
| **3. Intent** · `intent.json` | Storyboard communication goals, emotion, focal points, scene-local action, cast and environment needs, diagram beats, and optional image or clip prompts. |
| **4. Assets** · `assets.json` | Resolve reusable rigs and props, version and pin the episode cast, generate or import supplemental images and clips as needed, generate or import TTS audio, run Whisper alignment, and translate captions. Record hashes, license, provenance, and cost. |
| **5. Layout** · `layout.json` | Select L1–L7 components from `ComponentRegistry`. Specify scene positions, layer associations, framing, caption margins, safe areas, and contrast. |
| **6. Choreography** · `choreography.json`, compiled `scene-plan.json` | Schedule actions, expressions, prop interactions, environment and diagram animation, camera cues, transitions, SFX, and captions. Resolve frames from actual alignment and media durations. |
| **7. Audio Direction** · `audio.json` | Mix A1–A4 with narration-first ducking, fades, and the loudness target. |
| **8. Validation** · `validation.json` | Check schemas, asset existence, character consistency, action coverage, safe areas, Tamil font rendering, captions, audio clipping and silence, and budget. Produce four verification stills per scene including a story action where present. |
| **9. Rendering** · `render-manifest.json` | Render `final-video.mp4`, generate `thumbnail.png`, `subtitles.srt`, `subtitles.vtt`, and `publishing.json`, and record FFprobe results and quality review evidence. |

Record human approval of the script, storyboard, cast, and cost estimate before paid asset generation. Require human approval of the animated preview before starting a final export. Manual export packaging is available at the first story milestone, with technical artifacts usable for internal review beforehand. Require human sign-off on the exact final MP4 and metadata before release. Edits invalidate the affected approval and any approval downstream. Never publish automatically or on a schedule. Optional later YouTube Data API and Instagram Graph API integrations require a deliberate human publish action for the approved artifact and destination. Keep provider secrets on the local/backend side.

## 7. Generation modes and budget

- **Economy · default.** Use reusable polygon rigs, effects, environments, and diagrams, local Remotion rendering, and fixture, local, or low-cost TTS. Use optional cached or imported stills as supporting assets. Aim for ₹33 per episode across 30 episodes per month.
- **Hybrid.** Use polygon animation for the story and selected AI clips for supporting beats.
- **Premium.** Retain multi-clip AI footage as an optional secondary production mode. The launch milestone and animation acceptance gates use polygon animation.
- **Enforcement.** Default monthly cap is ₹1,000. Estimate episode cost and check remaining budget before paid calls. Track actual and estimated usage in SQLite and reserve known costs before calling providers so retries or overlapping work cannot overspend. Reuse unchanged approved assets and cache provider responses by relevant inputs. When budget is insufficient, switch to Economy with cached, local, or fixture assets. Pause purchases when funds are exhausted and require explicit owner approval to raise or override a configured limit before spending resumes. Budget independently of ChatGPT Plus and verify each provider’s current rates and quotas during integration.

## 8. Laptop performance and render verification

- Optimize and benchmark the animation engine and Remotion renderer on an Apple M4 Mac with 16 GB RAM. Keep Windows as a secondary compatibility target and report Windows performance only from measurements on Windows hardware. Default motion previews to `360×640` at the episode FPS to preserve timing. Use range previews and stills for quick checks. Produce full-resolution release MP4s with the same scene data and timing. Downscale preview assets where applicable.
- Enforce one active render job across CLI and API through the shared local job runner, including preview and still batches. Default Remotion render concurrency to `1` and run memory-heavy FFmpeg work sequentially with rendering. Queue other work and persist progress and cancellation state.
- Cache source files, normalized assets, preview derivatives, rig definitions, and reusable compiled scene data with content and settings hashes. Invalidate affected entries when inputs or tool settings change. Budget polygon nodes, animated tracks, SVG filters, and raster dimensions. Reuse geometry, keep particles and fog optional, and cap expensive effects. Record hardware, browser, cache state, render and encode time, and peak sampled memory for representative previews and finals on the primary Mac before setting numeric performance thresholds. Compare baseline and optimized runs with the same fixtures, browser, resolution, renderer settings, and cache conditions.
- At every milestone that adds or changes rendered behavior, render an actual 2D animated MP4. Check it with FFprobe for format, codec, dimensions, FPS, expected duration, and audio stream where required. Decode and compare selected action frames while holding the camera fixed or excluding its transform. Verify pose, expression, prop, or diagram changes in the relevant region and review playback for readability, timing, and continuity. FFprobe and stills complement playback review.
- The first complete story must pass full-resolution verification and include at least one returning character with consistent appearance, a legible character action, a prop interaction or animated diagram that advances the story, and a cut or camera move. The engine test fixtures independently exercise walking, running, expressions, gestures, object interaction, environment composition, diagram animation, and camera controls. Record commands, artifact paths, FFprobe results, visual checks, and remaining issues in `PROJECT_STATUS.md`.

## 9. Implementation roadmap

| Phase | Deliverable | Exit gate |
| --- | --- | --- |
| **0 · Approval, environment, and docs** | After specification approval, inspect the workspace and verify Node, FFmpeg, FFprobe, Remotion compatibility, and Noto Sans Tamil. Establish commands, workspace structure, `AGENTS.md`, and `PROJECT_STATUS.md`. | Record preflight results and target-machine access for profiling. |
| **1 · Remotion and reusable 2D foundations** | Build the scene adapter, `ComponentRegistry`, `UniversalVideoComposition`, core L1/L2/L5/L7/L8, SVG rigs, action clips, cast manifest, camera, environments, props, and diagrams. Use small deterministic fixture scenes as features land. | Render and verify a `1080×1920` polygon animation MP4, with motion evidence beyond camera movement. Verify each new rendered capability with a fixture MP4. |
| **2 · Audio, captions, and animated story** | Wire A1–A4, Whisper alignment, Tamil and English L6 captions, and SRT/VTT. Produce a complete 30–45 second fixture-backed CLI story using audible narration and word timestamps derived from that same audio. Provide thumbnail and manual export packaging. | Verify preview and final MP4s. Review the first full story against timing, animation, audio, caption, continuity, and export criteria. Obtain owner sign-off before dashboard work. |
| **3 · Full layer library and visual QA** | Complete the L1–L8 inventory, reusable actions and visual variants, four-still QA, and the Remotion Studio gallery. | Render and verify MP4 fixtures covering the added behavior, and rerender the reference story. |
| **4 · Resumable AI pipeline and CLI** | Connect the nine stages, structured validation, artifact reuse, and fixture services. Produce **Marma360 Ep 001 (Thanjavur Brihadisvara Temple)** and **PickPannu Ep 001 (Desk Accessory)** via CLI. The Marma360 episode can be the Phase 2 reference story and be regenerated through the full pipeline here. | Verify both animated MP4s and their export packs. Exercise invalid instruction rejection, resume, and scene regeneration in fixture mode. |
| **5 · Real providers and budget** | Integrate Gemini/OpenAI/Ollama interfaces, Tamil TTS (Azure Speech or Sarvam), Whisper, image generation for supplemental assets, and SQLite cost tracking with pre-call controls. | Verify a real-provider animated episode within its approved estimate and exercise offline budget fallback. |
| **6 · Express and SQLite job runner** | Add versioned endpoints (`/api/v1/projects`, `/api/v1/jobs/:id/events` for SSE, `/api/v1/brands`, `/api/v1/assets`, `/api/v1/usage`), resumable state machine, cancellation, retries, scene regeneration, and the single render-job policy across entry points. | Render and verify an API-driven animated MP4. Verify queueing, cancellation, resume, and CLI/API timing parity. |
| **7 · Dashboard** | After the story gate, build the Create Video wizard, Projects, structured Remotion Player editor, AI Assets, Component Library, Brands, and Cost views. | Render and verify a dashboard-driven animated MP4 and check Player-to-export parity. |
| **8 · Export and optional integrations** | Keep manual export as the default. Add optional YouTube and Instagram integrations behind review and an explicit human publish action. | Verify an export pack against the exact approved animated MP4 and exercise approval invalidation without posting publicly. |
| **9 · Testing and handover** | Complete regression verification and `README.md`, `ARCHITECTURE.md` with Mermaid diagrams, `COMMANDS.md`, and `DEVELOPER_HANDOVER.md`. | Pass the automated suite and verify a clean, reproducible reference story render and export on the target profile. |

## 10. Testing and implementation rules

- Use Vitest for schema, timeline, engine logic, and API tests, Supertest for REST and SSE, and Playwright for dashboard E2E after Phase 7. Include fixture-mode integration tests at ₹0, Remotion still checks, decoded MP4 frame checks, FFprobe verification, and parity across preview, CLI, and API rendering. Cover brand-specific typography, real timestamp pacing, caption formats, audio mixing, episode continuity after regeneration, budget, approvals, caching, and job recovery.
- Implement in phases after owner approval. Count a feature as implemented when it works through its normal entry point and meets its verification gate. Keep `PROJECT_STATUS.md` current with evidence and retain readable technical documentation for handover.
