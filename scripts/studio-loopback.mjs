// The pinned Remotion Studio has no host flag. Set its port resolver in the Studio subprocess.
import { createRequire } from "node:module";
const loadRemotion = createRequire(import.meta.url);
const { RenderInternals } = loadRemotion("@remotion/renderer");
if (typeof RenderInternals.getPortConfig !== "function")
  throw new Error("Verify Studio loopback binding before upgrading Remotion");
RenderInternals.getPortConfig = () => ({
  host: "127.0.0.1",
  hostsToTry: ["127.0.0.1"],
});
