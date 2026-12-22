import type { Point } from "@creatorflow/shared";
import { clamp, lerp } from "./motion";

const leaves = [
  [8, 147, -24],
  [61, 111, 30],
  [96, 160, -37],
  [147, 115, 46],
  [3, 218, 6],
  [52, 210, 61],
  [117, 209, 33],
  [452, 92, -37],
  [483, 142, 2],
  [525, 91, 41],
  [510, 191, -32],
] as const;

export function Courtyard() {
  return (
    <>
      <path d="M0 0H540V960H0Z" fill="#1d2636" />
      <path d="M161 0H540V507L415 532 142 460Z" fill="#c6844e" />
      <path d="M326 0H540V506L423 550 349 504Z" fill="#ebba78" />
      <circle cx="463" cy="184" r="56" fill="#f7d398" />
      <path d="M258 315 369 266 540 342V473H235Z" fill="#bd7650" />
      <path
        d="M227 321 355 275 472 326 423 335 356 308 268 337Z"
        fill="#e3a264"
      />
      <path d="M353 311 484 365V577L353 543Z" fill="#bd875a" />
      <path d="M385 404l47 11v104l-47-9Z" fill="#6e5150" />
      <path d="M460 424l13 4v99l-13-6Z" fill="#96624e" />
      <path d="M0 287 175 258 363 380 358 588 0 615Z" fill="#725446" />
      <path d="M0 271 164 226 365 362 363 383 173 288 0 354Z" fill="#ae6a46" />
      <path d="M0 358 174 296 338 384 302 399 165 336 0 405Z" fill="#422f35" />
      <path d="M17 388 174 348 302 399v177L17 594Z" fill="#574643" />
      <path
        d="M54 397 116 383v184l-62 9ZM197 374l70 23v171l-70-6Z"
        fill="#3f3739"
      />
      <path
        d="M22 377 43 371v214l-21 11ZM305 390l17-4v204l-17 7Z"
        fill="#bc8457"
      />
      <path d="M0 561 76 579 218 562 350 579 540 531V960H0Z" fill="#a77856" />
      <path
        d="M0 600 237 580 383 554 540 545 540 651 74 761 0 728Z"
        fill="#c99a6b"
      />
      <path
        d="M209 612l331-65v110L396 691 289 684Z"
        fill="#dea875"
        opacity=".63"
      />
      <path d="M0 721 161 704 540 679V960H0Z" fill="#725346" />
      <path
        d="M0 763 176 739 436 761 540 711v52l-102 53-268-34-170 55Z"
        fill="#88604b"
      />
      <path d="M427 754 540 711v126l-102-20Z" fill="#b27b53" />
      <path
        d="M0 0H257L219 54 94 80 68 154 0 191ZM422 0h118v206l-40-70-25-26Z"
        fill="#243d3c"
      />
      {leaves.map(([x, y, r]) => (
        <path
          key={x + ":" + y}
          d="M0 0q31-25 63-8-25 29-63 8Z"
          transform={`translate(${x} ${y}) rotate(${r})`}
          fill={y > 150 ? "#546449" : "#445b48"}
        />
      ))}
      <path
        d="M0 0h31l39 86-19 114-39 104L0 269ZM19 118 72 83l58-27 2 10-55 34-42 40Z"
        fill="#2f3335"
      />
      <path
        d="M471 639q-27-14-42-4l-15 51 17 32 62-3 19-36-12-34Z"
        fill="#886045"
      />
      <path
        d="M421 647q34-18 83 1m-84 14q37-18 85 2m-89 14q41-19 88 7m-82 12q36-12 71 9"
        stroke="#c39861"
        strokeWidth="3"
        fill="none"
      />
      <path
        d="M304 639 388 635 422 650 321 658 293 651Z"
        fill="#7b4f3c"
        stroke="#4a3938"
        strokeWidth="2"
      />
      <path
        d="M298 651l7 63 12 2 7-59m76-5 2 57 13-1 4-61"
        fill="#5f463d"
        stroke="#483a39"
        strokeWidth="2"
      />
      <path
        d="M42 725l68-10 69 8-103 7m265 28 62 6 29-4m-285 42 84-7 30 5m201-88 72-24"
        stroke="#e1b17e"
        opacity=".44"
        fill="none"
        strokeWidth="2"
      />
    </>
  );
}

export function StudyRoom() {
  return (
    <>
      <path d="M0 0h540v960H0Z" fill="#172631" />
      <path d="M-29 121 451-9 569 77 569 795 80 890-29 789Z" fill="#20343c" />
      <path
        d="M0 179 538 61M0 807l540-111M530 114v541M13 206v551"
        fill="none"
        stroke="#779184"
        opacity=".23"
      />
      <path
        d="m43 245 148-25m244-135 72-18M41 704l100-21m266 58 91-18"
        stroke="#b6b48c"
        opacity=".4"
        strokeWidth="2"
      />
    </>
  );
}

export function ClayPot({ position }: { position: Point }) {
  return (
    <g transform={`translate(${position.x} ${position.y})`}>
      <ellipse cy="17" rx="43" ry="6" fill="#301f29" opacity=".28" />
      <path
        d="M-19-57Q-18-46-32-40L-46-17l5 21 17 12h44L41 3l5-20-11-21-17-10v-10Z"
        fill="#bc6949"
        stroke="#613f3f"
        strokeWidth="3"
      />
      <path d="M-32-40Q-45-20-40 1L-24 13h15L-19-7l10-34Z" fill="#9d4e41" />
      <path
        d="M-45-13Q3 3 46-15M-41-1Q-3 14 42-3M-28-43q30 10 58-2"
        fill="none"
        stroke="#e89a68"
        strokeWidth="2"
      />
      <ellipse
        cy="-58"
        rx="22"
        ry="7"
        fill="#e49866"
        stroke="#714242"
        strokeWidth="2"
      />
      <ellipse cy="-58" rx="17" ry="4" fill="#3e313e" />
      <path
        d="M-25-20l7-9 7 11 7-7 7 9 7-8 7 7 7-8 7 5"
        stroke="#f2bc81"
        fill="none"
        opacity=".74"
      />
    </g>
  );
}

export function Tumbler({ position }: { position: Point }) {
  return (
    <g transform={`translate(${position.x} ${position.y})`}>
      <path
        d="M-7-20h24L14 2Q5 7-4 3Z"
        fill="#b7d2c9"
        stroke="#3a5357"
        strokeWidth="1.9"
      />
      <path d="M8-17h7L12 2 8 3Z" fill="#6d9da0" />
      <ellipse
        cx="5"
        cy="-20"
        rx="12"
        ry="3.7"
        fill="#e5eee3"
        stroke="#4a6665"
        strokeWidth="1.5"
      />
      <ellipse cx="5" cy="-19.5" rx="8" ry="1.4" fill="#62a8ac" />
    </g>
  );
}

type StudyProps = {
  position: Point;
  progress: number;
  frame: number;
  fps: number;
};
const pores = [
  "M-38-57-13-53-4-37 19-37 39-23",
  "M-39 16-15 8-4 16 17 17 38 37",
  "M-38 65-15 72 2 61 23 77 39 75",
];

function StudyLabel({
  x,
  y,
  text,
  fill = "#efd29d",
}: {
  x: number;
  y: number;
  text: string;
  fill?: string;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fill={fill}
      fontSize="15"
      fontFamily="Noto Sans Tamil, sans-serif"
    >
      {text}
    </text>
  );
}

function Wall({
  move,
  evaporation,
  t,
}: {
  move: number;
  evaporation: boolean;
  t: number;
}) {
  return (
    <>
      <path d="M-207-123-39-117V128l-168 7Z" fill="#1c4853" stroke="#5d968f" />
      <path d="M-207-65l55-6 61 10 52-4v193l-168 7Z" fill="#286677" />
      <path
        d="m-204-55 55-8 64 9 45-5m-148 47 78 7 38-8m-104 84 57-9 38 8"
        fill="none"
        stroke="#4696a1"
        strokeWidth="2"
      />
      <path
        d="M-39-117 40-109 40 122-39 128Z"
        fill="#b96a4c"
        stroke="#ecab72"
        strokeWidth="2"
      />
      <path
        d="m-33-85 24 5M1-90l27 5M-29-19l16 4M9-10l25 4m-56 98 27 8m7-46 19 2"
        stroke="#e9a070"
        strokeWidth="2"
        opacity=".55"
      />
      {pores.map((d, i) => (
        <g key={d}>
          <path
            d={d}
            fill="none"
            stroke="#694338"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d={d}
            fill="none"
            stroke="#85e5db"
            strokeWidth="3"
            strokeLinecap="round"
            pathLength="1"
            strokeDasharray="1"
            strokeDashoffset={1 - clamp(move * 2.3 - i * 0.24)}
          />
        </g>
      ))}
      {Array.from({ length: 5 }, (_, i) => {
        const p = clamp(move * 2 - i * 0.2);
        return (
          <circle
            key={i}
            cx={lerp(-158, -44, p)}
            cy={-55 + i * 32 + Math.sin(p * 7) * 9}
            r={3 + (i % 2)}
            fill="#a3f2dc"
            opacity={p > 0.03 ? 0.7 : 0}
          />
        );
      })}
      {Array.from({ length: 3 }, (_, i) => (
        <circle
          key={i}
          cx={45}
          cy={[-23, 37, 75][i]}
          r={i === 1 ? 5 : 4}
          fill="#99f1dc"
          opacity={clamp(move * 3 - i * 0.4 - 1.5)}
        />
      ))}
      {evaporation &&
        Array.from({ length: 7 }, (_, i) => {
          const p = (t * 0.63 + i * 0.173) % 1;
          return (
            <g key={i} opacity={Math.sin(p * Math.PI) * 0.84}>
              <path
                d="M0 0l10-6 7 4 9-10"
                transform={`translate(${52 + p * 120} ${74 - i * 17 - p * 65})`}
                fill="none"
                stroke="#9de5dc"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>
          );
        })}
      {evaporation &&
        [0, 1, 2].map((i) => {
          const p = clamp(t - 0.45 - i * 0.12);
          return (
            <path
              key={i}
              d={`M${-100 + i * 25} ${105 - i * 16}h${p * 136}m-8-5 8 5-8 5`}
              fill="none"
              stroke="#ffd889"
              strokeWidth="3"
              opacity={p * 0.9}
            />
          );
        })}
      <StudyLabel x={-123} y={-149} text="உள்ளே" fill="#97e2d4" />
      <StudyLabel x={0} y={-149} text="சுவர்" />
      <StudyLabel x={125} y={-149} text="வெளியே" />
    </>
  );
}

export function Pores({ position, progress }: StudyProps) {
  return (
    <g transform={`translate(${position.x} ${position.y})`}>
      <Wall move={progress} evaporation={false} t={0} />
      <path d="M-4 150h98" stroke="#d9ae7b" opacity=".5" />
      <StudyLabel x={0} y={186} text="நுண்துளைகள் வழியாக நீர்" />
    </g>
  );
}

export function Evaporation({ position, progress, frame, fps }: StudyProps) {
  return (
    <g transform={`translate(${position.x} ${position.y})`}>
      <Wall move={1} evaporation t={frame / fps} />
      <path d="M-151 162h98m62 0h98" stroke="#426b69" strokeWidth="5" />
      <path
        d={`M-151 162h${lerp(93, 43, progress)}`}
        stroke="#8edfd4"
        strokeWidth="5"
      />
      <path
        d="M9 162h98m-9-5 9 5-9 5"
        stroke="#ffd889"
        strokeWidth="3"
        fill="none"
      />
      <StudyLabel x={-105} y={191} text="நீர் குளிர்கிறது" fill="#8edfd4" />
      <StudyLabel x={60} y={191} text="வெப்பம் வெளியேறுகிறது" fill="#ffd889" />
    </g>
  );
}

export function Airflow({ position, frame, fps }: StudyProps) {
  return (
    <g transform={`translate(${position.x} ${position.y})`}>
      {[
        { y: -130, label: "வறண்ட காற்று", count: 9, speed: 0.72 },
        { y: 85, label: "ஈரமான காற்று", count: 4, speed: 0.29 },
      ].map(({ y, label, count, speed }) => (
        <g key={label} transform={`translate(0 ${y})`}>
          <path
            d="M-197-43h394v168h-394Z"
            fill="#263f47"
            stroke="#608a80"
            strokeWidth="1"
          />
          <path d="M-161-10h54v104h-54Z" fill="#aa654d" />
          <path
            d="M-102 26h210m-205 33h202m-194 26h206"
            stroke="#618384"
            strokeWidth="1.5"
            strokeDasharray="6 5"
          />
          <StudyLabel x={0} y={-61} text={label} />
          <path
            d="M-43 83H142m-12-8 12 8-12 8"
            stroke="#a8c8b5"
            opacity=".55"
            fill="none"
            strokeWidth="2"
          />
          {Array.from({ length: count }, (_, i) => {
            const t = ((frame / fps) * speed + i * 0.183) % 1;
            return (
              <g
                key={i}
                transform={`translate(${lerp(-103, 152, t)} ${14 + (i % 3) * 19 - t * 25})`}
                opacity={Math.sin(t * Math.PI)}
              >
                <circle r="3.2" fill="#97efe0" />
                <path d="M-11 2-5 0" stroke="#8bd8cb" strokeWidth="2" />
              </g>
            );
          })}
        </g>
      ))}
    </g>
  );
}

export function CourtyardForeground() {
  return (
    <>
      <path
        d="M0 846 57 802 102 843 135 960H0ZM540 789 503 827 488 879 460 921 389 960H540Z"
        fill="#493d3d"
      />
      <path
        d="M8 915 52 852 79 866 109 960H21Zm458 45 40-73 34-35v108Z"
        fill="#625043"
      />
    </>
  );
}
