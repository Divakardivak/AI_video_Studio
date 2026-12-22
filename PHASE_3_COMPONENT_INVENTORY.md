# Phase 3 visual component inventory

The [visual schemas](packages/shared/src/visual.ts) validate timing, positioning, local media IDs, text bounds, and effect intensity. The [layer implementation](packages/video-engine/src/visual-components.tsx) renders the same registered components in the story and Studio gallery. Styling inherits the Marma360 or PickPannu brand. All entries have a gallery fixture and an individual schema regression.

| Layer | Component | Behavior | Rendered fixture scene |
| --- | --- | --- | --- |
| L1 | SolidBackground | Timed brand or explicit color. | background-1 |
| L1 | GradientBackground | Animated gradient direction. | background-2 |
| L1 | ImageBackground | Registered local still. | background-3 |
| L1 | VideoBackground | Looped local MP4 background. | background-4 |
| L1 | TextureBackground | Deterministic CSS texture. | background-5 |
| L2 | CinematicImage | Eased pan and zoom of registered art. | commentary-2 |
| L2 | AIVideoClip | Actual local clip playback. The fixture uses original Lantern Relay footage. | visual-1 |
| L2 | ProductShowcase | Product art, configurable label, moving highlight. | visual-2 |
| L2 | ImageSlideshow | Registered images with timed crossfades. | visual-2 |
| L2 | SplitScreen | Two images with a divider. | visual-3 |
| L2 | BeforeAfter | Moving before/after reveal. | visual-3 |
| L2 | AnimatedMap | Progressive route and map markers. | visual-4 |
| L3 | Arrow | Drawn SVG arrow. | commentary-1 |
| L3 | Spotlight | Moving focus mask. | commentary-1 |
| L3 | Highlight | Timed accent ring. | commentary-1 |
| L3 | FactCallout | Timed fact card. | commentary-2 |
| L3 | LocationMarker | Timed location pin. | commentary-2 |
| L3 | FeaturePointer | Timed pointer label. | commentary-2 |
| L4 | Vignette | Radial darkening. | atmosphere-1 |
| L4 | ColorOverlay | Validated overlay strength. | atmosphere-1 |
| L4 | LightLeak | Moving warm gradient. | atmosphere-1 |
| L4 | FilmGrain | Deterministic grain pattern. | atmosphere-2 |
| L4 | Particles | At most sixteen animated particles. | atmosphere-2 |
| L4 | Fog | One opacity-capped fog gradient. | atmosphere-2 |
| L5 | HookText | Tamil and English hooks. | typography-1 |
| L5 | CinematicTitle | Tamil Unicode cinematic title. | transition-4 |
| L5 | KineticText | Staggered word entrances. | typography-2 |
| L5 | FactReveal | Animated fact reveal. | typography-2 |
| L5 | NumberCounter | Bounded count-up. | typography-3 |
| L5 | PriceReveal | Declarative price reveal. | typography-3 |
| L5 | FeatureList | Staggered feature list. | typography-4 |
| L5 | CallToAction | Framed call to action. | typography-4 |
| L6 | WordByWordCaption | Measured active word. | captions-1 |
| L6 | HighlightedCaption | Timed word highlight. | captions-1 |
| L6 | BilingualCaption | Timed words and translation. | captions-2 |
| L6 | KaraokeCaption | Progressive word fill. | captions-2 |
| L7 | BrandLogo | Brand initial and name. | branding-1 |
| L7 | Watermark | Configured brand wordmark. | branding-1 |
| L7 | SocialHandle | Configurable handle. | branding-1 |
| L7 | AffiliateDisclosure | Affiliate disclosure. | branding-2 |
| L7 | AIContentDisclosure | AI-content disclosure. | branding-2 |
| L8 | Fade | Fade through brand background. | transition-1 |
| L8 | CrossDissolve | Smooth overlap blend. | transition-2 |
| L8 | ZoomTransition | Scale and overlap opacity. | transition-3 |
| L8 | SlideTransition | Horizontal overlap reveal. | transition-4 |

## Character, set, and diagram fixtures

The motion fixture includes Meena and Arul, the courtyard and six other environments, and examples of walking, running, turning, pointing, sitting, standing, waving, reaching, lifting, carrying, drinking, tracking, and close framing. The clay-pot story includes the porosity, vapor, temperature, and airflow diagrams. Legacy environments and diagrams remain registered.

The shared [cinematic human](packages/animation-2d/src/cinematic-human.tsx) takes pinned [appearance properties](packages/shared/src/index.ts) for build, face, hair, palette, wardrobe, accessories, and height. Its motion comes from the existing polygon rig and pose tracks. Use distinct appearance configurations for production characters and keep each person’s configuration stable across their shots. [EP001 cast example](episodes/production/ep001/cast.json)

Narrated stories use the shared [caption component](packages/video-engine/src/composition.tsx) with [timed cue splitting](packages/shared/src/captions.ts). Studio’s [voiceTake prop](packages/video-engine/src/studio-root.tsx) selects an episode-owned, validated mix and caption alignment. See the [production guide](docs/EPISODE_PRODUCTION_GUIDE.md#distinct-casts-and-dialogue-voices) for dialogue and voice variants.

The silent gallery uses illustrative cue intervals to demonstrate the four caption treatments. Story captions use the verified narration alignment. Gallery video layers use a licensed local fixture and require no external media service.

## Shared masonry components

The [masonry renderer](packages/animation-2d/src/masonry.tsx) and [scene schema](packages/animation-2d/src/schema.ts) accept bounded numerical artwork data. The EP001 [temple design](episodes/production/ep001/assets/temple-art.json) is an original illustrated reconstruction, and its [scene plan](episodes/production/ep001/scene-plan.json) contains the typed instances. Shared code supplies the animation and layout. Episode data supplies the monument geometry, color, and schematic mark shapes.

| ID · component | Category and purpose | Parameters and supported animation | Dependencies, provenance and example |
| --- | --- | --- | --- |
| `masonry-stone` · `MasonryStone` | SVG prop and common block form | Position, width, height and palette. The prop registry uses shared pickup, handoff, carry and release. | Shared `Point` and polygon prop registry. Original CreatorFlow facets. EP001 `rajaraja-and-the-site`. |
| `masonry-worksite` / `masonry-court` · `masonryCourt` / `Elevation` | Layered shared set and profile renderer | Validated tier count, base, summit and depth, stone colors, and incomplete/completed set variants. Can be reframed with shared cameras. | `setFor("temple", {showMotif: false})`, memoized SVG layers and local profile data. Default legacy motif remains available. EP001 `rajaraja-and-the-site` and `read-the-tower`. |
| `masonry-lift` · `MasonryLift` | Diagram of a stone moving past a fixed reference | Anchor, timed progress and frame rate. Raises the stone and offsets procedural grit. | `MasonryStone` and shared interpolation. Original schematic. EP001 `stone-in-the-air`. |
| `masonry-courses` · `MasonryCourses` | Demonstrate inward-stepping courses above a void | Anchor, cue duration and progress. Moves individual blocks and narrows the measuring bracket. | `MasonryStone`, diagram plate and shared easing. Original explanatory art. EP001 `inside-the-tower`. |
| `masonry-ramp` · `MasonryRamp` | Illustrate transport on a generic incline | Anchor, cue duration and progress. Draws an incline and moves a block along it. | `MasonryStone`, diagram plate and shared easing. Original unscaled graphic. EP001 `ramp-hypothesis`. |
| `masonry-tier-trace` · `MasonryTierTrace` | Identify diminishing levels in an elevation | Anchor, timed progress and the validated tower profile. Advances level accents and the guide. | Shares elevation coordinates. Original schematic. EP001 `thirteen-tiers`. |
| `masonry-inscription` / `masonry-finial` · `MasonryInscription` / `MasonryFinial` | Evidence plates for inscribed stone and crown detail | Anchor, cue range, supported palette and bounded decorative paths. Move a raking light or draw the finial marker. | Shared SVG crown and local episode geometry. Marks are original stylization. EP001 `evidence-in-stone`. |
| `masonry-air` · `MasonryAir` | Sparse foreground stone dust and air | Anchor, frame and FPS. Nine deterministic motes drift and fade. | Existing diagram registry and bounded SVG count. Original procedural effect. EP001 `read-the-tower`. |

## Shared Arctic components

The [Arctic renderer](packages/animation-2d/src/arctic.tsx) provides reusable snow/ocean environments, non-graphic seal and membrane props, and animated craft/kayak diagrams registered in [the polygon engine](packages/animation-2d/src/index.tsx).

| ID · component | Category and purpose | Parameters and supported animation | Dependencies, provenance and example |
| --- | --- | --- | --- |
| `arctic-coast` / `arctic-sea` · `ArcticCoast`, `ArcticCoastFront`, `ArcticSea` | Layered snow-covered Arctic coast and ocean environments | Memoized background/foreground SVG layers with glacial peaks, icy water, and directional sunlight. | Shared `environments` registry. Original CreatorFlow polygon art. `seal-gut-parkas`. |
| `arctic-human` · `ArcticHuman` | Fully finished Arctic character rig (`arctic-rig.json`) | Smooth joint caps, fur-trimmed hood/cuffs/boots, mittens, optional translucent waterproof gut parka (`clothing: "drape"`), blinking, breathing, and expressions. | Shared `rigs` registry & `assertPinnedCast`. Original CreatorFlow polygon art. `seal-gut-parkas`. |
| `arctic-seal` / `gut-tube` / `kayak-paddle` · `ArcticSealProp`, `GutTubeProp`, `KayakPaddleProp` | Stylized Arctic seal, translucent gut tube, and wooden paddle props | `position` (`Point`). Compatible with shared pickup, carry, and release interactions. | Shared `propAssets` registry. Original CreatorFlow polygon art. `seal-gut-parkas`. |
| `seal-cutaway` · `SealCutawayDiagram` | Non-graphic schematic cutaway of the fibrous membrane layer | `position`, `progress`. Smoothly reveals the membrane layer label and schematic cross-section. | Shared `diagramAssets` registry. `seal-gut-parkas` `harvest-cutaway`. |
| `membrane-wash` · `MembraneWashDiagram` | Cold-water washing, rippling, and scraping of membrane | `position`, `progress`, `frame`, `fps`. Animates water ripples, scraper motion, splashes, and color shift. | Shared `diagramAssets` registry. `seal-gut-parkas` `wash-and-scrape`. |
| `membrane-inflate` · `MembraneInflateDiagram` | Radial inflation and tying of membrane tube ends | `position`, `progress`. Smoothly expands the tube and reveals cord knots at both ends. | Shared `diagramAssets` registry. `seal-gut-parkas` `inflate-and-tie`. |
| `membrane-dry` · `MembraneDryDiagram` | Drying rack with wind-swaying inflated tubes | `position`, `progress`, `frame`, `fps`. Animates wind streaks, tube sway, and wet-to-dry appearance. | Shared `diagramAssets` registry. `seal-gut-parkas` `wind-drying`. |
| `sinew-stitch` · `SinewStitchDiagram` | Flat membrane strips stitched with sinew thread | `position`, `progress`. Separates flat strips and animates bone needle, sinew thread, and interlocking stitches. | Shared `diagramAssets` registry. `seal-gut-parkas` `split-and-stitch`. |
| `parka-fit` · `ParkaFitDiagram` | Translucent gut parka silhouette and drawstring cinch | `position`, `progress`. Reveals horizontal stitched bands, waterproof sheen, and waist drawstring. | Shared `diagramAssets` registry. `seal-gut-parkas` `parka-reveal`. |
| `kayak-paddle` · `KayakPaddleDiagram` | Traditional skin-on-frame kayak, paddling, and wave deflection | `position`, `progress`, `frame`, `fps`. Animates hull bob, paddle stroke, rolling waves, and water-repellent droplets. | Shared `diagramAssets` registry. `seal-gut-parkas` `kayak-seal`. |
