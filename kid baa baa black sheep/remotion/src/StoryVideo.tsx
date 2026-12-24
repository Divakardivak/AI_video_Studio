import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import "@fontsource/noto-sans-tamil/tamil-700.css";
import "@fontsource/noto-sans-tamil/tamil-600.css";

export type WordTiming = {
  text: string;
  start: number; // local seconds from start of scene voice
  end: number;
};

export type SceneData = {
  scene: number;
  videoFile: string | null; // null for Scene 14 logo
  audioFile: string;
  text: string;
  startFrame: number;
  durationInFrames: number;
  voiceDelayFrames: number;
  voiceDurationSec: number;
  playbackRate: number;
  words: WordTiming[];
  hasCountPopups?: boolean;
  countTimesSec?: { num: number; localSec: number }[];
  gentleZoom?: "in" | "out" | "pan";
  sparkleLead?: boolean;
};

export type StoryProps = {
  scenes: SceneData[];
  totalFrames: number;
  portalInStartFrame: number;
  portalInDurationFrames: number;
  portalOutStartFrame: number;
  portalOutDurationFrames: number;
  portalCenterX: number; // px on 1080x1920
  portalCenterY: number;
  logoFile: string | null;
  showCaptions?: boolean;
};

const EASE_IN_OUT = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

// Golden twinkling sparkle dots rendered via lightweight SVG
const SparkleField: React.FC<{
  frame: number;
  cx?: number;
  cy?: number;
  radius?: number;
  count?: number;
  opacity?: number;
}> = ({ frame, cx = 540, cy = 960, radius = 420, count = 20, opacity = 1 }) => {
  return (
    <svg
      width={1080}
      height={1920}
      viewBox="0 0 1080 1920"
      style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity }}
    >
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + frame * 0.018 * (i % 2 === 0 ? 1 : -0.7);
        const dist = radius * (0.42 + ((i * 37) % 100) / 140);
        const x = cx + Math.cos(angle) * dist;
        const y = cy + Math.sin(angle) * dist;
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(frame * 0.14 + i * 1.7));
        const s = (10 + (i % 4) * 7) * twinkle;
        const color = i % 3 === 0 ? "#FFF8C8" : i % 3 === 1 ? "#FFD84D" : "#FFB830";
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${twinkle})`} opacity={twinkle}>
            <path
              d={`M0 ${-s} Q${s * 0.18} ${-s * 0.18} ${s} 0 Q${s * 0.18} ${s * 0.18} 0 ${s} Q${-s * 0.18} ${s * 0.18} ${-s} 0 Q${-s * 0.18} ${-s * 0.18} 0 ${-s}Z`}
              fill={color}
            />
          </g>
        );
      })}
    </svg>
  );
};

// Glowing golden circular border + orbiting starlight dots for portal transitions
const GoldenPortalRing: React.FC<{
  radius: number;
  cx: number;
  cy: number;
  frame: number;
}> = ({ radius, cx, cy, frame }) => {
  if (radius <= 2 || radius > 1390) return null;
  const ringOpacity = interpolate(radius, [0, 30, 1200, 1390], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <svg
      width={1080}
      height={1920}
      viewBox="0 0 1080 1920"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        opacity: ringOpacity,
      }}
    >
      <defs>
        <filter id="portalGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="16" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {/* Wide warm golden outer glow */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill="none"
        stroke="#FFAA00"
        strokeWidth="36"
        opacity="0.45"
        filter="url(#portalGlow)"
      />
      {/* Bright golden main ring */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill="none"
        stroke="#FFE066"
        strokeWidth="16"
        filter="url(#portalGlow)"
      />
      {/* Crisp white-gold inner rim */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill="none"
        stroke="#FFFDF0"
        strokeWidth="5"
      />
      {/* Orbiting sparkle stars right on the golden ring */}
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2 + frame * 0.08;
        const sx = cx + Math.cos(a) * radius;
        const sy = cy + Math.sin(a) * radius;
        const pulse = 0.55 + 0.45 * Math.sin(frame * 0.35 + i * 1.1);
        const s = (14 + (i % 3) * 8) * pulse;
        return (
          <path
            key={i}
            transform={`translate(${sx} ${sy})`}
            d={`M0 ${-s} Q${s * 0.2} ${-s * 0.2} ${s} 0 Q${s * 0.2} ${s * 0.2} 0 ${s} Q${-s * 0.2} ${s * 0.2} ${-s} 0 Q${-s * 0.2} ${-s * 0.2} 0 ${-s}Z`}
            fill={i % 2 === 0 ? "#FFFBE0" : "#FFD43B"}
            opacity={pulse}
          />
        );
      })}
    </svg>
  );
};

// Scene visual layer with optional gentle camera motion
const VideoLayer: React.FC<{ scene: SceneData; localFrame: number }> = ({
  scene,
  localFrame,
}) => {
  if (!scene.videoFile) return null;
  const p = Math.max(0, Math.min(1, localFrame / Math.max(1, scene.durationInFrames)));
  let scale = 1.0;
  let tx = 0;
  if (scene.gentleZoom === "in") {
    scale = 1.0 + 0.055 * p;
  } else if (scene.gentleZoom === "out") {
    scale = 1.055 - 0.055 * p;
  } else if (scene.gentleZoom === "pan") {
    scale = 1.035;
    tx = interpolate(p, [0, 1], [-12, 12]);
  }
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#0b1a2f" }}>
      <OffthreadVideo
        src={staticFile(scene.videoFile)}
        muted
        playbackRate={scene.playbackRate}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${scale}) translateX(${tx}px)`,
        }}
      />
    </AbsoluteFill>
  );
};

// Bouncy golden number pop-ups (1, 2, 3) for Scene 06
const CountingPopups: React.FC<{ scene: SceneData; localFrame: number; fps: number }> = ({
  scene,
  localFrame,
  fps,
}) => {
  if (!scene.hasCountPopups || !scene.countTimesSec) return null;
  const localSec = localFrame / fps;
  const positions = [
    { x: 240, y: 270, color: "#FF6B6B" },
    { x: 540, y: 215, color: "#4ECDC4" },
    { x: 840, y: 270, color: "#FFA94D" },
  ];
  return (
    <>
      {scene.countTimesSec.map(({ num, localSec: trigSec }, idx) => {
        const triggerFrame = Math.round(scene.voiceDelayFrames + trigSec * fps);
        const age = localFrame - triggerFrame;
        if (age < 0) return null;
        const pop = spring({
          frame: age,
          fps,
          config: { damping: 11, stiffness: 190, mass: 0.7 },
        });
        const pos = positions[idx]!;
        const floatY = Math.sin((localSec - trigSec) * 4 + idx) * 6;
        return (
          <div
            key={num}
            style={{
              position: "absolute",
              left: pos.x - 82,
              top: pos.y - 82 + floatY,
              width: 164,
              height: 164,
              borderRadius: "50%",
              background: `radial-gradient(circle at 32% 28%, #FFFDF0 0%, ${pos.color} 78%)`,
              border: "9px solid #FFE066",
              boxShadow:
                "0 0 36px rgba(255, 224, 102, 0.9), 0 12px 24px rgba(11, 36, 71, 0.55)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `scale(${pop})`,
              fontFamily: "'Noto Sans Tamil', sans-serif",
              fontWeight: 700,
              fontSize: 94,
              color: "#FFFFFF",
              WebkitTextStroke: "6px #0B2447",
              paintOrder: "stroke fill",
            }}
          >
            {num}
          </div>
        );
      })}
    </>
  );
};

// Chunk words cleanly (max 5 words per visual caption page) for mobile readability
function chunkWords(words: WordTiming[], maxWords = 5): WordTiming[][] {
  if (!words.length) return [];
  const chunks: WordTiming[][] = [];
  for (let i = 0; i < words.length; i += maxWords) {
    chunks.push(words.slice(i, i + maxWords));
  }
  return chunks;
}

const CaptionBar: React.FC<{ scene: SceneData; localFrame: number; fps: number }> = ({
  scene,
  localFrame,
  fps,
}) => {
  if (scene.scene === 14) return null; // Logo already displays "Story Wonder World" cleanly
  const voiceSec = (localFrame - scene.voiceDelayFrames) / fps;
  if (voiceSec < -0.05 || voiceSec > scene.voiceDurationSec + 0.35) return null;
  const words = scene.words;
  if (!words.length) return null;

  const chunks = chunkWords(words, scene.scene === 14 ? 4 : 5);
  let activeChunk = chunks[0]!;
  for (const ch of chunks) {
    const start = ch[0]!.start;
    const end = ch[ch.length - 1]!.end;
    if (voiceSec >= start - 0.12 && voiceSec <= end + 0.32) {
      activeChunk = ch;
      break;
    }
    if (voiceSec > end) {
      activeChunk = ch;
    }
  }

  return (
    <div
      style={{
        position: "absolute",
        left: 72,
        right: 72,
        bottom: scene.scene === 14 ? 220 : 285, // safe area for Shorts/Reels UI
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          columnGap: 24,
          rowGap: 12,
          textAlign: "center",
          maxWidth: 940,
        }}
      >
        {activeChunk.map((w, i) => {
          const isActive = voiceSec >= w.start - 0.04 && voiceSec <= w.end + 0.08;
          return (
            <span
              key={`${w.text}-${i}`}
              style={{
                fontFamily: "'Noto Sans Tamil', sans-serif",
                fontWeight: 700,
                fontSize: scene.scene === 14 ? 62 : 52,
                lineHeight: 1.32,
                color: isActive ? "#FFE44D" : "#FFFFFF",
                WebkitTextStroke: "10px #0B2447",
                paintOrder: "stroke fill",
                textShadow: isActive
                  ? "0 0 24px rgba(255,228,77,0.65), 0 6px 14px rgba(7,22,46,0.85)"
                  : "0 5px 14px rgba(7,22,46,0.85)",
                transform: isActive ? "scale(1.07)" : "scale(1)",
                display: "inline-block",
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// Scene 14: Story Wonder World Logo Reveal (3s)
const LogoOutro: React.FC<{ logoFile: string | null; localFrame: number; fps: number }> = ({
  logoFile,
  localFrame,
  fps,
}) => {
  const enter = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 120, mass: 0.9 },
  });
  const fade = interpolate(localFrame, [0, 12, 76, 90], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 50% 48%, #0E6278 0%, #073142 54%, #031722 100%)",
        alignItems: "center",
        justifyContent: "center",
        opacity: fade,
      }}
    >
      {/* Subtle soft-feathered golden sunbeam aura behind logo */}
      <div
        style={{
          position: "absolute",
          width: 1080,
          height: 1080,
          borderRadius: "50%",
          background:
            "conic-gradient(from 0deg, rgba(255,216,77,0.0), rgba(255,216,77,0.34), rgba(255,216,77,0.0), rgba(255,216,77,0.28), rgba(255,216,77,0.0))",
          maskImage: "radial-gradient(circle, rgba(0,0,0,1) 24%, rgba(0,0,0,0) 70%)",
          WebkitMaskImage:
            "radial-gradient(circle, rgba(0,0,0,1) 24%, rgba(0,0,0,0) 70%)",
          transform: `rotate(${localFrame * 1.6}deg) scale(${0.86 + 0.14 * enter})`,
        }}
      />
      <SparkleField frame={localFrame} cx={540} cy={960} radius={460} count={26} opacity={0.95} />
      {logoFile ? (
        <div
          style={{
            width: 780,
            height: 780,
            borderRadius: "50%",
            overflow: "hidden",
            border: "14px solid #FFE066",
            boxShadow:
              "0 0 70px rgba(255, 224, 102, 0.72), 0 0 130px rgba(0, 210, 255, 0.35), 0 18px 40px rgba(3, 18, 28, 0.65)",
            transform: `scale(${0.76 + 0.24 * enter + Math.sin(localFrame * 0.08) * 0.012})`,
            background: "#02D8F6",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Img
            src={staticFile(logoFile)}
            style={{
              width: "104%",
              height: "104%",
              objectFit: "cover",
            }}
          />
        </div>
      ) : (
        <div
          style={{
            padding: "56px 64px",
            borderRadius: 48,
            border: "6px solid #FFE066",
            background: "rgba(11, 36, 71, 0.85)",
            boxShadow: "0 0 54px rgba(255,220,90,0.45)",
            textAlign: "center",
            transform: `scale(${0.82 + 0.18 * enter})`,
          }}
        >
          <div
            style={{
              fontFamily: "'Noto Sans Tamil', sans-serif",
              fontWeight: 700,
              fontSize: 64,
              color: "#FFE44D",
              WebkitTextStroke: "8px #0B2447",
              paintOrder: "stroke fill",
              marginBottom: 14,
            }}
          >
            Story Wonder World
          </div>
          <div
            style={{
              fontFamily: "sans-serif",
              fontSize: 30,
              color: "#D8E7FF",
              opacity: 0.9,
            }}
          >
            [Logo Slot — waiting for supplied logo file]
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const StoryWonderWorld: React.FC<StoryProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const {
    scenes,
    totalFrames,
    portalInStartFrame,
    portalInDurationFrames,
    portalOutStartFrame,
    portalOutDurationFrames,
    portalCenterX,
    portalCenterY,
    logoFile,
  } = props;

  // Background music gently ducked whenever any narration line is active
  const musicVolume = (f: number) => {
    const inFade = Math.min(1, f / (fps * 1.0));
    const outFade = Math.min(1, Math.max(0, (totalFrames - f) / (fps * 1.8)));
    let speaking = false;
    for (const s of scenes) {
      const vStart = s.startFrame + s.voiceDelayFrames - 6;
      const vEnd = s.startFrame + s.voiceDelayFrames + Math.ceil(s.voiceDurationSec * fps) + 10;
      if (f >= vStart && f <= vEnd) {
        speaking = true;
        break;
      }
    }
    const base = speaking ? 0.085 : 0.19;
    return base * inFade * outFade;
  };

  // Compute portal radii
  const maxR = 1420;
  const inP = EASE_IN_OUT((frame - portalInStartFrame) / Math.max(1, portalInDurationFrames));
  const portalInActive =
    frame >= portalInStartFrame && frame < portalInStartFrame + portalInDurationFrames;
  const portalInRadius = inP * maxR;

  const outP = EASE_IN_OUT((frame - portalOutStartFrame) / Math.max(1, portalOutDurationFrames));
  const portalOutActive =
    frame >= portalOutStartFrame && frame < portalOutStartFrame + portalOutDurationFrames;
  const portalOutRadius = (1 - outP) * maxR;

  // Active scene lookup for captions & overlays (non-overlapping logical order)
  const sceneMap = new Map(scenes.map((s) => [s.scene, s]));
  const s2 = sceneMap.get(2)!;
  const s3 = sceneMap.get(3)!;
  const s11 = sceneMap.get(11)!;
  const s12 = sceneMap.get(12)!;
  const s6 = sceneMap.get(6)!;
  const s14 = sceneMap.get(14)!;

  return (
    <AbsoluteFill style={{ background: "#071327" }}>
      {/* Continuous gentle background music bed */}
      <Audio src={staticFile("sfx/story_music.wav")} volume={musicVolume} />

      {/* Render standard scenes (1..14) */}
      {scenes.map((s) => {
        if (s.scene === 14) {
          return (
            <Sequence
              key={s.scene}
              from={s.startFrame}
              durationInFrames={s.durationInFrames}
              name={`Scene ${String(s.scene).padStart(2, "0")}`}
            >
              <LogoOutro logoFile={logoFile} localFrame={frame - s.startFrame} fps={fps} />
              <Audio src={staticFile("sfx/logo_chime.wav")} volume={0.48} />
            </Sequence>
          );
        }

        // Special portal handling for Scene 03 (expands in over Scene 02)
        // and Scene 11 (shrinks back out over Scene 12)
        const isScene03Portal = s.scene === 3;
        const isScene11Portal = s.scene === 11;

        return (
          <Sequence
            key={s.scene}
            from={s.startFrame}
            durationInFrames={s.durationInFrames}
            name={`Scene ${String(s.scene).padStart(2, "0")}`}
          >
            {isScene03Portal && portalInActive ? (
              <AbsoluteFill
                style={{
                  clipPath: `circle(${portalInRadius}px at ${portalCenterX}px ${portalCenterY}px)`,
                }}
              >
                <VideoLayer scene={s} localFrame={frame - s.startFrame} />
              </AbsoluteFill>
            ) : isScene11Portal && portalOutActive ? (
              <AbsoluteFill
                style={{
                  clipPath: `circle(${portalOutRadius}px at ${portalCenterX}px ${portalCenterY}px)`,
                }}
              >
                <VideoLayer scene={s} localFrame={frame - s.startFrame} />
              </AbsoluteFill>
            ) : (
              <VideoLayer scene={s} localFrame={frame - s.startFrame} />
            )}

            {/* Golden sparkle buildup during Scene 02 */}
            {s.sparkleLead && (
              <SparkleField
                frame={frame - s.startFrame}
                cx={portalCenterX}
                cy={portalCenterY}
                radius={340}
                count={18}
                opacity={interpolate(
                  frame - s.startFrame,
                  [0, 35, s.durationInFrames],
                  [0.05, 0.9, 1],
                  { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
                )}
              />
            )}

            {/* Soft fade into Scene 01 */}
            {s.scene === 1 && (
              <AbsoluteFill
                style={{
                  background: "#071327",
                  opacity: interpolate(frame - s.startFrame, [0, 14], [1, 0], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                  pointerEvents: "none",
                }}
              />
            )}
          </Sequence>
        );
      })}

      {/* Draw Scene 02 beneath Scene 03 during the opening portal expansion */}
      {portalInActive && (
        <Sequence
          from={portalInStartFrame}
          durationInFrames={portalInDurationFrames}
          layout="none"
        >
          <AbsoluteFill style={{ zIndex: 2 }}>
            <VideoLayer scene={s2} localFrame={s2.durationInFrames - 1} />
          </AbsoluteFill>
          <AbsoluteFill
            style={{
              zIndex: 3,
              clipPath: `circle(${portalInRadius}px at ${portalCenterX}px ${portalCenterY}px)`,
            }}
          >
            <VideoLayer scene={s3} localFrame={Math.max(0, frame - s3.startFrame)} />
          </AbsoluteFill>
          <AbsoluteFill style={{ zIndex: 4 }}>
            <GoldenPortalRing
              radius={portalInRadius}
              cx={portalCenterX}
              cy={portalCenterY}
              frame={frame}
            />
          </AbsoluteFill>
        </Sequence>
      )}

      {/* Draw Scene 12 beneath Scene 11 during the reverse ending portal */}
      {portalOutActive && (
        <Sequence
          from={portalOutStartFrame}
          durationInFrames={portalOutDurationFrames}
          layout="none"
        >
          <AbsoluteFill style={{ zIndex: 2 }}>
            <VideoLayer scene={s12} localFrame={0} />
          </AbsoluteFill>
          <AbsoluteFill
            style={{
              zIndex: 3,
              clipPath: `circle(${portalOutRadius}px at ${portalCenterX}px 1235px)`,
            }}
          >
            <VideoLayer scene={s11} localFrame={Math.max(0, frame - s11.startFrame)} />
          </AbsoluteFill>
          <AbsoluteFill style={{ zIndex: 4 }}>
            <GoldenPortalRing
              radius={portalOutRadius}
              cx={portalCenterX}
              cy={1235}
              frame={frame}
            />
          </AbsoluteFill>
        </Sequence>
      )}

      {/* Portal sparkle sound effects */}
      <Sequence from={Math.max(0, portalInStartFrame - 6)} durationInFrames={45} layout="none">
        <Audio src={staticFile("sfx/sparkle_portal_in.wav")} volume={0.55} />
      </Sequence>
      <Sequence from={Math.max(0, portalOutStartFrame - 6)} durationInFrames={45} layout="none">
        <Audio src={staticFile("sfx/sparkle_portal_out.wav")} volume={0.55} />
      </Sequence>

      {/* Scene 06 number pop-ups (1, 2, 3) + magical pop-chimes */}
      {frame >= s6.startFrame && frame < s6.startFrame + s6.durationInFrames && (
        <AbsoluteFill style={{ zIndex: 6, pointerEvents: "none" }}>
          <CountingPopups scene={s6} localFrame={frame - s6.startFrame} fps={fps} />
        </AbsoluteFill>
      )}
      {s6.countTimesSec?.map(({ num, localSec }) => (
        <Sequence
          key={`pop-${num}`}
          from={s6.startFrame + Math.round(s6.voiceDelayFrames + localSec * fps)}
          durationInFrames={20}
          layout="none"
        >
          <Audio src={staticFile(`sfx/pop_${num}.wav`)} volume={0.62} />
        </Sequence>
      ))}

      {/* Tamil mother narration audio tracks (all 14 scenes) */}
      {scenes.map((s) => (
        <Sequence
          key={`vo-${s.scene}`}
          from={s.startFrame + s.voiceDelayFrames}
          durationInFrames={Math.ceil(s.voiceDurationSec * fps) + 12}
          layout="none"
        >
          <Audio src={staticFile(s.audioFile)} volume={1} />
        </Sequence>
      ))}

      {/* Synchronized Noto Sans Tamil Bold captions (always above portals) */}
      {(props.showCaptions ?? true) && (
        <AbsoluteFill style={{ zIndex: 10, pointerEvents: "none" }}>
          {scenes.map((s) =>
            frame >= s.startFrame && frame < s.startFrame + s.durationInFrames ? (
              <CaptionBar
                key={`cap-${s.scene}`}
                scene={s}
                localFrame={frame - s.startFrame}
                fps={fps}
              />
            ) : null
          )}
        </AbsoluteFill>
      )}

      {/* Soft fade out right at end of Scene 14 */}
      <AbsoluteFill
        style={{
          zIndex: 12,
          background: "#071327",
          opacity: interpolate(
            frame,
            [s14.startFrame + s14.durationInFrames - 12, s14.startFrame + s14.durationInFrames],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          ),
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
