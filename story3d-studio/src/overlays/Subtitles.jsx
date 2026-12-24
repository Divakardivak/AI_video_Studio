import React from "react";
import "@fontsource/noto-sans-tamil/tamil-700.css";

// Bilingual Tamil + English subtitle bar rendered crisply above the ThreeCanvas.
// Supports exact word highlighting when word timings are provided.
export function Subtitles({ frame, fps, captions = [], mode = "bilingual" }) {
  if (!captions || captions.length === 0 || mode === "off") return null;
  const timeSec = frame / fps;
  const active = captions.find((c) => timeSec >= c.start && timeSec <= c.end);
  if (!active) return null;

  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        bottom: 34,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        pointerEvents: "none",
        gap: 6,
      }}
    >
      {(mode === "ta" || mode === "bilingual") && active.ta && (
        <div
          style={{
            background: "rgba(10, 24, 42, 0.78)",
            border: "1px solid rgba(255, 224, 102, 0.35)",
            borderRadius: 14,
            padding: "8px 20px",
            fontFamily: "'Noto Sans Tamil', sans-serif",
            fontWeight: 700,
            fontSize: 30,
            color: "#FFFFFF",
            textShadow: "0 2px 8px rgba(0,0,0,0.85)",
            textAlign: "center",
          }}
        >
          {active.words?.length
            ? active.words.map((w, i) => {
                const hi = timeSec >= w.start && timeSec <= w.end;
                return (
                  <span key={i} style={{ color: hi ? "#FFE44D" : "#FFFFFF" }}>
                    {w.text}
                    {i < active.words.length - 1 ? " " : ""}
                  </span>
                );
              })
            : active.ta}
        </div>
      )}
      {(mode === "en" || mode === "bilingual") && active.en && (
        <div
          style={{
            background: "rgba(10, 24, 42, 0.68)",
            borderRadius: 10,
            padding: "5px 16px",
            fontFamily: "'Segoe UI', Arial, sans-serif",
            fontWeight: 600,
            fontSize: 20,
            color: "#FFE89A",
            textShadow: "0 2px 6px rgba(0,0,0,0.8)",
            textAlign: "center",
          }}
        >
          {active.en}
        </div>
      )}
    </div>
  );
}
