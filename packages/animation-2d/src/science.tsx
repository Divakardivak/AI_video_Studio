import type { Point } from "@creatorflow/shared";
import { Airflow, Evaporation, Pores } from "./clay-art";
import { clamp } from "./motion";

type Props = { position: Point; progress: number; frame: number; fps: number };
const font = "Noto Sans Tamil, sans-serif";
const clay =
  "M-28-61h56l4 16q45 16 50 52l-7 35-28 22h-94l-28-22-7-35q5-36 50-52z";

function Label({ x, y, text }: { x: number; y: number; text: string }) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fill="#ffe0a0"
      fontSize="17"
      fontFamily={font}
    >
      {text}
    </text>
  );
}
function Vessel({
  x,
  y,
  blue = false,
}: {
  x: number;
  y: number;
  blue?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={clay} fill="#b65e4a" stroke="#edb780" strokeWidth="3" />
      <path
        d="M-25-37h51l39 35v39L43 54h-87l-23-20V-4Z"
        fill={blue ? "#4e9da4" : "#54808a"}
        stroke="#eac087"
        strokeWidth="2"
      />
      <path
        d="M-65-4q17 12 34 0 18-12 34 0t35 0 28 0v40L43 54h-87l-23-20z"
        fill={blue ? "#82cecd" : "#689ca4"}
      />
      <ellipse
        cy="-62"
        rx="29"
        ry="8"
        fill="#dfa873"
        stroke="#f0c394"
        strokeWidth="2"
      />
      <ellipse cy="-62" rx="21" ry="4" fill="#31545d" />
    </g>
  );
}
export function PoreMacro(props: Props) {
  const { position, progress: p, frame, fps } = props;
  return (
    <g transform={`translate(${position.x} ${position.y})`}>
      <path
        d="M-220-213h440v433h-440Z"
        fill="#142631"
        stroke="#688580"
        strokeWidth="1.5"
      />
      <Vessel x={-161} y={-176} />
      <path
        d="M-131-130l67 33"
        stroke="#eecb89"
        strokeWidth="2"
        strokeDasharray="5 5"
      />
      <g transform="translate(-14 36) scale(.82)">
        <Pores {...props} position={{ x: 0, y: 0 }} />
      </g>
      {Array.from({ length: 10 }, (_, i) => {
        const q = ((frame / fps) * 0.48 + i * 0.12) % 1;
        const x = -34 + q * 96,
          y = -12 + (i % 3) * 49 + Math.sin(q * 7) * 11;
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={2 + (i % 2)}
            fill="#a7f1dd"
            opacity={clamp(p * 2.6 - i * 0.08) * Math.sin(Math.PI * q) * 0.88}
          />
        );
      })}
    </g>
  );
}
export function VaporClose({ position, frame, fps, progress }: Props) {
  return (
    <g transform={`translate(${position.x} ${position.y})`}>
      <path
        d="M-214-181h428v377h-428Z"
        fill="#192e3a"
        stroke="#5f7e77"
        strokeWidth="1.5"
      />
      <Vessel x={-53} y={76} />
      <path
        d="M35 120l25-54-5-54"
        stroke="#eebe82"
        strokeWidth="1.7"
        fill="none"
        strokeDasharray="5 4"
      />
      <path
        d="M63-5q41-54 91-104m-15-2 17-1-4 19"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - progress}
        stroke="#a2ebdf"
        strokeWidth="3"
        fill="none"
      />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const p = ((frame / fps) * 0.55 + i * 0.14) % 1;
        const x = 42 + 103 * p + (i % 2) * 17,
          y = 54 - 170 * p;
        return (
          <path
            key={i}
            d={`M${x} ${y}l9-5 7 2 10-9`}
            stroke="#9de9dd"
            strokeWidth="2.5"
            fill="none"
            opacity={Math.sin(Math.PI * p) * 0.88}
          />
        );
      })}
      <Label x={0} y={170} text="வெளிப்புறத்தில் நீர் ஆவியாகிறது" />
    </g>
  );
}
export function TemperaturePlate(props: Props) {
  const { position, progress: p } = props;
  return (
    <g transform={`translate(${position.x} ${position.y})`}>
      <g transform="translate(-72 15) scale(.74)">
        <Evaporation {...props} position={{ x: 0, y: 0 }} />
      </g>
      <path
        d="M128-121h59v244h-59Z"
        fill="#234754"
        stroke="#81c5bd"
        strokeWidth="2"
      />
      <path d={`M140 ${-95 + 134 * p}h35V107h-35Z`} fill="#7dc9c8" />
      <path
        d="M185-94h14m-14 44h14m-14 44h14m-14 44h14m-14 44h14"
        stroke="#e6cb94"
        strokeWidth="2"
      />
      <Label x={150} y={155} text="வெப்பநிலை" />
    </g>
  );
}
export function CompareAir(props: Props) {
  const { position, progress } = props;
  return (
    <g transform={`translate(${position.x} ${position.y})`}>
      <g transform="translate(0 -4) scale(.97)">
        <Airflow {...props} position={{ x: 0, y: 0 }} />
      </g>
      <path
        d={`M-192 211h${200 * progress}m-200 22h${85 * progress}`}
        stroke="#a4dfd0"
        strokeWidth="4"
      />
    </g>
  );
}
export function MechanismSteps({ position, progress: p }: Props) {
  return (
    <g transform={`translate(${position.x} ${position.y})`}>
      {["நுண்துளை", "ஆவியாதல்", "குளிர்ச்சி"].map((text, i) => (
        <g
          key={text}
          transform={`translate(${-143 + i * 143} 0)`}
          opacity={0.18 + 0.82 * clamp(p * 3.4 - i * 0.85)}
        >
          <circle
            cx="0"
            cy="-25"
            r="44"
            fill="#2b4d56"
            stroke="#e4b37d"
            strokeWidth="2.5"
          />
          <text x="0" y="-15" textAnchor="middle" fontSize="35" fill="#edc481">
            {i + 1}
          </text>
          <Label x={0} y={53} text={text} />
          {i < 2 && (
            <path
              d="M53-25h38m-9-7 9 7-9 7"
              stroke="#a9d7c5"
              fill="none"
              strokeWidth="2"
            />
          )}
        </g>
      ))}
    </g>
  );
}
