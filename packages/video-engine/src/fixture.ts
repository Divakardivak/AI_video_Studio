import plan from "../../../episodes/phase-1/lantern-relay/scene-plan.json";
import cast from "../../../episodes/phase-1/lantern-relay/cast.json";
import type { RenderInput } from "./render-input";

export const lanternRelay: RenderInput = {
  plan,
  cast,
  typography: { opening: "Lantern Relay", closing: "Signal restored" },
};
