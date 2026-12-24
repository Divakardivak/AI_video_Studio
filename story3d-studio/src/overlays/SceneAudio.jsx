import React from "react";
import { Audio, Sequence, staticFile } from "remotion";

// Mounts narration, frame-timed SFX, and ducked background music inside Remotion.
export function SceneAudio({ audio = null, fps = 24, durationInFrames = 240 }) {
  if (!audio) return null;
  const { narration = [], sfx = [], music = null, musicVolume = 0.16 } = audio;

  const isNarratingAt = (frame) => {
    const sec = frame / fps;
    return narration.some((n) => sec >= (n.start ?? 0) - 0.15 && sec <= (n.end ?? 999) + 0.25);
  };

  return (
    <>
      {music && (
        <Audio
          src={staticFile(music)}
          volume={(f) => {
            const fadeIn = Math.min(1, f / (fps * 0.8));
            const fadeOut = Math.min(1, Math.max(0, (durationInFrames - f) / (fps * 1.1)));
            const base = isNarratingAt(f) ? musicVolume * 0.42 : musicVolume;
            return base * fadeIn * fadeOut;
          }}
        />
      )}
      {narration.map((n, i) => {
        const from = Math.max(0, Math.round((n.start ?? 0) * fps));
        const dur = Math.max(1, Math.round(((n.end ?? (n.start ?? 0) + 4) - (n.start ?? 0)) * fps) + 12);
        return (
          <Sequence key={`vo-${i}`} from={from} durationInFrames={dur} layout="none">
            <Audio src={staticFile(n.src)} volume={n.volume ?? 1.0} />
          </Sequence>
        );
      })}
      {sfx.map((s, i) => {
        const from = Math.max(0, Math.round((s.start ?? 0) * fps));
        const dur = Math.max(1, Math.round((s.duration ?? 2.0) * fps));
        return (
          <Sequence key={`sfx-${i}`} from={from} durationInFrames={dur} layout="none">
            <Audio src={staticFile(s.src)} volume={s.volume ?? 0.55} />
          </Sequence>
        );
      })}
    </>
  );
}
