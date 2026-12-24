# Story3D Studio

A local, **code-based 3D animation production engine** built with **React (JS/JSX), Three.js, React Three Fiber, Drei, Remotion, `@remotion/three`, and FFmpeg** — operates **without Blender installed**.

> Isolated inside `story3d-studio/` so the existing CreatorFlow AI 2D studio at the repository root remains untouched.

## Stack

- **React 19 (JavaScript & JSX)**
- **Three.js** (`^0.175.0`) + **React Three Fiber** (`^9.1.2`) + **Drei** (`^10.0.0`)
- **Remotion** (`4.0.550`) + **`@remotion/three`** (`4.0.550`) with deterministic `useCurrentFrame()` and `<ThreeCanvas>`
- **FFmpeg** (via system PATH or Python `imageio-ffmpeg`) with **NVIDIA NVENC (`h264_nvenc`) auto-detection & graceful `libx264` fallback**
- **Official Remotion Agent Skills** installed from `https://github.com/remotion-dev/skills` into `.agents/skills/` (14 skills including `remotion-best-practices`, `remotion-markup`, `remotion-captions`, `remotion-render`, `remotion-studio`)

## Hardware Profile (RTX 3050 4 GB VRAM)

Tuned in [src/core/config.js](src/core/config.js) and [remotion.config.js](remotion.config.js) for **Ryzen 7 + RTX 3050 4 GB VRAM + 16 GB RAM + Windows 11**:

- Resolution: **1280×720 (720p)** initial render
- Frame rate: **24 FPS**
- WebGL backend: **`angle`** (uses the RTX 3050 GPU on Windows)
- Shadow map: **`1024×1024`**
- Low-poly geometry + **`<instancedMesh>`** for trees, grass blades, and wildflowers
- Shared cached procedural **`CanvasTexture`** & **`MeshStandardMaterial`** instances
- Concurrency: **`1` (recommended)** or `2`
- Daily render budget: **180 minutes / day** tracked in `cache/usage-log.json`

## Setup (Windows 11)

```powershell
cd C:\project\AI_video_Studio\story3d-studio
npm install
# Python audio tooling (for free Tamil/English TTS + FFmpeg fallback)
python -m pip install edge-tts imageio-ffmpeg
# Optional: install full FFmpeg for hardware h264_nvenc encoding
# winget install Gyan.FFmpeg
```

Install/update the official Remotion agent skills (already installed at workspace root `.agents/skills/`):

```powershell
npx remotion skills add --yes
```

## Reusable 3D Components (`src/components/`)

| Category | Component | File | Highlights |
| --- | --- | --- | --- |
| Character | `Sheep` | `src/components/characters/Sheep.jsx` | White/black wool, optional bell collar, articulated legs/neck/head/jaw/ears/tail, blink, talk, eat, walk, run, jump, head look, GLB override |
| Character | `Elephant` | `src/components/characters/Elephant.jsx` | Segmented articulated trunk, floppy ears, tusks, blink, walk, talk, GLB override |
| Character | `Monkey` | `src/components/characters/Monkey.jsx` | Curled swaying tail, articulated arms/legs/jaw, blink, wave, jump, walk, talk, GLB override |
| Character | `Birds` | `src/components/characters/Birds.jsx` | Flocking low-poly birds with deterministic flapping wings & curved flight paths |
| Character | `Farmer` | `src/components/characters/Farmer.jsx` | Turban, mustache, shirt/dhoti, articulated arms/legs/jaw, blink, walk, wave, pet, talk, GLB override |
| Machinery | `Tractor` | `src/components/props/Tractor.jsx` | Rotating spoked wheels, exhaust smoke puffs, spinning rear tiller, vehicle motion, GLB override |
| Environment | `Trees` | `src/components/environments/Trees.jsx` | `InstancedMesh` low-poly trees with wind sway |
| Environment | `Grass` | `src/components/environments/Grass.jsx` | `InstancedMesh` animated grass blades + colorful wildflowers |
| Environment | `River` | `src/components/environments/River.jsx` | Flowing river ribbon with deterministic UV ripple scrolling & sandy banks |
| Environment | `Farmland` | `src/components/environments/Farmland.jsx` | Meadow, dirt footpath, plowed crop rows, wooden fence, rolling hills |
| Environment | `House` | `src/components/environments/House.jsx` | Village cottage with pitched tiled roof, windows, door, chimney smoke, GLB override |
| Environment | `Forest` | `src/components/environments/Forest.jsx` | Layered forest with instanced trees, grass, boulders, bushes & river |

### Blender Optional (GLB / GLTF Import) & AI Reference Images

- Drop optional `.glb`/`.gltf` files into `public/models/` and pass `modelUrl: "models/your-asset.glb"` on any character/prop/house (via [src/core/modelLoader.jsx](src/core/modelLoader.jsx)). If omitted or missing, the procedural low-poly geometry renders automatically.
- Drop supplied AI-generated reference images into `public/references/` and add `{ "type": "reference", "src": "references/bg.png" }` in a storyboard scene (via [src/core/referencePlane.jsx](src/core/referencePlane.jsx)).

## Reusable Animations (`src/core/animation.js`)

All animations are pure functions of `(frame, fps, params)` — 100% deterministic for playback and rendering:

- `getWalkCycle`, `getRunCycle`, `getJumpPose`, `getEatingPose`, `getBlinkScale`, `getTalkPose`, `getHeadLookPose`, `getInteractionPose`, `getVehicleMotion`, `getMechanicalRotation`, `getWindSway`

## Commands

```powershell
# Generate Tamil + English narration, sheep baa, meadow ambience, music & SRT
npm run audio:sheep

# Open live Remotion 3D preview (http://localhost:3130)
npm run studio

# Render 10-second 3D sheep demo (720p, 24 FPS, persistent cache + benchmark JSON)
npm run render:sheep

# Force fresh render or choose concurrency 1-2
node scripts/render.mjs --storyboard storyboards/sheep-demo-10s.json --concurrency 1 --force

# Resume after Ctrl+C pause between scenes
node scripts/render.mjs --storyboard storyboards/farm-village-full.json --resume

# Render multi-scene village showcase (all 12 components)
npm run render:showcase

# Verify output MP4 & extract decoded PNG stills
npm run verify
```

## Caching, Pause/Resume & Daily Limit

- **Per-scene cache:** Every scene is hashed (SHA-256) and stored in `cache/scenes/<id>-<scene>-<hash>.mp4`. Re-running skips unchanged scenes instantaneously.
- **Pause & resume:** Pressing `Ctrl+C` finishes the current scene, saves `cache/render-state.json`, and exits cleanly. Run again with `--resume` to continue.
- **Daily limit:** Tracks actual render time per calendar day in `cache/usage-log.json` and stops once **180 minutes** are reached.

## Actual Measured Benchmarks (`sheep-demo-10s`, 1280×720 @ 24 FPS, 240 frames)

Measured on **NVIDIA GeForce RTX 3050 Laptop GPU (4 GB VRAM, driver 591.84)**, Windows 11, ANGLE WebGL, Node `v24.18.0`:

| Run | Concurrency | Bundle | 3D Render (240 frames) | Speed | FFmpeg Stitch & `-14 LUFS` | Output Size |
| --- | :---: | ---: | ---: | ---: | ---: | ---: |
| Cold run | `1` | `29.85 s` | **`20.39 s`** | **`11.77 fps`** | `2.57 s` | `4.14 MB` |
| Warm run (polished) | `2` | `11.09 s` | `26.32 s` | `9.12 fps` | `2.57 s` | `3.21 MB` |

**Takeaway:** **`concurrency = 1`** is **29% faster** (`11.77 fps` vs `9.12 fps`) on the RTX 3050 4 GB GPU because two WebGL contexts contend for the same GPU/VRAM.

**NVENC note:** `imageio-ffmpeg` lists `h264_nvenc` in `-encoders` but returns `-40 Function not implemented` when opening it on this bundled binary, so `scripts/render.mjs` runs a real 0.2s probe and automatically falls back to `libx264`. Install a full NVENC-enabled FFmpeg build (e.g. `winget install Gyan.FFmpeg`) to switch FFmpeg muxing to hardware `h264_nvenc`.
