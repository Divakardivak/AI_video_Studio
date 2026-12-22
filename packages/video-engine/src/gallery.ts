import gallery from "../../../episodes/phase-3/visual-gallery/scene-plan.json";
import galleryCast from "../../../episodes/phase-3/visual-gallery/cast.json";
import motion from "../../../episodes/phase-3/character-motion/scene-plan.json";
import motionCast from "../../../episodes/phase-3/character-motion/cast.json";
import type { RenderInput } from "./render-input";

const typography = { opening: "", closing: "" };
export const studioGallery = [
  {
    id: "VisualLibraryMarma360",
    input: { plan: gallery, cast: galleryCast, typography },
  },
  {
    id: "VisualLibraryPickPannu",
    input: {
      plan: { ...gallery, id: "visual-gallery-pickpannu", brand: "pickpannu" },
      cast: galleryCast,
      typography,
    },
  },
  {
    id: "CharacterMotionAndSets",
    input: { plan: motion, cast: motionCast, typography },
  },
] satisfies { id: string; input: RenderInput }[];
