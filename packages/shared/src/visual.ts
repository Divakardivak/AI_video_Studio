import { z } from "zod";

export const visualNames = [
  "SolidBackground",
  "GradientBackground",
  "ImageBackground",
  "VideoBackground",
  "TextureBackground",
  "CinematicImage",
  "AIVideoClip",
  "ProductShowcase",
  "ImageSlideshow",
  "SplitScreen",
  "BeforeAfter",
  "AnimatedMap",
  "Arrow",
  "Spotlight",
  "Highlight",
  "FactCallout",
  "LocationMarker",
  "FeaturePointer",
  "Vignette",
  "ColorOverlay",
  "LightLeak",
  "FilmGrain",
  "Particles",
  "Fog",
  "HookText",
  "CinematicTitle",
  "KineticText",
  "FactReveal",
  "NumberCounter",
  "PriceReveal",
  "FeatureList",
  "CallToAction",
  "WordByWordCaption",
  "HighlightedCaption",
  "BilingualCaption",
  "KaraokeCaption",
  "BrandLogo",
  "Watermark",
  "SocialHandle",
  "AffiliateDisclosure",
  "AIContentDisclosure",
  "Fade",
  "CrossDissolve",
  "ZoomTransition",
  "SlideTransition",
] as const;
export type VisualName = (typeof visualNames)[number];
export const transitionSchema = z.enum([
  "Fade",
  "CrossDissolve",
  "ZoomTransition",
  "SlideTransition",
]);
export type TransitionName = z.infer<typeof transitionSchema>;

export const layers: Record<VisualName, number> = Object.fromEntries(
  [
    [1, 0, 5],
    [2, 5, 12],
    [3, 12, 18],
    [4, 18, 24],
    [5, 24, 32],
    [6, 32, 36],
    [7, 36, 41],
    [8, 41, 45],
  ].flatMap(([layer, start, end]) =>
    visualNames.slice(start, end).map((name) => [name, layer]),
  ),
) as Record<VisualName, number>;

const safeBox = z
  .strictObject({
    x: z.number().min(6).max(90),
    y: z.number().min(6).max(90),
    w: z.number().min(4).max(88),
    h: z.number().min(4).max(88),
  })
  .refine(({ x, y, w, h }) => x + w <= 94 && y + h <= 94, {
    message: "Component exceeds the 6% safe area",
  });
const text = z.string().trim().min(1).max(115);
const image = z.enum(["clay-card", "blue-card"]);
const media = z.enum(["clay-card", "blue-card", "motion"]);
const frame = z.number().int().min(0).max(10800);
const captionWord = z.strictObject({
  text: z.string().trim().min(1).max(60),
  from: frame,
  to: frame,
});

export const visualSchema = z
  .strictObject({
    kind: z.enum(visualNames),
    start: frame,
    end: frame,
    box: safeBox.optional(),
    text: text.optional(),
    secondary: text.optional(),
    items: z.array(text).min(1).max(5).optional(),
    media: z.array(media).min(1).max(6).optional(),
    amount: z.number().min(0).max(1).optional(),
    value: z.number().min(-100000).max(100000).optional(),
    accent: z
      .string()
      .regex(/^#[a-fA-F0-9]{6}$/)
      .optional(),
    words: z.array(captionWord).min(1).max(12).optional(),
  })
  .superRefine((p, ctx) => {
    const issue = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    if (p.start >= p.end) issue("Component end must follow start");
    const layer = layers[p.kind];
    if (layer !== 1 && layer !== 4 && !p.box)
      issue("Screen component requires a safe box");
    if (
      [
        "ImageBackground",
        "CinematicImage",
        "ProductShowcase",
        "ImageSlideshow",
        "SplitScreen",
        "BeforeAfter",
      ].includes(p.kind)
    ) {
      const needed = ["ImageSlideshow", "SplitScreen", "BeforeAfter"].includes(
        p.kind,
      )
        ? 2
        : 1;
      if (
        !p.media ||
        p.media.length < needed ||
        p.media.some((item) => !image.safeParse(item).success)
      )
        issue("Use the registered artwork assets for this component");
    }
    if (
      ["VideoBackground", "AIVideoClip"].includes(p.kind) &&
      p.media?.[0] !== "motion"
    )
      issue("Use the registered motion asset");
    if (
      layer === 5 &&
      p.kind !== "NumberCounter" &&
      p.kind !== "FeatureList" &&
      !p.text
    )
      issue("Typography requires text");
    if (p.kind === "FeatureList" && !p.items?.length)
      issue("A feature list requires items");
    if (p.kind === "NumberCounter" && p.value === undefined)
      issue("Counter requires a value");
    if (layer === 6) {
      if (
        !p.words ||
        p.words.some(
          (word, i, list) =>
            word.to <= word.from ||
            word.from < p.start ||
            word.to > p.end ||
            (i > 0 && word.from < list[i - 1]!.to),
        )
      )
        issue("Caption words must use ordered, bounded frame ranges");
      if (p.kind === "BilingualCaption" && !p.secondary)
        issue("Bilingual captions require a translation");
    }
  });
export type Visual = z.infer<typeof visualSchema>;
export type VisualBox = NonNullable<Visual["box"]>;
