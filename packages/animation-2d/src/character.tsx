import type { Point } from "@creatorflow/shared";
import type { prepareScene } from "./motion";

type EvaluatedScene = ReturnType<ReturnType<typeof prepareScene>>;
type EvaluatedActor = EvaluatedScene["actors"][number];

function limbPath(from: Point, to: Point, thickness: number) {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const x = ((from.y - to.y) / length) * thickness;
  const y = ((to.x - from.x) / length) * thickness;
  return `${from.x + x},${from.y + y} ${to.x + x * 0.72},${to.y + y * 0.72} ${to.x - x * 0.72},${to.y - y * 0.72} ${from.x - x},${from.y - y}`;
}

function elbowFor(from: Point, to: Point, upper: number, lower: number): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.max(1, Math.min(Math.hypot(dx, dy), upper + lower));
  const along = (upper ** 2 - lower ** 2 + dist ** 2) / (2 * dist);
  const side = Math.sqrt(Math.max(0, upper ** 2 - along ** 2));
  return {
    x: from.x + (dx * along - dy * side) / dist,
    y: from.y + (dy * along + dx * side) / dist,
  };
}

function Boot({
  angle,
  bend,
  x,
  joints,
  far,
}: {
  angle: number;
  bend: number;
  x: number;
  joints: EvaluatedActor["rig"]["joints"];
  far?: boolean;
}) {
  const { legUpper, legLower } = joints;
  return (
    <g transform={`translate(${x} -77) rotate(${angle})`}>
      <polygon
        points={`-11,0 11,0 8,${legUpper + 5} -8,${legUpper + 4}`}
        fill={far ? "#26384c" : "#3b5363"}
        stroke="#192d40"
        strokeWidth="2"
      />
      <g transform={`translate(0 ${legUpper}) rotate(${bend})`}>
        <polygon
          points={`-8,0 8,0 8,${legLower - 5} -7,${legLower - 3}`}
          fill={far ? "#536a71" : "#83999a"}
          stroke="#192d40"
          strokeWidth="2"
        />
        <path d={`M-8 ${legLower - 7}h17l13 7-2 5h-29Z`} fill="#213346" />
        <path
          d={`M-7 ${legLower + 3}h27`}
          stroke={far ? "#607d80" : "#c1c398"}
          strokeWidth="2"
        />
      </g>
    </g>
  );
}

export function Character({ actor }: { actor: EvaluatedActor }) {
  const { root, stride, strength, fast, expression, hand, shoulder, rig } =
    actor;
  const { palette: c, joints } = rig;
  const elbow = elbowFor(shoulder, hand, joints.armUpper, joints.armLower);
  const angle = stride * (fast ? 36 : 25);
  const bend = strength * (fast ? 22 : 12);
  const face = {
    neutral: { eye: 4, mouth: "M1 -174h17", brow: "M-4 -203h10m9 0h10" },
    surprised: {
      eye: 6,
      mouth: "M6 -177h10l3 8-5 5H7l-4-5Z",
      brow: "M-6 -206l11-4m13 0 11 4",
    },
    concerned: {
      eye: 4,
      mouth: "M1 -174l9-4 10 4",
      brow: "M-6 -207l12 5m11 0 12-5",
    },
    smile: {
      eye: 4,
      mouth: "M-1 -178l9 5 10-5",
      brow: "M-4 -203l10-2m10 0 11 2",
    },
  }[expression];
  return (
    <g aria-label={`Courier ${expression}`}>
      <ellipse
        cx={root.x + 4}
        cy={root.y + 8}
        rx="40"
        ry="8"
        fill="#17293b"
        opacity=".30"
      />
      <g transform={`translate(${root.x} ${root.y})`}>
        <Boot
          x={-12}
          angle={-angle}
          bend={Math.max(0, -stride) * bend}
          joints={joints}
          far
        />
        <Boot
          x={10}
          angle={angle}
          bend={Math.max(0, stride) * bend}
          joints={joints}
        />
        <g transform={`rotate(${-stride * 19} -24 -135)`}>
          <path
            d="M-31-141l-11 10-3 45 13 14 13-7-4-55Z"
            fill={c.shadow}
            stroke={c.ink}
            strokeWidth="3"
          />
          <path d="m-39-89 11 1 3 12-9 7-10-8Z" fill={c.metal} />
        </g>
        <path
          d="M-32-140l19-14h26l23 16-5 43-13 22h-38l-16-23Z"
          fill={c.body}
          stroke={c.ink}
          strokeWidth="3"
        />
        <path d="M-32-140l19-14h6l2 78h-15l-16-23Z" fill={c.shadow} />
        <path
          d="M-18-142l16 8 15-8M-1-132v50"
          stroke={c.accent}
          strokeWidth="3"
          fill="none"
        />
        <path d="M7-118h17l-2 11H6Z" fill={c.ink} />
        <path d="M10-115h8" stroke={c.eye} strokeWidth="2" />
        <path
          d="M-18-154v-12h38v12l-16 7Z"
          fill={c.edge}
          stroke={c.ink}
          strokeWidth="3"
        />
        <path
          d="M-33-210l15-14h41l16 16v35l-13 16h-43l-17-15Z"
          fill={c.metal}
          stroke={c.ink}
          strokeWidth="3"
        />
        <path d="M-33-210l15-14h41l10 10h-55l-10 11Z" fill={c.light} />
        <path
          d="M-24-201l10-8h41l7 9v23l-10 11h-37l-11-9Z"
          fill={c.screen}
          stroke={c.edge}
          strokeWidth="2"
        />
        <path
          d="M-32-194h-9l-3 13 10 6M-19-223l-6-16 7-7"
          stroke={c.ink}
          strokeWidth="5"
          fill="none"
        />
        <circle cx="-17" cy="-247" r="4" fill={c.accent} />
        <rect
          x="-5"
          y={-193 - face.eye}
          width="9"
          height={face.eye * 2}
          rx="2"
          fill={c.eye}
        />
        <rect
          x="17"
          y={-193 - face.eye}
          width="9"
          height={face.eye * 2}
          rx="2"
          fill={c.eye}
        />
        <path d={face.brow} stroke="#7fa6a3" strokeWidth="2" fill="none" />
        <path
          d={face.mouth}
          stroke={c.eye}
          strokeWidth="2.5"
          fill={expression === "surprised" ? c.eye : "none"}
        />
      </g>
      <polygon
        points={limbPath(shoulder, elbow, 10)}
        fill={c.body}
        stroke={c.ink}
        strokeWidth="3"
      />
      <polygon
        points={limbPath(elbow, hand, 9)}
        fill={c.metal}
        stroke={c.ink}
        strokeWidth="3"
      />
      <circle cx={elbow.x} cy={elbow.y} r="7" fill={c.edge} />
      <path
        d="m-8,-5 11,-3 7,7 -3,8 -11,1 -5,-6Z"
        transform={`translate(${hand.x} ${hand.y})`}
        fill={c.light}
        stroke={c.ink}
        strokeWidth="2"
      />
    </g>
  );
}
