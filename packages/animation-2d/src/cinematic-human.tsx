import type { Point } from "@creatorflow/shared";
import type { prepareScene } from "./motion";

type Actor = ReturnType<ReturnType<typeof prepareScene>>["actors"][number];

function joint(
  a: Point,
  b: Point,
  upper: number,
  lower: number,
  bend: number,
): Point {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const d = Math.max(0.01, Math.hypot(dx, dy));
  const reach = Math.min(upper + lower, d);
  const center = (upper ** 2 - lower ** 2 + reach ** 2) / (2 * reach);
  const offset = Math.sqrt(Math.max(0, upper ** 2 - center ** 2)) * bend;
  return {
    x: a.x + (dx * center - dy * offset) / d,
    y: a.y + (dy * center + dx * offset) / d,
  };
}

function strip(a: Point, b: Point, start: number, end: number) {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const x = (a.y - b.y) / length,
    y = (b.x - a.x) / length;
  return `M${a.x + x * start} ${a.y + y * start}L${b.x + x * end} ${b.y + y * end}L${b.x - x * end} ${b.y - y * end}L${a.x - x * start} ${a.y - y * start}Z`;
}

export function CinematicHuman({ actor }: { actor: Actor }) {
  const { root, shoulder, hand, stride, strength, fast, expression, rig } =
    actor;
  const design = actor.appearance!;
  const look = actor.look!;
  const {
    face,
    hair,
    skin,
    hairColor,
    top,
    lower,
    clothing,
    accessory,
    height,
  } = design;
  const side = look.direction;
  const front = look.facing;
  const width = design.build === "broad" ? 1.14 : 1;
  const legStep = stride * (fast ? 42 : 30) * height;
  const elbow = joint(
    shoulder,
    hand,
    rig.joints.armUpper * height,
    rig.joints.armLower * height,
    side,
  );
  const elbowColor = "#332831";
  const mouth =
    expression === "smile"
      ? "M3-175q8 4 18-4q-4 9-12 10Z"
      : expression === "surprised"
        ? "M9-179q8-2 10 5q-3 7-9 3Z"
        : "M5-176q9 1 16-3";
  const brow =
    expression === "concerned"
      ? "M-9-206l11 4m12 0 11-3"
      : expression === "surprised"
        ? "M-9-209q6-4 13 0m11 0 11 1"
        : "M-9-205q7-4 13-1m11 0 10 2";
  const mask =
    face === "round"
      ? "M-31-209q17-20 42-17 24 3 26 35-1 30-23 36-22 1-35-15-16-18-10-39Z"
      : face === "angular"
        ? "M-30-212l14-14h31l17 13 5 25-5 19-19 14-19-4-19-18Z"
        : "M-31-212l15-14 23-2 19 7 10 19 4 14-8 5-2 16-16 12-16-3-24-17Z";
  const sleeve = {
    x: shoulder.x + (elbow.x - shoulder.x) * 0.44,
    y: shoulder.y + (elbow.y - shoulder.y) * 0.44,
  };
  return (
    <g aria-label={`Cinematic human ${actor.id}, ${expression}`}>
      <ellipse
        cx={root.x}
        cy={root.y - look.seat * 40 * height + 6}
        rx={38 + look.seat * 10}
        ry="7"
        fill="#211b29"
        opacity=".32"
      />
      {[-1, 1].map((leg) => {
        const hip = {
          x: root.x + leg * 11 * width * height,
          y: root.y - 83 * height,
        };
        const swing = leg * legStep;
        const foot = {
          x: root.x + side * (leg * 9 * height + swing + look.seat * 33),
          y:
            root.y -
            look.seat * 40 * height -
            Math.max(0, swing * side) * 0.36 * strength,
        };
        const knee = joint(
          hip,
          foot,
          rig.joints.legUpper * height,
          rig.joints.legLower * height,
          -side,
        );
        const trousers = leg === 1 ? lower : top;
        return (
          <g key={leg}>
            <path
              d={strip(hip, knee, 12 * height, 10 * height)}
              fill={trousers}
              stroke={elbowColor}
              strokeWidth="2"
            />
            <path
              d={strip(knee, foot, 10 * height, 6 * height)}
              fill={clothing === "drape" ? skin : trousers}
              stroke={elbowColor}
              strokeWidth="2"
            />
            <path
              d="m-8-4 14-1 13 5-1 4h-27z"
              transform={`translate(${foot.x} ${foot.y}) scale(${side * height} ${height})`}
              fill="#553744"
              stroke="#332831"
              strokeWidth="1.5"
            />
          </g>
        );
      })}
      <g
        transform={`translate(${root.x} ${root.y + look.breath}) scale(${side * Math.max(0.3, Math.abs(front)) * width * height} ${height})`}
      >
        <g transform={`rotate(${-stride * 20} -23 -138)`}>
          <path
            d="M-26-146l-14 15 2 40 11 13 13-4v-12l-8-34z"
            fill={skin}
            stroke={elbowColor}
            strokeWidth="2"
          />
          <path
            d="m-31-148-10 13 3 16 21-4-1-16z"
            fill={top}
            stroke={elbowColor}
            strokeWidth="1.5"
          />
        </g>
        <path
          d="M-28-145l15-12h28l19 16-7 43 3 25-21 7-32-7-7-29z"
          fill={top}
          stroke={elbowColor}
          strokeWidth="2.5"
        />
        <path
          d="m-28-143 10-10-2 50 6 29-9-1-8-29z"
          fill="#281e35"
          opacity=".29"
        />
        <path d="M-30-104q22 11 58-6l-1 17q-24 16-54 5Z" fill={lower} />
        {clothing === "drape" ? (
          <>
            <path
              d="M-27-103q24 9 52-6l8 53-12 12-27-2-19-13z"
              fill={lower}
              stroke={elbowColor}
              strokeWidth="2"
            />
            <path d="M-23-147l12-8 10 5 33 46-6 21-24-30z" fill={lower} />
            <path
              d="M-20-148l44 57m-46 20q24 10 51-4"
              fill="none"
              stroke="#f1c686"
              strokeWidth="2.8"
            />
          </>
        ) : (
          <path
            d="M-27-103q27 13 56-3l3 19-14 9h-39z"
            fill={lower}
            opacity={clothing === "tunic" ? 0.8 : 1}
          />
        )}
        {clothing === "workwear" && (
          <path d="M3-120h17v11l-8 4-9-4z" fill="#f5eccb" opacity=".65" />
        )}
        <path
          d="M-8-172h19l5 17-11 12-19-11z"
          fill={skin}
          stroke="#694755"
          strokeWidth="2"
        />
        {hair === "bun" && (
          <path d="M-27-214l-24 10-6 17 13 14 22-11z" fill={hairColor} />
        )}
        {hair === "braid" && (
          <path
            d="M-27-220q-22 18-18 43l-10 32 4 20 10-8 14-47z"
            fill={hairColor}
            stroke={elbowColor}
            strokeWidth="2"
          />
        )}
        <path d={mask} fill={skin} stroke={elbowColor} strokeWidth="2.5" />
        <path
          d="M-25-204l8-9 1 24 17 20 15 12-16-1-24-15-5-16z"
          fill="#a95249"
          opacity=".28"
        />
        <path
          d={
            hair === "crop"
              ? "M-33-209l9-17 17-5 27 2 14 14-18-1-14 6-18-2-4 22-9 1z"
              : hair === "waves"
                ? "M-32-207q1-17 16-17 11-9 25-2 13-6 24 11l-5 7-13-7-13 6-11-3-9 26-13-6z"
                : "M-33-210l14-17 24-6 22 8 10 12-18-7-20 10-12 11-6 19-12-8z"
          }
          fill={hairColor}
        />
        <path
          d="M-27-213q11-11 29-13m-9 6 15-4"
          stroke="#ffffff"
          opacity=".18"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M-18-192q-10-5-10 3q2 9 9 11"
          fill={skin}
          stroke="#8e5147"
          strokeWidth="2"
        />
        <path
          d={brow}
          fill="none"
          stroke={hairColor}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {[-2, 17].map((x) => (
          <g
            key={x}
            transform={`translate(${x} -197) scale(1 ${look.eyeOpen})`}
          >
            <path d="M-6 0q6-5 12 0-6 5-12 0Z" fill="#fff0d4" />
            <ellipse cx="2" cy="0" rx="2.2" ry="3.3" fill="#312432" />
            <path
              d="M-6 0q6-5 12 0"
              fill="none"
              stroke="#593745"
              strokeWidth="1.25"
            />
          </g>
        ))}
        <path
          d="M19-194l8 8-6 2M-4-184l-5 3"
          stroke="#9b584a"
          strokeWidth="2"
          fill="none"
        />
        <path
          d={mouth}
          fill={
            expression === "smile"
              ? "#ffedcd"
              : expression === "surprised"
                ? "#623b46"
                : "none"
          }
          stroke="#6a3c47"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        {accessory === "studs" && (
          <circle
            cx="-20"
            cy="-178"
            r="4"
            fill="#ffdc91"
            stroke="#895848"
            strokeWidth="1.4"
          />
        )}
        {accessory === "glasses" && (
          <path
            d="M-10-201h15v9h-15zm22 0h15v9H12zm-7 2h7m-22 1-10 2"
            stroke="#3a2c38"
            fill="none"
            strokeWidth="2"
          />
        )}
        {accessory === "scarf" && (
          <path
            d="M-16-159q11 9 31 0v9l-7 6 8 20-10 5-8-22-13-7z"
            fill="#edbd80"
          />
        )}
      </g>
      <path
        d={strip(shoulder, elbow, 9 * height, 7 * height)}
        fill={skin}
        stroke={elbowColor}
        strokeWidth="2"
      />
      <path
        d={strip(shoulder, sleeve, 11 * height, 10 * height)}
        fill={top}
        stroke={elbowColor}
        strokeWidth="1.6"
      />
      <path
        d={strip(elbow, hand, 7 * height, 5 * height)}
        fill={skin}
        stroke={elbowColor}
        strokeWidth="2"
      />
      <path
        d="m-6-6 8-3 6 6-2 8-7 3-6-6z"
        transform={`translate(${hand.x} ${hand.y}) scale(${side * height} ${height})`}
        fill={skin}
        stroke={elbowColor}
        strokeWidth="1.7"
      />
      {accessory === "studs" && (
        <path
          d={`M${hand.x - 8} ${hand.y - 3}l4 9`}
          stroke="#f3c585"
          strokeWidth="2.3"
        />
      )}
    </g>
  );
}
