import type { Point } from "@creatorflow/shared";
import type { prepareScene } from "./motion";

type ActorState = ReturnType<ReturnType<typeof prepareScene>>["actors"][number];

function segment(from: Point, to: Point, w: number) {
  const d = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const x = ((to.y - from.y) * w) / d;
  const y = ((from.x - to.x) * w) / d;
  return `M${from.x + x} ${from.y + y}L${to.x + x * 0.7} ${to.y + y * 0.7}L${to.x - x * 0.7} ${to.y - y * 0.7}L${from.x - x} ${from.y - y}Z`;
}

export function Human({ actor }: { actor: ActorState }) {
  const { root, stride, strength, fast, expression, shoulder, hand, rig } =
    actor;
  const c = rig.palette;
  const dx = hand.x - shoulder.x;
  const dy = hand.y - shoulder.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  const a =
    (rig.joints.armUpper ** 2 - rig.joints.armLower ** 2 + d * d) / (2 * d);
  const side = Math.sqrt(Math.max(0, rig.joints.armUpper ** 2 - a * a));
  const elbow = {
    x: shoulder.x + (dx * a - dy * side) / d,
    y: shoulder.y + (dy * a + dx * side) / d,
  };
  const steps = stride * (fast ? 31 : 24);
  const brow =
    expression === "surprised"
      ? "M-6-207l13-4m10 2 10 1"
      : expression === "concerned"
        ? "M-6-207l13 3m10-1 10-2"
        : "M-6-205l13-2m10 1 10 1";
  const mouth =
    expression === "smile"
      ? "M2-178q11 8 23-3q-5 13-15 11Z"
      : expression === "surprised"
        ? "M10-180q10-4 13 6q-5 7-11 3Z"
        : "M5-178q11 2 18-3";
  return (
    <g aria-label={`Human figure, ${expression}`}>
      <ellipse
        cx={root.x}
        cy={root.y + 6}
        rx="41"
        ry="9"
        fill="#332331"
        opacity=".26"
      />
      <g transform={`translate(${root.x} ${root.y})`}>
        {[
          { x: -12, angle: -steps, color: c.shadow },
          { x: 8, angle: steps, color: c.body },
        ].map(({ x, angle, color }) => (
          <g key={x} transform={`translate(${x} -77) rotate(${angle})`}>
            <path
              d="M-11 0H11L8 40H-10Z"
              fill={color}
              stroke={c.ink}
              strokeWidth="2"
            />
            <g
              transform={`translate(0 36) rotate(${Math.max(0, angle) * strength * 0.42})`}
            >
              <path d="M-10 0H9L8 30H-7Z" fill={color} />
              <path d="M-9 28H9L8 38H-8Z" fill={c.light} />
              <path
                d="M-8 36l15-3 13 5 2 4H-8Z"
                fill={c.shadow}
                stroke={c.ink}
                strokeWidth="2"
              />
              <path d="M-7 41h26" stroke={c.accent} strokeWidth="2" />
            </g>
          </g>
        ))}
        <g transform={`rotate(${-stride * 21} -23 -137)`}>
          <path
            d="M-27-141l-13 14 4 35 10 13 9-5-1-38Z"
            fill={c.metal}
            stroke={c.ink}
            strokeWidth="2"
          />
          <path d="M-34-140l11-8 8 19-21 7Z" fill={c.edge} />
        </g>
        <path
          d="M-28-142l16-13h29l17 16-6 35-7 30H-24l-7-22Z"
          fill={c.edge}
          stroke={c.ink}
          strokeWidth="2.7"
        />
        <path
          d="M-27-110q28 4 54-9l1 19 6 60-12 8-35-7-17-24Z"
          fill={c.body}
          stroke={c.ink}
          strokeWidth="2"
        />
        <path d="M-28-98q19 14 52 2l3 26q-31 18-51 2Z" fill={c.shadow} />
        <path d="M-24-146l12-9 9 5 34 43-5 27-10-3-9-27Z" fill={c.body} />
        <path
          d="M-21-148 24-93M-25-69q31 13 54-3"
          fill="none"
          stroke={c.accent}
          strokeWidth="2"
        />
        <path
          d="M-10-168l-3 19 12 12 16-10-4-22Z"
          fill={c.metal}
          stroke={c.ink}
          strokeWidth="2"
        />
        <polygon
          points="-32,-207 -54,-195 -47,-176 -31,-174 -21,-189"
          fill={c.ink}
        />
        <path
          d="M-32-212l13-13 24-3 23 7 10 22 7 12-10 6-2 17-14 10-19-4-20-14-10-17Z"
          fill={c.light}
          stroke={c.ink}
          strokeWidth="2.5"
        />
        <path
          d="M-31-212l13-16 22-3 25 7 7 12-17-5-22 6-9 8-3 19-13 2-6-13Z"
          fill={c.ink}
        />
        <path
          d="M-17-191q-11-6-11 5q3 11 10 10"
          fill={c.light}
          stroke={c.metal}
          strokeWidth="2"
        />
        <path
          d="M22-195l6 8-6 2M5-188l-6 5"
          fill="none"
          stroke={c.metal}
          strokeWidth="2"
        />
        <path d={brow} stroke={c.ink} strokeWidth="2.8" fill="none" />
        <path
          d="M-3-198q7-5 13 0m8-1q5-4 11 0"
          fill="none"
          stroke={c.ink}
          strokeWidth="2.3"
        />
        <ellipse
          cx="5"
          cy="-198"
          rx="1.8"
          ry={expression === "surprised" ? 3.3 : 2.3}
          fill={c.eye}
        />
        <ellipse
          cx="25"
          cy="-199"
          rx="1.5"
          ry={expression === "surprised" ? 3.3 : 2.3}
          fill={c.eye}
        />
        <path
          d={mouth}
          fill={expression === "smile" ? "#fff2d0" : "none"}
          stroke="#713c36"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="-20" cy="-178" r="3.8" fill={c.accent} />
      </g>
      <path
        d={segment(shoulder, elbow, 9)}
        fill={c.light}
        stroke={c.ink}
        strokeWidth="2"
      />
      <path
        d={segment(
          shoulder,
          { x: (shoulder.x + elbow.x) / 2, y: (shoulder.y + elbow.y) / 2 },
          11,
        )}
        fill={c.edge}
      />
      <path
        d={segment(elbow, hand, 7)}
        fill={c.light}
        stroke={c.ink}
        strokeWidth="2"
      />
      <path
        d="m-6-6 10-2 5 7-4 8-9-1-3-6Z"
        transform={`translate(${hand.x} ${hand.y})`}
        fill={c.light}
        stroke={c.ink}
        strokeWidth="1.8"
      />
      <path
        d={`M${hand.x - 9} ${hand.y - 3}l4 9`}
        stroke={c.accent}
        strokeWidth="2.2"
      />
    </g>
  );
}
