import type { Point } from "@creatorflow/shared";

const strata = [
  {
    y: 355,
    color: "#3d6874",
    shape: "0,26 60,-24 125,22 187,-41 233,5 300,-32 383,26 449,-18 540,30",
  },
  {
    y: 416,
    color: "#33606a",
    shape: "0,15 64,29 140,-43 218,23 265,-3 334,35 440,-41 540,12",
  },
  {
    y: 477,
    color: "#2b515e",
    shape: "0,-5 67,-40 110,6 202,20 278,-30 355,4 429,-31 540,20",
  },
];

const terraceDetails = [
  [19, 739, 30],
  [110, 754, 63],
  [230, 734, 40],
  [305, 770, 24],
  [410, 734, 35],
  [478, 754, 45],
  [12, 825, 54],
  [116, 798, 23],
  [375, 824, 61],
  [467, 819, 60],
] as const;

export function Ridge({ lit }: { lit: boolean }) {
  return (
    <>
      <polygon
        points="394,153 413,157 429,171 429,194 412,211 387,216 368,202 361,181 373,163"
        fill="#ffd299"
      />
      <path
        d="M70 176h29m-14-14v28M290 229h12m-6-6v12M474 257h18m-9-9v18M157 266h18"
        stroke="#bbd3b9"
        opacity=".55"
        strokeWidth="2"
      />
      <path
        d="M0 302 121 295 193 301 102 306 0 306ZM302 273l73-5 129 4-63 4-139 2Z"
        fill="#accaab"
        opacity=".25"
      />
      {strata.map(({ y, color, shape }) => (
        <polygon
          key={y}
          points={`${shape} 540,240 0,240`}
          transform={`translate(0 ${y})`}
          fill={color}
        />
      ))}
      <polygon
        points="0,549 100,536 218,579 328,518 448,543 540,507 540,751 0,751"
        fill="#254653"
      />
      <polygon
        points="310,579 379,502 408,495 441,526 480,528 540,475 540,670 441,653"
        fill="#214451"
      />
      <polygon
        points="0,649 96,672 179,641 252,670 354,643 414,658 540,626 540,960 0,960"
        fill="#243d48"
      />
      <polygon
        points="0,710 146,702 237,709 323,694 457,700 540,682 540,789 436,807 285,791 178,797 14,783 0,790"
        fill="#547574"
      />
      <polygon
        points="0,729 161,727 241,719 338,724 458,717 540,706 540,752 418,778 285,770 153,771 0,765"
        fill="#698a80"
      />
      <polygon
        points="0,765 153,771 285,770 418,778 540,752 540,804 436,822 284,802 146,810 0,799"
        fill="#394e53"
      />
      {terraceDetails.map(([x, y, length]) => (
        <path
          key={x}
          d={`M${x} ${y}l${length} -5 -${length / 3} 6Z`}
          fill="#adc0a0"
          opacity=".36"
        />
      ))}
      <path
        d="M319 725v-63l-7-7 6-15 36-3 9 12-8 18v57Z"
        fill="#435e62"
        stroke="#263b47"
        strokeWidth="3"
      />
      <path d="m318 640 36-3 9 12-24 7-27-1Z" fill="#b4b99a" />
      <path
        d="m401 723 4-93 8-18 1-17 27-1 2 15 10 22 5 90Z"
        fill="#47626a"
        stroke="#233d4b"
        strokeWidth="3"
      />
      <path d="m434 610 7-16 2 15 10 22 5 90-18 4Z" fill="#344e59" />
      <path
        d="M405 641h48m-49 8h50m-50 57h51"
        stroke="#9db19e"
        opacity=".55"
        strokeWidth="3"
      />
      <path
        d="M408 606v-22l6-10m31 32v-22l-6-10"
        fill="none"
        stroke="#728e8e"
        strokeWidth="5"
      />
      <path d="M411 598h32l-5 7h-22Z" fill={lit ? "#ffdb81" : "#a0abaa"} />
      <circle cx="428" cy="661" r="4" fill={lit ? "#ffe5a6" : "#78928e"} />
    </>
  );
}

export function Prism({ position }: { position: Point }) {
  return (
    <g transform={`translate(${position.x} ${position.y})`}>
      <polygon
        points="-16,-1 -12,-21 1,-33 15,-23 18,-5 8,8 -8,8"
        fill="#f9d150"
        stroke="#233849"
        strokeWidth="2.5"
      />
      <polygon points="-12,-21 1,-33 6,-17 -16,-1" fill="#fff0a0" />
      <polygon points="6,-17 15,-23 18,-5 8,8" fill="#eeb945" />
      <path d="M1-28 6-17 2-7" fill="none" stroke="#fff8c9" strokeWidth="2" />
    </g>
  );
}

export function Signal({
  position,
  progress,
}: {
  position: Point;
  progress: number;
}) {
  const ray = (at: number) => Math.max(0, Math.min(1, (progress - at) * 3));
  return (
    <g
      transform={`translate(${position.x} ${position.y})`}
      aria-label="Beacon signal"
    >
      <path
        d="m-15 20-24-48 13-10 16 57m23 1 12-57 13 8-19 50Z"
        opacity={ray(0) * 0.14}
        fill="#ffe894"
      />
      <path
        d="M-13 12-24-3-24-20m36 32L23-3v-17M-8-37l8-12 8 12-8 12Z"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - progress}
        stroke="#ffe894"
        strokeWidth="2"
        fill="none"
      />
      {[0, 1, 2].map((step) => (
        <path
          key={step}
          transform={`translate(0 ${-63 - step * 15}) scale(${1 + step * 0.27})`}
          opacity={ray(0.18 + step * 0.2)}
          d="M-15 4 0-3l15 7"
          stroke="#ffe894"
          fill="none"
          strokeWidth="2"
        />
      ))}
    </g>
  );
}

export function Foreground() {
  return (
    <>
      <polygon
        points="0,835 28,822 59,852 66,908 156,960 0,960"
        fill="#233747"
      />
      <polygon
        points="540,823 505,840 470,896 421,922 398,960 540,960"
        fill="#233747"
      />
      <path
        d="M13 888l31-24 31 32-21 38-36-19ZM498 884l33-15 9 13v48l-42-7-16-15Z"
        fill="#3d5961"
      />
      <path
        d="M72 912v-23m0 18-19-12m19 7 16-13m391 52v-24m0 15-14-8m14 3 16-19"
        stroke="#8ca88e"
        strokeWidth="2"
        fill="none"
      />
    </>
  );
}
