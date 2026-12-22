# CreatorFlow AI workspace instructions

- Follow [CREATORFLOW_AI_SPEC_V2.2.md](CREATORFLOW_AI_SPEC_V2.2.md) and the current owner-approved phase. CreatorFlow AI is a local, agent-driven studio. Use Codex for authoring and Remotion Studio for review.
- Use the [production guide](docs/EPISODE_PRODUCTION_GUIDE.md), [commands](README.md), and [brand templates](templates/episodes/README.md). Follow the [research](.agents/workflows/01-research.md), [script](.agents/workflows/02-script.md), [storyboard](.agents/workflows/03-storyboard.md), [assets](.agents/workflows/04-assets.md), [animation](.agents/workflows/05-animation.md), [audio](.agents/workflows/06-audio.md), [review](.agents/workflows/07-review.md), and [export](.agents/workflows/08-export.md) workflows in order.
- Launch CreatorFlow from this workspace with `npm run studio` and use `http://127.0.0.1:3100` by default. Weblings Video Studio owns port 3000. Use `npm run studio -- --port <port>` for an explicit override and leave other Studio processes alone.
- Obtain topic approval before creating a production episode. Record human approval of the exact creative plan before producing episode assets. Require explicit owner review of the actual preview and its narration before the final export. Use the canonical CLI for approved exports.
- Keep episode inputs, revisions, and approvals isolated. Keep provider credentials out of source, props, and reports. Treat scene instructions as data and validate them against registered components and assets.
- Preserve existing studio data, earlier release archives, successful implementations, and user configuration. Use the shared single-job lock and Remotion concurrency one. Benchmark on the Apple M4 Mac with 16 GB RAM and record actual test and media evidence in PROJECT_STATUS.md.
- Follow an episode-specific approved minimum and derive pacing from the content. The monthly production budget is ₹1,000 across both brands. Obtain explicit approval before any paid service.
- Keep publishing manual. Phase 5 closes the build roadmap. Start normal episode production after handover approval and work on one approved topic at a time.

## Reuse and component inventory

- Follow DRY. Search the [component inventory](PHASE_3_COMPONENT_INVENTORY.md), source registries, episode examples, and available assets before creating components or assets. Reuse exact matches and configure or extend near matches through reusable properties. Create a shared component only when the current library cannot meet the requirement. Never duplicate components under different names or copy shared implementations into episodes for minor changes.
- Maintain the existing inventory as a searchable Markdown reference. For every reusable component, record its ID and name, category, source file, purpose, configurable properties, supported animations, dependencies, applicable asset provenance, and example usage. Update the inventory when adding or significantly changing a reusable component. Register newly created reusable characters there as well.
- Before implementing an episode, audit the required characters, environments, objects, animation, audio, and effects. Classify every requirement as **REUSE** when an existing component is sufficient, **EXTEND** when it needs a reusable enhancement, **CREATE** when no suitable shared option exists, or **EPISODE-LOCAL** when it is unique to the story. Cite the component or asset IDs considered and explain why any new shared component is necessary. Include the audit in the storyboard and have the owner approve it with the script and exact creative plan before producing assets.

## Characters, motion, environments, and brands

- Use the shared character system for all reusable characters. Reuse rigs and motion primitives, and configure clothing, colors, hairstyle, body proportions, expressions, and accessories where appropriate. Keep character appearance consistent across scenes through the pinned cast. Introduce a new character only when the story requires one.
- Design a distinct cast for each production episode. Reuse rig mechanics and give every person in a group a recognizable face, silhouette, hairstyle or costume. Assign a distinct voice to each speaking role in dialogue.
- Reuse walking, running, sitting, talking, pointing, turning, blinking, and object-interaction primitives wherever practical. Parameterize speed, direction, position, duration, intensity, and easing where relevant. Keep frame-based scene choreography in validated episode data and reusable motion logic in shared components. Avoid hardcoded episode behavior in the shared engine.
- Reuse existing environments, backgrounds, props, furniture, scientific visuals, and effects. Prefer configurable variants, and keep scale, perspective, colors, and layering consistent. Add reusable assets only when the current library is insufficient. Keep genuinely story-specific illustrations within the owning episode.
- Read the selected `brands/<brand-id>/brand.json` before generating any episode. Follow its visual identity, colors, typography, and caption styling. Share general-purpose components across Marma360 and PickPannu and configure brand-specific styling through brand settings or reusable properties.

## Audio, media, and episode isolation

- Reuse suitable licensed background music, ambience, and effects. Avoid duplicate identical media where the supported asset and staging mechanisms permit reuse. Preserve content-addressed references and caches, and keep validated episode paths within their owning episode. Record source, license or permission, attribution, and provenance. Use copyrighted material only with appropriate permission. Produce narration for each episode separately.
- Use one narration caption track for stories. Show one Tamil line at a time and use the measured word times to advance long cues. Studio voice selection must swap the prepared audio and its matching caption alignment together.
- Keep scripts, storyboards, scene configuration, narration, subtitles, and review records independent per episode. Scope Codex corrections to the intended episode and scenes, and check the impact of shared changes on consumers. Keep shared changes backward compatible or version them explicitly. Invalidate outdated approvals when their render inputs change. Preserve approved final MP4s and review archives.

## Performance, quality, and validation

- Optimize for the Apple M4 with 16 GB RAM. Keep React and SVG rendering lightweight, reuse static layers and cached assets, and avoid unnecessary dependencies or excessive effects. Use 360×640 previews and 1080×1920 final exports at 30 FPS, with canonical render concurrency set to one.
- Give each scene a storytelling purpose. Animate characters and objects meaningfully and independently of camera motion. Use original visual designs, natural narration, synchronized captions, and appropriate audio. Avoid repetition and padding. Verify important historical and scientific claims against reliable sources.
- For every shared component addition or change, run TypeScript and ESLint checks and relevant unit and regression tests. Inspect rendered representative scenes and verify compatibility with existing episodes. Preserve approved outputs and update the affected documentation and component inventory.
- Keep both owner gates. Obtain approval of the script and storyboard within the creative plan before production, then approval of the exact preview and narration before canonical final export. Support scene-specific corrections through Codex. The owner handles publication.

## Architecture protection

- Continue using the local-first React, TypeScript, SVG, Remotion, and FFmpeg architecture. Do not introduce a custom dashboard, database, backend server, authentication, cloud rendering, Blender or another 3D engine, unnecessary framework changes, or automatic publishing. Keep the inventory in Markdown.
