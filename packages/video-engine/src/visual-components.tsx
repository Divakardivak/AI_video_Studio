import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Img,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Video } from "@remotion/media";
import { layers, type TransitionName, type Visual } from "@creatorflow/shared";
import type { ProductionData } from "./render-input";

type Brand = ProductionData["brand"];
const sources = {
  "clay-card": "phase3/clay-card.svg",
  "blue-card": "phase3/blue-card.svg",
  motion: "phase3/motion.mp4",
};
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value));
const fill = {
  position: "absolute",
  width: "100%",
  height: "100%",
  inset: 0,
} satisfies CSSProperties;
const art = { ...fill, objectFit: "cover" } satisfies CSSProperties;
const ink = "#f9eccf";

export function transitionStyle(
  name: TransitionName,
  p: number,
): CSSProperties {
  const q = smooth(p);
  switch (name) {
    case "Fade":
      return { opacity: clamp(q * 2 - 1) };
    case "CrossDissolve":
      return { opacity: q };
    case "ZoomTransition":
      return { opacity: q, transform: `scale(${1.12 - 0.12 * q})` };
    case "SlideTransition":
      return { transform: `translateX(${(1 - q) * 100}%)` };
  }
}

function Artwork({
  asset,
  style,
}: {
  asset: keyof typeof sources;
  style?: CSSProperties;
}) {
  return <Img src={staticFile(sources[asset])} style={{ ...art, ...style }} />;
}

function Clip({
  start,
  global,
  local,
}: {
  start: number;
  global: number;
  local: number;
}) {
  return (
    <Sequence from={global - local + start} layout="none">
      <Video src={staticFile(sources.motion)} loop muted style={art} />
    </Sequence>
  );
}

function mapFigure(p: number, accent: string) {
  return (
    <svg
      viewBox="0 0 320 180"
      width="100%"
      height="100%"
      aria-label="Illustrative route map"
    >
      <path
        d="M5 21 65 5l86 16 35-8 100 18 31 46-44 32-27 52-119 13-29-29-70-6z"
        fill="#416468"
        stroke="#79948c"
        strokeWidth="2"
      />
      <path
        d="M34 10q36 100 124 71t157 41"
        stroke="#87b9bc"
        strokeWidth="9"
        fill="none"
      />
      <path
        d="M42 112l50-39 53 16 45-45 77 40"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - p}
        stroke={accent}
        strokeWidth="4"
        fill="none"
      />
      {[
        { x: 42, y: 112, t: 0.08 },
        { x: 145, y: 89, t: 0.5 },
        { x: 267, y: 84, t: 0.89 },
      ].map(({ x, y, t }) => (
        <g key={x} opacity={smooth((p - t) * 12)}>
          <circle
            cx={x}
            cy={y}
            r="10"
            fill="#273743"
            stroke={accent}
            strokeWidth="3"
          />
          <circle cx={x} cy={y} r="4" fill={accent} />
        </g>
      ))}
    </svg>
  );
}

function mediaVisual(
  v: Visual,
  p: number,
  global: number,
  local: number,
  accent: string,
): ReactNode {
  const first = v.media?.[0] ?? "clay-card";
  const second = v.media?.[1] ?? "blue-card";
  switch (v.kind) {
    case "VideoBackground":
    case "AIVideoClip":
      return <Clip start={v.start} global={global} local={local} />;
    case "ImageSlideshow": {
      const assets = v.media!;
      const progress = p * (assets.length - 1);
      const index = Math.min(assets.length - 1, Math.floor(progress));
      return (
        <>
          <Artwork asset={assets[index]!} />
          {index < assets.length - 1 && (
            <Artwork
              asset={assets[index + 1]!}
              style={{ opacity: smooth((progress - index - 0.65) / 0.35) }}
            />
          )}
        </>
      );
    }
    case "SplitScreen":
    case "BeforeAfter": {
      const edge = v.kind === "SplitScreen" ? 50 : 12 + 76 * p;
      return (
        <>
          <Artwork asset={first} />
          <Artwork
            asset={second}
            style={{ clipPath: `inset(0 0 0 ${edge}%)` }}
          />
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: `${edge}%`,
              width: 3,
              background: accent,
            }}
          />
          {v.text && (
            <div
              style={{
                position: "absolute",
                left: "4%",
                bottom: "5%",
                background: "#182733",
                padding: "1% 3%",
              }}
            >
              {v.text}
            </div>
          )}
        </>
      );
    }
    case "AnimatedMap":
      return mapFigure(p, accent);
    case "ProductShowcase":
      return (
        <>
          <Artwork
            asset={first}
            style={{ transform: `scale(${1.02 + 0.1 * p})` }}
          />
          <div
            style={{
              ...fill,
              background: `linear-gradient(${25 + 20 * p}deg,transparent 34%,#fff4 49%,transparent 60%)`,
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: "6%",
              left: "7%",
              color: ink,
              textShadow: "0 2px 7px #111",
            }}
          >
            {v.text}
          </div>
        </>
      );
    case "CinematicImage":
      return (
        <Artwork
          asset={first}
          style={{
            transform: `translateX(${5 - 10 * p}%) scale(${1.13 + 0.12 * p})`,
          }}
        />
      );
    default:
      return <Artwork asset={first} />;
  }
}

function graphic(v: Visual, p: number, accent: string): ReactNode {
  if (v.kind === "Spotlight")
    return (
      <div
        style={{
          ...fill,
          background: `radial-gradient(ellipse at ${30 + p * 38}% 48%, transparent 18%,#08121acc 60%)`,
          opacity: 0.8,
        }}
      />
    );
  if (v.kind === "FactCallout" || v.kind === "FeaturePointer")
    return (
      <div
        style={{
          ...fill,
          display: "grid",
          placeItems: "center",
          textAlign: "center",
          padding: "4%",
          background: "#182b36ec",
          border: `2px solid ${accent}`,
          borderRadius: 14,
          clipPath: `inset(0 ${100 * (1 - p)}% 0 0)`,
        }}
      >
        {v.text ?? "•"}
      </div>
    );
  if (v.kind === "Highlight")
    return (
      <div
        style={{
          ...fill,
          border: `4px solid ${accent}`,
          opacity: 0.65 + 0.3 * Math.sin(p * Math.PI),
          borderRadius: 18,
          transform: `scale(${0.88 + 0.12 * p})`,
        }}
      />
    );
  return (
    <svg viewBox="0 0 100 50" width="100%" height="100%" aria-label={v.kind}>
      {v.kind === "LocationMarker" ? (
        <g transform={`translate(0 ${8 * (1 - p)})`}>
          <path
            d="M50 43S32 25 32 19a18 18 0 1 1 36 0c0 6-18 24-18 24z"
            fill={accent}
          />
          <circle cx="50" cy="18" r="7" fill="#22323d" />
        </g>
      ) : (
        <path
          d="M10 36q24-4 68-16m-11-8 13 8-10 10"
          pathLength="1"
          fill="none"
          stroke={accent}
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeDasharray="1"
          strokeDashoffset={1 - p}
        />
      )}
    </svg>
  );
}

function atmosphere(v: Visual, p: number, accent: string): ReactNode {
  const amount = v.amount ?? 0.34;
  switch (v.kind) {
    case "Vignette":
      return (
        <div
          style={{
            ...fill,
            background:
              "radial-gradient(ellipse at center,transparent 32%,#101320 100%)",
            opacity: amount,
          }}
        />
      );
    case "ColorOverlay":
      return (
        <div style={{ ...fill, background: accent, opacity: amount * 0.45 }} />
      );
    case "LightLeak":
      return (
        <div
          style={{
            ...fill,
            background: `radial-gradient(ellipse at ${p * 85}% 12%,${accent},transparent 56%)`,
            opacity: amount * 0.58,
          }}
        />
      );
    case "FilmGrain":
      return (
        <div
          style={{
            ...fill,
            backgroundImage:
              "radial-gradient(#fdf4d5 0.55px, transparent .9px),radial-gradient(#192231 0.7px, transparent 1px)",
            backgroundSize: "6px 7px, 9px 5px",
            backgroundPosition: `${Math.floor(p * 8) % 4}px 0, 0 ${Math.floor(p * 11) % 4}px`,
            opacity: amount * 0.34,
          }}
        />
      );
    case "Fog":
      return (
        <div
          style={{
            ...fill,
            background: `radial-gradient(ellipse at ${10 + 70 * p}% 78%,#d2ddc2 1%,transparent 67%)`,
            opacity: amount * 0.3,
          }}
        />
      );
    default:
      return (
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 540 960"
          preserveAspectRatio="none"
          style={fill}
        >
          {Array.from({ length: 16 }, (_, i) => (
            <circle
              key={i}
              cx={(47 + i * 83 + p * (16 + (i % 4))) % 540}
              cy={(104 + i * 173 - p * (30 + (i % 5))) % 960}
              r={1 + (i % 3)}
              fill={accent}
              opacity={amount * (0.25 + (i % 5) * 0.13)}
            />
          ))}
        </svg>
      );
  }
}

function writing(v: Visual, p: number, accent: string): ReactNode {
  if (v.kind === "NumberCounter")
    return (
      <>
        <b style={{ color: accent, fontSize: "1.8em" }}>
          {Math.round(v.value! * p).toLocaleString("en-US")}
        </b>
        {v.text && <span>{v.text}</span>}
      </>
    );
  if (v.kind === "FeatureList")
    return (
      <ul style={{ margin: "0", padding: "0 0 0 1em" }}>
        {v.items!.map((item, i) => (
          <li key={i} style={{ opacity: smooth((p - i * 0.18) * 6) }}>
            {item}
          </li>
        ))}
      </ul>
    );
  if (v.kind === "KineticText")
    return (
      <span>
        {v.text!.split(" ").map((word, i) => (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: smooth((p - i * 0.075) * 6),
              transform: `translateY(${(1 - smooth((p - i * 0.075) * 6)) * 16}px)`,
            }}
          >
            {word}{" "}
          </span>
        ))}
      </span>
    );
  if (v.kind === "PriceReveal")
    return (
      <span
        style={{
          background: accent,
          color: "#14272c",
          padding: ".16em .55em",
          borderRadius: 6,
          clipPath: `inset(0 ${100 * (1 - p)}% 0 0)`,
        }}
      >
        {v.text}
      </span>
    );
  if (v.kind === "CallToAction")
    return (
      <span
        style={{
          border: `2px solid ${accent}`,
          padding: ".19em .5em",
          borderRadius: 6,
          transform: `scale(${0.92 + 0.08 * p})`,
        }}
      >
        {v.text}
      </span>
    );
  return (
    <span
      style={{
        color: v.kind === "FactReveal" ? accent : ink,
        fontFamily:
          v.kind === "CinematicTitle"
            ? "Noto Sans Tamil, Georgia, serif"
            : undefined,
        clipPath:
          v.kind === "FactReveal"
            ? `inset(0 ${100 * (1 - p)}% 0 0)`
            : undefined,
      }}
    >
      {v.text}
    </span>
  );
}

function timedText(v: Visual, frame: number, accent: string) {
  const words = v.words!;
  return (
    <div style={{ textAlign: "center", lineHeight: 1.35, width: "100%" }}>
      {words.map(({ text, from, to }, i) => {
        const active = frame >= from && frame < to;
        const sung = clamp((frame - from) / (to - from));
        return (
          <span
            key={i}
            style={{
              opacity: v.kind === "WordByWordCaption" && !active ? 0.26 : 1,
              color:
                v.kind === "KaraokeCaption"
                  ? "transparent"
                  : active
                    ? accent
                    : ink,
              ...(v.kind === "KaraokeCaption"
                ? {
                    backgroundImage: `linear-gradient(90deg,${accent} ${100 * sung}%,${ink} 0)`,
                    backgroundClip: "text",
                  }
                : {}),
            }}
          >
            {text}{" "}
          </span>
        );
      })}
      {v.kind === "BilingualCaption" && (
        <div style={{ fontSize: ".78em", opacity: 0.88 }}>{v.secondary}</div>
      )}
    </div>
  );
}

function brandVisual(v: Visual, brand: Brand, accent: string) {
  const { name, tagline } = brand;
  switch (v.kind) {
    case "BrandLogo":
      return (
        <>
          <span
            style={{
              display: "inline-grid",
              placeItems: "center",
              width: "1.4em",
              height: "1.4em",
              border: `2px solid ${accent}`,
              transform: "rotate(-8deg)",
            }}
          >
            {name[0]}
          </span>
          <b>{name}</b>
        </>
      );
    case "Watermark":
      return (
        <span style={{ opacity: 0.75, letterSpacing: 3, fontWeight: 700 }}>
          {name.toUpperCase()}
        </span>
      );
    case "SocialHandle":
      return <b>{v.text ?? `@${name.toLowerCase()}`}</b>;
    case "AffiliateDisclosure":
      return <span>{v.text ?? "Contains affiliate links"}</span>;
    case "AIContentDisclosure":
      return <span>{v.text ?? "AI-assisted narration or visuals"}</span>;
    default:
      return tagline;
  }
}

export function VisualElement({
  item: v,
  brand,
  frame,
}: {
  item: Visual;
  brand: Brand;
  frame: number;
}) {
  const global = useCurrentFrame();
  if (frame < v.start || frame > v.end) return null;
  const elapsed = clamp((frame - v.start) / (v.end - v.start));
  const p = smooth(elapsed);
  const fade = clamp((frame - v.start + 1) / 7);
  const layer = layers[v.kind];
  const accent = v.accent ?? brand.colors.primary;
  if (layer === 1 || layer === 4) {
    const children =
      layer === 4 ? (
        atmosphere(v, elapsed, accent)
      ) : v.kind === "SolidBackground" ? (
        <div style={{ ...fill, background: accent }} />
      ) : v.kind === "GradientBackground" ? (
        <div
          style={{
            ...fill,
            background: `linear-gradient(${110 + 35 * p}deg,${brand.colors.background} 17%,${accent})`,
          }}
        />
      ) : v.kind === "TextureBackground" ? (
        <div
          style={{
            ...fill,
            backgroundColor: brand.colors.background,
            backgroundImage: `repeating-linear-gradient(36deg,transparent 0 6px,${accent}26 7px 8px,transparent 9px 15px)`,
            backgroundPosition: `${p * 18}px 0`,
          }}
        />
      ) : (
        mediaVisual(v, p, global, frame, accent)
      );
    return (
      <AbsoluteFill
        style={{ opacity: fade, pointerEvents: "none" }}
        data-component={v.kind}
      >
        {children}
      </AbsoluteFill>
    );
  }
  const box = v.box!;
  let children: ReactNode;
  if (layer === 2) children = mediaVisual(v, p, global, frame, accent);
  else if (layer === 3) children = graphic(v, p, accent);
  else if (layer === 5) children = writing(v, p, accent);
  else if (layer === 6) children = timedText(v, frame, accent);
  else if (layer === 7) children = brandVisual(v, brand, accent);
  else
    children = (
      <>
        <Artwork asset="clay-card" />
        <div
          style={{
            ...fill,
            ...transitionStyle(v.kind as TransitionName, elapsed),
          }}
        >
          <Artwork asset="blue-card" />
        </div>
      </>
    );

  const textLayer =
    layer === 5 ||
    layer === 6 ||
    layer === 7 ||
    v.kind === "FactCallout" ||
    v.kind === "FeaturePointer";
  return (
    <div
      data-component={v.kind}
      style={{
        position: "absolute",
        left: `${box.x}%`,
        top: `${box.y}%`,
        width: `${box.w}%`,
        height: `${box.h}%`,
        display: textLayer ? "flex" : undefined,
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        flexWrap: "wrap",
        textAlign: "center",
        boxSizing: "border-box",
        overflow: "hidden",
        borderRadius: layer === 2 || layer >= 6 ? 12 : 0,
        opacity: fade,
        color: ink,
        fontFamily: "Noto Sans Tamil, Arial, sans-serif",
        fontWeight: 600,
        lineHeight: 1.24,
        fontSize: layer === 5 ? 48 : layer === 6 ? 36 : layer === 7 ? 31 : 33,
        overflowWrap: "anywhere",
        padding: textLayer ? "0 1.1%" : undefined,
        background: layer === 6 || layer === 7 ? "#13212aee" : undefined,
      }}
    >
      {children}
    </div>
  );
}
