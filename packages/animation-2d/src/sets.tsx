import { Courtyard, CourtyardForeground } from "./clay-art";
import { memo } from "react";

type SetKind =
  "interior" | "outdoors" | "archive" | "village" | "temple" | "demo";
const look: Record<
  SetKind,
  { sky: string; far: string; ground: string; light: string; shadow: string }
> = {
  interior: {
    sky: "#27363f",
    far: "#3e5556",
    ground: "#85655c",
    light: "#dfba7d",
    shadow: "#35414a",
  },
  outdoors: {
    sky: "#465e72",
    far: "#496e71",
    ground: "#648477",
    light: "#ebc08a",
    shadow: "#344c56",
  },
  archive: {
    sky: "#2d2b3d",
    far: "#534356",
    ground: "#7b625f",
    light: "#d5a774",
    shadow: "#3c3445",
  },
  village: {
    sky: "#bd825b",
    far: "#a76651",
    ground: "#a97856",
    light: "#f5c68c",
    shadow: "#65484a",
  },
  temple: {
    sky: "#45576c",
    far: "#49546a",
    ground: "#886f62",
    light: "#e6b781",
    shadow: "#414257",
  },
  demo: {
    sky: "#263a3a",
    far: "#486358",
    ground: "#647969",
    light: "#bfd391",
    shadow: "#344747",
  },
};

function Motif({
  kind,
  color,
  shade,
}: {
  kind: SetKind;
  color: string;
  shade: string;
}) {
  if (kind === "temple")
    return (
      <g>
        <path
          d="M121 611V455h67v-51h25v-43h26v-41h21v-40h18v-30h40v30h19v40h22v41h23v43h30v51h45v156Z"
          fill={color}
        />
        {[290, 330, 371, 413, 457, 489].map((y, i) => (
          <g key={y}>
            <path
              d={`M${264 - i * 24} ${y}h${74 + i * 45}v9H${264 - i * 24}Z`}
              fill={shade}
            />
            <path
              d={`M${275 - i * 14} ${y - 10}h${52 + i * 27}`}
              stroke="#ffeba5"
              strokeWidth="2"
              strokeDasharray="4 7"
              opacity=".62"
            />
          </g>
        ))}
        <path d="M272 606V527q23-34 46 0v79z" fill={shade} />
      </g>
    );
  if (kind === "village")
    return (
      <g>
        {[
          { x: 0, y: 468 },
          { x: 205, y: 419 },
          { x: 375, y: 485 },
        ].map(({ x, y }, i) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path d="M0 0l75-55 78 53v137H0Z" fill={color} />
            <path d="M-12 4l87-68 91 61-7 14-87-58-78 63z" fill={shade} />
            <path d="M59 132V36h34v96Zm-46-82h29v31H13Z" fill={shade} />
            <path d="M3 119h143" stroke="#f3c590" opacity={0.23 + i * 0.14} />
          </g>
        ))}
      </g>
    );
  if (kind === "outdoors")
    return (
      <g>
        <path
          d="M0 526l74-53 76 41 110-94 79 68 69-45 132 83v97H0z"
          fill={color}
        />
        <path
          d="M0 580l100-48 74 39 118-56 109 45 139-59v118H0Z"
          fill={shade}
        />
        {[59, 149, 425, 491].map((x, i) => (
          <path
            key={x}
            transform={`translate(${x} ${592 - (i % 2) * 30})`}
            d="M-4 0v-56l-17-17 7-17 22-7 19 16-4 21-18 13V0Z"
            fill={shade}
          />
        ))}
      </g>
    );
  if (kind === "archive")
    return (
      <g>
        <path
          d="M39 534q0-196 123-232 124 42 124 232v86H39zM307 550q0-157 97-190 98 27 98 190v59H307z"
          fill={color}
        />
        <path
          d="M73 582q0-152 89-199 88 47 88 199v32H73zm270 7q0-127 63-156 61 32 61 156v28H343z"
          fill={shade}
        />
        <path
          d="M21 596h509M62 548h210m68 0h134"
          stroke="#e7c7ae"
          strokeWidth="3"
          opacity=".25"
        />
      </g>
    );
  if (kind === "demo")
    return (
      <g>
        <path
          d="M76 280h369v300H76z"
          fill={color}
          stroke={shade}
          strokeWidth="8"
        />
        <path d="M107 322h302v226H107z" fill={shade} />
        <path
          d="M141 362h70m-70 25h48m86 44h105m-75 23h75"
          stroke="#c1dcb0"
          fill="none"
          opacity=".45"
          strokeWidth="4"
        />
        <path d="M271 621h194l-22 98H286z" fill={color} />
        <ellipse cx="367" cy="621" rx="97" ry="12" fill={shade} />
      </g>
    );
  return (
    <g>
      <path
        d="M39 275h195v291H39z"
        fill={color}
        stroke={shade}
        strokeWidth="8"
      />
      <path d="M60 291h152v230H60z" fill="#d2b280" opacity=".72" />
      <path d="M124 289v236M52 409h166" stroke={shade} strokeWidth="7" />
      <path
        d="M300 363h198v257H300zm-10 52h215m-215 60h215m-215 60h215"
        fill="none"
        stroke={shade}
        strokeWidth="9"
      />
      {[318, 371, 455].map((x, i) => (
        <path
          key={x}
          transform={`translate(${x} ${463 + (i % 2) * 59})`}
          d="M0 0h20v-26l-8-15-14 9z"
          fill={color}
        />
      ))}
    </g>
  );
}

export function setFor(kind: SetKind) {
  const palette = look[kind];
  const Background = memo(function Set() {
    return (
      <>
        <path d="M0 0h540v960H0z" fill={palette.sky} />
        <path d="M0 335l154-70 386 63v302H0z" fill={palette.far} />
        <path d="M0 576l218 22 322-33v395H0z" fill={palette.ground} />
        <Motif kind={kind} color={palette.light} shade={palette.shadow} />
        <path
          d="M0 682l145-13 206 9 189-36v52l-152 27-388-14z"
          fill={palette.light}
          opacity=".2"
        />
        <path
          d="M0 750l143-18 397-17v245H0z"
          fill={palette.shadow}
          opacity=".42"
        />
        {kind === "interior" && (
          <path
            d="M220 661l92-4 9 9-11 8-7 27h-8l-2-26h-55l-6 27h-8l2-29-13-4z"
            fill="#8c5651"
            stroke="#413841"
            strokeWidth="2"
          />
        )}
        <path
          d="m20 219 118-19m180-78 178-25M34 837l168-17m90-11 111 12"
          fill="none"
          stroke={palette.light}
          strokeWidth="2"
          opacity=".28"
        />
      </>
    );
  });
  const Foreground = memo(function NearPlane() {
    return (
      <>
        <path
          d="M0 851l50-36 35 43 63 102H0zm540-59-37 47-18 67-71 54h126z"
          fill={palette.shadow}
        />
        <path
          d="M14 891l37-38 21 30 39 77H24zm474 69 35-87 17-16v103z"
          fill={palette.far}
        />
      </>
    );
  });
  return { Background, Foreground };
}

export const CinematicCourtyard = memo(function CinematicCourtyard() {
  return (
    <>
      <Courtyard />
      <path
        d="M0 219l238-68 216 221-46 236-140 183L0 737z"
        fill="#314358"
        opacity=".21"
      />
      <path
        d="M326 0h128L262 672l-109 58-57-25z"
        fill="#ffcf83"
        opacity=".12"
      />
      <path
        d="M0 742q167-46 326-46 97 19 214-31v38q-175 63-272 37L0 803z"
        fill="#34374b"
        opacity=".27"
      />
      <path
        d="M302 640l80-5 45 14-103 11-34-9z"
        fill="#d09b6a"
        stroke="#694746"
        strokeWidth="2.5"
      />
      <path
        d="M310 647l42-4m14 4 37-2"
        stroke="#f4bd86"
        strokeWidth="1.3"
        opacity=".6"
      />
      <path
        d="M270 714l118-27 93 18-80 24-83 3z"
        fill="#422d37"
        opacity=".36"
      />
      <path
        d="M35 593l58-13m292-118 46 19m-404 283 64-12m327 33 81-24"
        stroke="#ffca8c"
        strokeWidth="2"
        opacity=".4"
      />
    </>
  );
});
export const CinematicFront = memo(function CinematicFront() {
  return (
    <>
      <CourtyardForeground />
      <path
        d="M0 815q35 21 58 60l-58-15zm540 1q-40 25-61 58l61-21z"
        fill="#272b3b"
        opacity=".54"
      />
    </>
  );
});
