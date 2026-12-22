import type { Point } from "@creatorflow/shared";
import type { ReactNode } from "react";
import { clamp, ease, lerp } from "./motion";

type Diagram = {
  position: Point;
  progress: number;
  frame: number;
  fps: number;
};

const aqua = "#83eced";
const ink = "#132d3d";
const pale = "#d1fcff";

function Label({
  x = 0,
  y,
  children,
  size = 17,
  fill = pale,
}: {
  x?: number;
  y: number;
  children: ReactNode;
  size?: number;
  fill?: string;
}) {
  return (
    <text
      x={x}
      y={y}
      fill={fill}
      fontSize={size}
      fontWeight={700}
      fontFamily="Noto Sans Tamil, sans-serif"
      textAnchor="middle"
    >
      {children}
    </text>
  );
}

export function IceCube({ position }: { position: Point }) {
  return (
    <g transform={`translate(${position.x} ${position.y})`}>
      <path
        d="M-33-21-14-31 25-27 33-12 29 26-21 31-35 17Z"
        fill="#a7f4ff"
        stroke="#e3fcff"
        strokeWidth="2"
      />
      <path d="M-33-21-14-31 25-27 33-12-23-12Z" fill="#e7ffff" />
      <path d="M33-12 29 26-21 31-23-12Z" fill="#69cdda" />
      <path d="M-23-12-21 31-35 17-33-21Z" fill="#83e3f0" />
      <path
        d="m-12-5 8 11-4 12m32-15-9 7-1 9"
        fill="none"
        stroke="#d1fbff"
        strokeWidth="1.7"
        opacity=".78"
      />
    </g>
  );
}

function Glass({
  position,
  cubeY,
  cubeX = 0,
  rotation,
  ripple,
  showCube,
  scale = 1,
}: {
  position: Point;
  cubeY: number;
  cubeX?: number;
  rotation: number;
  ripple: number;
  showCube: boolean;
  scale?: number;
}) {
  return (
    <g transform={`translate(${position.x} ${position.y}) scale(${scale})`}>
      <ellipse cy="5" rx="81" ry="11" fill={ink} opacity=".32" />
      <path
        d="M-75-153Q0-169 75-153L58-17Q0 4-58-17Z"
        fill="#87c5cb"
        fillOpacity=".19"
      />
      <path
        d="M-68-122Q0-113 68-122L55-18Q0-1-55-18Z"
        fill="#50c6da"
        fillOpacity=".50"
      />
      <path
        d="M-68-122Q0-138 68-122Q0-106-68-122Z"
        fill="#81eced"
        fillOpacity=".75"
      />
      <ellipse
        cy="-122"
        rx={18 + ripple * 46}
        ry={3 + ripple * 4}
        fill="none"
        stroke={pale}
        strokeWidth="2"
        opacity={0.65 * (1 - ripple)}
      />
      {showCube ? (
        <g transform={`translate(${cubeX} ${cubeY}) rotate(${rotation})`}>
          <IceCube position={{ x: 0, y: 0 }} />
        </g>
      ) : null}
      <path
        d="M-68-120Q0-104 68-120L55-18Q0-1-55-18Z"
        fill="#2a9fb8"
        fillOpacity=".32"
      />
      <path
        d="M-75-153-58-17Q0 4 58-17L75-153M-75-153Q0-171 75-153Q0-135-75-153Z"
        fill="none"
        stroke="#cbfbff"
        strokeWidth="2.5"
        strokeOpacity=".82"
      />
      <path
        d="m-63-145 12 95m102 3 12-88M-64-120Q0-103 64-120"
        fill="none"
        stroke="#e7ffff"
        strokeWidth="2"
        opacity=".62"
      />
    </g>
  );
}

export function GlassFloat({ position, progress, frame, fps }: Diagram) {
  const entry = clamp(progress * 2.25);
  const rebound = ease(clamp((progress - 0.44) / 0.47));
  const bob = Math.sin((frame / fps) * 3.4) * 3;
  return (
    <Glass
      position={position}
      cubeX={lerp(-40, 0, ease(entry))}
      cubeY={lerp(-163, -84, entry ** 2) - 17 * rebound + bob * rebound}
      rotation={12 * Math.sin(entry * Math.PI) - 4 * rebound}
      ripple={clamp((progress - 0.37) * 2.1)}
      showCube
    />
  );
}

export function EmptyGlass({ position }: Diagram) {
  return (
    <Glass
      position={position}
      cubeY={0}
      rotation={0}
      ripple={1}
      showCube={false}
    />
  );
}

export function FloatingGlass({ position, frame, fps }: Diagram) {
  return (
    <Glass
      position={position}
      cubeY={-100 + 2 * Math.sin((frame / fps) * 3.4)}
      rotation={-4}
      ripple={1}
      showCube
    />
  );
}

const lattice: [number, number][] = [
  [0, 0],
  [0, -66],
  [57, -33],
  [57, 33],
  [0, 66],
  [-57, 33],
  [-57, -33],
];
const liquid: [number, number][] = [
  [-10, 6],
  [16, -34],
  [35, -4],
  [26, 34],
  [-4, 40],
  [-35, 20],
  [-33, -20],
];

function MolecularPane({
  x,
  title,
  shown,
  latticeMode,
  motion,
}: {
  x: number;
  title: string;
  shown: number;
  latticeMode: boolean;
  motion: number;
}) {
  const points = liquid.map(([px, py], i) => {
    const open = lattice[i]!;
    return latticeMode
      ? [lerp(px, open[0], shown), lerp(py, open[1], shown)]
      : [
          px + 5 * Math.sin(motion + i * 1.9),
          py + 6 * Math.cos(motion * 0.8 + i * 1.5),
        ];
  }) as [number, number][];
  return (
    <g transform={`translate(${x} 0)`}>
      <path
        d="M-104-101H92l12 13V107H-92l-12-12Z"
        fill="#213f51"
        stroke="#65b1c1"
        strokeWidth="1.5"
      />
      <path
        d="M-86-76v-7h20m132 0h20v7m-172 155v8h20m132 0h20v-8"
        fill="none"
        stroke="#77b5c8"
        opacity=".45"
      />
      {latticeMode ? (
        <g fill="none" stroke={aqua} strokeWidth="2" opacity={shown * 0.64}>
          <polygon
            points={points
              .slice(1)
              .map((point) => point.join(","))
              .join(" ")}
          />
          {[1, 3, 5].map((n) => (
            <path
              key={n}
              d={`M${points[0]!.join(" ")} ${points[n]!.join(" ")}`}
            />
          ))}
        </g>
      ) : null}
      {points.map(([px, py], i) => (
        <g key={i} transform={`translate(${px} ${py}) rotate(${i * 37})`}>
          <path
            d="M-11 7-12-3-4-11 7-10 12 0 6 10Z"
            fill={latticeMode ? "#71dbec" : "#89aecb"}
          />
          <path d="M-10-3-4-11 7-10 2-4Z" fill={pale} />
          <path
            d="M-11 3-17 1-21 7-15 11-8 8M7 6l7 1 5 5-6 5-7-7"
            fill={pale}
          />
        </g>
      ))}
      <Label y={135}>{title}</Label>
    </g>
  );
}

export function MolecularComparison({
  position,
  progress,
  frame,
  fps,
}: Diagram) {
  return (
    <g transform={`translate(${position.x} ${position.y})`}>
      <Label y={-139} size={23}>
        மூலக்கூறுகளுக்கு இடையில்
      </Label>
      <MolecularPane
        x={-116}
        title="தண்ணீர்"
        shown={progress}
        latticeMode={false}
        motion={(frame / fps) * 2.4}
      />
      <MolecularPane
        x={116}
        title="பனி"
        shown={progress}
        latticeMode
        motion={0}
      />
      <g opacity={ease((progress - 0.45) * 2)}>
        <path d="M100 160h33" stroke={aqua} strokeWidth="2" />
        <Label x={116} y={194} size={14} fill={aqua}>
          அதிக இடைவெளி
        </Label>
      </g>
    </g>
  );
}

function Sample({ ice }: { ice: boolean }) {
  return (
    <g>
      <path d="M-44-76-24-93H45l-16 17Z" fill={ice ? "#c5f9ff" : "#87d2e8"} />
      <path d="M29-76 45-93v75L29 0Z" fill={ice ? "#539dbb" : "#356c99"} />
      <path
        d="M-44-76H29V0H-44Z"
        fill={ice ? "#7bd4e6" : "#58a5ca"}
        stroke="#d1fcff"
        strokeWidth="1.5"
      />
      <path
        d={
          ice
            ? "m-31-63 19 20-7 24m29-36-9 19 16 19"
            : "M-36-52q15-7 25 0t30 0m-53 13q15-7 25 0t28 0"
        }
        fill="none"
        stroke={pale}
        opacity=".75"
        strokeWidth="2"
      />
    </g>
  );
}

export function DensityBalance({ position, progress }: Diagram) {
  const angle = (-12 * progress * Math.PI) / 180;
  return (
    <g transform={`translate(${position.x} ${position.y})`}>
      <Label y={-169} size={24}>
        ஒரே அளவு
      </Label>
      <path
        d="M0-15 70 142H-70Z"
        fill="#315769"
        stroke="#76a3b4"
        strokeWidth="2"
      />
      <path d="M-108 142h216v10h-216Z" fill="#112c39" />
      <path
        d={`M${-148 * Math.cos(angle)} ${-148 * Math.sin(angle)} ${148 * Math.cos(angle)} ${148 * Math.sin(angle)}`}
        stroke="#f2cb8b"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <circle r="12" fill="#f2cb8b" stroke="#74583c" strokeWidth="3" />
      {[-1, 1].map((side) => (
        <g
          key={side}
          transform={`translate(${side * 140 * Math.cos(angle)} ${side * 140 * Math.sin(angle)})`}
        >
          <path
            d="M0 0-68 31m68-31 68 31M-68 31h136l-22 15h-92Z"
            fill="#bf995f"
            stroke="#f2cb8b"
            strokeWidth="2"
          />
          <g transform="translate(7 30)">
            <Sample ice={side > 0} />
          </g>
          <Label y={76}>{side > 0 ? "பனி" : "தண்ணீர்"}</Label>
        </g>
      ))}
      <g opacity={ease((progress - 0.4) * 2)}>
        <Label y={196} size={16} fill={aqua}>
          பனியின் நிறை குறைவு
        </Label>
      </g>
    </g>
  );
}

export function BuoyancyGlass({ position, frame, fps }: Diagram) {
  return (
    <Glass
      position={{ x: position.x, y: position.y + 109 }}
      cubeY={-100 + Math.sin((frame / fps) * 3.4) * 1.4}
      rotation={-4}
      ripple={1}
      showCube
      scale={1.51}
    />
  );
}

export function BuoyancyForces({ position, progress }: Diagram) {
  const arrow = 79 * progress;
  return (
    <g transform={`translate(${position.x} ${position.y})`}>
      <g opacity={ease(progress * 3)}>
        <path
          d={`M-7-44v${-arrow}m-10 12 10-12 10 12`}
          stroke={aqua}
          strokeWidth="5"
          fill="none"
          strokeLinejoin="round"
        />
        <path
          d={`M7-43v${arrow}m-10-12 10 12 10-12`}
          stroke="#f7be88"
          strokeWidth="5"
          fill="none"
          strokeLinejoin="round"
        />
        <Label x={106} y={-119} fill={aqua}>
          மேல்நோக்கிய விசை
        </Label>
        <Label x={105} y={62} fill="#f7be88">
          எடை
        </Label>
      </g>
      <path
        d="M-103-72h-27l-17-16h-48"
        fill="none"
        stroke={pale}
        strokeWidth="1.5"
        opacity=".75"
      />
      <Label x={-159} y={-98} size={13}>
        நீர்மட்டம்
      </Label>
    </g>
  );
}
