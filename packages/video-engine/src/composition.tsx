import { useMemo, type ReactNode } from "react";
import { Audio } from "@remotion/media";
import {
  activeCaption,
  captionLines,
  layers,
  type TransitionName,
} from "@creatorflow/shared";
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {
  prepareProduction,
  type ProductionData,
  type RenderInput,
} from "./render-input";
import { VisualElement, transitionStyle } from "./visual-components";

function Background({
  variant,
  color,
}: {
  variant: "solid" | "gradient";
  color: string;
}) {
  return (
    <AbsoluteFill
      style={{
        background:
          variant === "gradient"
            ? `linear-gradient(180deg,${color} 4%,#294c61 26%,#738c84 44%,#253c4b 76%)`
            : color,
      }}
    />
  );
}

function MainVisual({ children }: { children: ReactNode }) {
  return <AbsoluteFill>{children}</AbsoluteFill>;
}

function Title({
  text,
  brand,
  opening,
  frame,
}: {
  text: string;
  brand: ProductionData["brand"];
  opening: boolean;
  frame: number;
}) {
  const isTamil = /[\u0b80-\u0bff]/.test(text);
  const opacity = opening
    ? interpolate(frame, [0, 10, 47, 70], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : interpolate(frame, [15, 29], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
  return (
    <div
      style={{
        position: "absolute",
        top: opening ? "13%" : "14%",
        left: "9%",
        right: "9%",
        opacity,
        color: "#ffebcb",
        fontFamily: isTamil
          ? `${brand.fonts.tamil}, sans-serif`
          : `${brand.fonts.title}, serif`,
        fontSize: isTamil ? (opening ? 81 : 62) : opening ? 105 : 79,
        lineHeight: 1.07,
        letterSpacing: isTamil ? 0 : opening ? -4 : -2,
        textShadow: "0 3px 24px #172538",
      }}
    >
      <div
        style={{
          width: opening ? 64 : 44,
          height: 4,
          background: brand.colors.primary,
          marginBottom: 22,
        }}
      />
      {text}
    </div>
  );
}

function Watermark({ brand }: { brand: ProductionData["brand"] }) {
  return (
    <div
      style={{
        position: "absolute",
        bottom: "7%",
        right: "9%",
        color: brand.colors.primary,
        fontFamily: `${brand.fonts.sans}, sans-serif`,
        fontWeight: 700,
        fontSize: 21,
        letterSpacing: 4,
        textTransform: "uppercase",
        textShadow: "0 2px 7px #172538",
      }}
    >
      {brand.name}
    </div>
  );
}

function Transition({
  children,
  local,
  overlapIn,
  transition,
  background,
}: {
  children: ReactNode;
  local: number;
  overlapIn: number;
  transition?: TransitionName;
  background?: string;
}) {
  const opacity = overlapIn ? Math.min(1, (local + 1) / overlapIn) : 1;
  if (!transition)
    return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
  if (transition === "Fade")
    return (
      <AbsoluteFill style={{ background, opacity: Math.min(1, opacity * 2) }}>
        <AbsoluteFill style={transitionStyle(transition, opacity)}>
          {children}
        </AbsoluteFill>
      </AbsoluteFill>
    );
  return (
    <AbsoluteFill style={transitionStyle(transition, opacity)}>
      {children}
    </AbsoluteFill>
  );
}

function Captions({
  media,
  milliseconds,
}: {
  media: NonNullable<ProductionData["media"]>;
  milliseconds: number;
}) {
  const cue = activeCaption(media.captions, milliseconds);
  if (!cue || media.captionMode === "off") return null;
  const lines = captionLines(cue, media.captionMode, media.language);
  const cinematic =
    media.captionProfile === "cinematic" || media.captionProfile === "large";
  const textScale = media.captionProfile === "large" ? 1.12 : 1;
  const highlight = media.captionProfile !== "plain";
  const cueLength = lines[0]?.normalize("NFC").length ?? 0;
  return (
    <div
      style={{
        position: "absolute",
        left: "9%",
        right: "9%",
        bottom: cinematic ? "11.5%" : "12.8%",
        textAlign: "center",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          background: "#10151eea",
          border: "1px solid #bdc3ac36",
          borderRadius: 18,
          padding: "16px 28px",
          color: "#f8f4e9",
          textWrap: "balance",
        }}
      >
        {lines.map((line, index) => {
          const tamil =
            media.captionMode === "ta" ||
            (media.captionMode === "bilingual" && index === 0);
          const spoken =
            (tamil && media.language === "ta") ||
            (!tamil && media.language === "en");
          return (
            <div
              key={index}
              style={{
                fontFamily: tamil
                  ? "Noto Sans Tamil, sans-serif"
                  : "Arial, sans-serif",
                fontWeight: tamil ? 600 : 500,
                fontSize:
                  textScale *
                  (cinematic
                    ? tamil
                      ? cueLength > 73
                        ? 43
                        : 49
                      : 40
                    : tamil
                      ? 49
                      : 43),
                lineHeight: tamil ? 1.38 : 1.18,
                opacity: index === 0 ? 1 : 0.84,
                marginTop: index === 1 ? 8 : 0,
              }}
            >
              {spoken
                ? cue.words.map(({ text, startMs, endMs }, i) => (
                    <span
                      key={i}
                      style={{
                        color:
                          highlight &&
                          milliseconds >= startMs &&
                          milliseconds < endMs
                            ? "#ffd68d"
                            : undefined,
                      }}
                    >
                      {text}
                      {i === cue.words.length - 1 ? "" : " "}
                    </span>
                  ))
                : line}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const ComponentRegistry = {
  L1: { Background },
  L2: { MainVisual },
  L5: { Title },
  L6: { Captions },
  L7: { Watermark },
  L8: { Transition },
  VisualElement,
} as const;

type CompiledShot = ProductionData["episode"]["scenes"][number];
export const sceneName = (id: string, label?: string) =>
  label ??
  id
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

function SceneContent({
  shot,
  data,
}: {
  shot: CompiledShot;
  data: ProductionData;
}) {
  const local = useCurrentFrame();
  const { episode, brand, typography } = data;
  const { L1, L2, L5, L8 } = ComponentRegistry;
  const visualLayer = (number: number) =>
    shot.components?.map((item, index) =>
      layers[item.kind] === number ? (
        <VisualElement item={item} key={index} frame={local} brand={brand} />
      ) : null,
    );
  return (
    <L8.Transition
      local={local}
      overlapIn={shot.overlapIn}
      transition={shot.transition}
      background={brand.colors.background}
    >
      <L1.Background
        variant={shot.background}
        color={brand.colors.background}
      />
      {visualLayer(1)}
      <L2.MainVisual>
        {shot.compiled.render(local, episode.viewport)}
      </L2.MainVisual>
      {visualLayer(2)}
      {visualLayer(3)}
      {visualLayer(4)}
      {shot.overlay && (
        <L5.Title
          text={typography[shot.overlay]}
          opening={shot.overlay === "opening"}
          brand={brand}
          frame={local}
        />
      )}
      {visualLayer(5)}
      {visualLayer(6)}
      {visualLayer(7)}
      {visualLayer(8)}
    </L8.Transition>
  );
}

export function EpisodeComposition({ data }: { data: ProductionData }) {
  const frame = useCurrentFrame();
  const { episode, brand, media } = data;
  return (
    <AbsoluteFill style={{ background: brand.colors.background }}>
      {episode.scenes.map((shot) => (
        <Sequence
          key={shot.id}
          from={shot.start}
          durationInFrames={shot.duration}
          layout="none"
          name={sceneName(shot.id, shot.label)}
        >
          <SceneContent shot={shot} data={data} />
        </Sequence>
      ))}
      {media && (
        <>
          <Audio
            name="Episode narration and mix"
            src={staticFile(media.audio)}
            volume={media.monitoringVolume ?? 1}
            muted={media.monitoringMuted ?? false}
          />
          <Captions
            media={media}
            milliseconds={(frame / episode.viewport.fps) * 1000}
          />
        </>
      )}
      <Watermark brand={brand} />
    </AbsoluteFill>
  );
}

export function UniversalVideoComposition(props: RenderInput) {
  const data = useMemo(() => prepareProduction(props), [props]);
  return <EpisodeComposition data={data} />;
}
