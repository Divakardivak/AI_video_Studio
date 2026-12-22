# CreatorFlow AI

A local 2D polygon storytelling studio. Use Codex to produce one owner-approved episode at a time, Remotion Studio to review it, and the CLI to export a local release. The primary machine is an Apple M4 Mac with 16 GB RAM.

## Start on the Mac

Install Node.js 22 or newer with npm. Verification used Node 24 and an installed Google Chrome. FFmpeg, FFprobe and Tamil fonts come through the locked npm dependencies. The approved episode fixtures include their own audio and alignment.

```sh
npm ci
npm run build
npm run lint
npm test
npm run studio
```

Open [CreatorFlow AI Studio](http://127.0.0.1:3100). Weblings Video Studio uses port 3000. In **Marma360**, choose `Episode-ep001`, `Episode-why-ice-floats`, or `Episode-clay-pot-cinematic`. The launcher prints the project directory and loopback URL. It prepares each episode’s local audio master and uses the generated `artifacts/studio-catalog/entry.tsx` entry point from this workspace. Windows remains a secondary compatibility target.

To use a different local port, run `npm run studio -- --port 3117` and open the printed URL. If the requested port is occupied, startup exits with an error. Use the existing CreatorFlow session if it already owns the port, or choose a free override.

After adding or editing an episode, run `npm run studio:prepare` in a second terminal and reload the browser. If the catalog or audio still looks stale, stop Studio with Ctrl-C and run `npm run studio` again. Only complete manifests named `episode.json` belong in the discoverable tree. Keep the template as `episode.draft.json` while preparing it.

If Remotion needs a browser and Chrome is already installed on the Mac, point the render command at that binary.

```sh
export CREATORFLOW_BROWSER_EXECUTABLE="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
```

## Commands for a production episode

Run from the workspace root. Replace the example slug and path with the approved episode.

```sh
EP=episodes/production/episode-slug

npm run studio                                    # Open the loopback URL shown above
npm run studio:prepare                            # Refresh discovery and staged media
npm run episode:locate -- episode-slug --at 5     # Or use --scene <scene-id>
npm run render -- preview --episode "$EP/episode.json"
npm run verify:episode -- preview --episode "$EP/episode.json"
npm run build && npm run lint && npm test

# Run after the owner's approval of the exact preview and narration.
npm run export -- --episode "$EP/episode.json" --approval "$EP/review/final-approval.json"
npm run verify:episode -- full --episode "$EP/episode.json"
```

Production outputs are under `artifacts/production/<episode-id>/`. Rendering and verification share one job lock. Run them sequentially. Review previews at 360×640 and export at 1080×1920, both at 30 FPS. Studio render jobs are drafts.

- [Episode production guide](docs/EPISODE_PRODUCTION_GUIDE.md)
- [Marma360 and PickPannu templates](templates/episodes/README.md)
- [Reusable Codex prompt](docs/NEW_EPISODE_PROMPT.md)
- [Phase 5 handover report](PHASE_5_HANDOVER_REPORT.md)
- [Verified project status](PROJECT_STATUS.md)
