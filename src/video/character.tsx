import { useId } from "react";
import type { Presenter } from "@/core/project";
import { CLOSED_MOUTH, type Mouth } from "@/core/speech";

const INK = "#2a2230";

/** Drawn behind the head. */
function HairBack({ hair, hairColor }: Presenter) {
  if (hair === "long")
    return <path d="M58 118C54 50 186 50 182 118L190 206Q166 222 150 204H90Q74 222 50 206Z" fill={hairColor} />;
  if (hair === "curly")
    return [
      [64, 106, 24],
      [70, 78, 26],
      [94, 58, 27],
      [122, 50, 28],
      [149, 59, 27],
      [171, 80, 26],
      [177, 107, 23],
    ].map(([cx, cy, r]) => <circle key={cx} cx={cx} cy={cy} r={r} fill={hairColor} />);
  if (hair === "scarf")
    return <path d="M54 124C50 44 190 44 186 124C188 168 182 196 196 226H44C58 196 52 168 54 124Z" fill={hairColor} />;
  return null;
}

/** Drawn over the forehead. */
function HairFront({ hair, hairColor }: Presenter) {
  switch (hair) {
    case "short":
      return (
        <path
          d="M61 116C54 54 100 46 122 48C160 46 186 66 179 116C174 104 172 94 164 86C134 92 104 90 78 84C68 94 66 104 61 116Z"
          fill={hairColor}
        />
      );
    case "side":
      return (
        <path
          d="M61 118C50 60 96 40 132 44C172 46 186 78 179 118C174 104 172 96 160 90C130 92 104 84 92 70C88 88 68 96 61 118Z"
          fill={hairColor}
        />
      );
    case "curly":
      return [
        [78, 82, 17],
        [101, 74, 18],
        [126, 72, 18],
        [150, 78, 17],
        [167, 92, 13],
      ].map(([cx, cy, r]) => <circle key={cx} cx={cx} cy={cy} r={r} fill={hairColor} />);
    case "long":
      return (
        <path
          d="M60 124C54 58 98 48 120 50C146 48 186 58 180 124C172 100 146 88 120 68C98 90 68 98 60 124Z"
          fill={hairColor}
        />
      );
    case "scarf":
      return (
        <path
          fillRule="evenodd"
          d="M54 128C50 34 190 34 186 128C186 176 156 214 120 214C84 214 54 176 54 128ZM68 128C68 164 90 190 120 190C150 190 172 164 172 128C172 72 68 72 68 128Z"
          fill={hairColor}
        />
      );
    case "bald":
      return null;
  }
}

function FacialHair({ facialHair, hairColor }: Presenter) {
  if (facialHair === "none") return null;
  const mustache = (
    <path d="M94 151Q107 138 120 146Q133 138 146 151Q133 154 120 150Q107 154 94 151Z" fill={hairColor} />
  );
  if (facialHair === "mustache") return mustache;
  return (
    <g opacity={facialHair === "stubble" ? 0.28 : 1}>
      <path
        d="M62 126C64 146 74 148 88 146Q104 136 120 144Q136 136 152 146C166 148 176 146 178 126C182 168 154 194 120 194C86 194 58 168 62 126Z"
        fill={hairColor}
      />
    </g>
  );
}

function MouthShape({ mouth, line, id }: { mouth: Mouth; line: string; id: string }) {
  const half = 15 + mouth.wide * 9;
  const y = 159;
  const depth = mouth.open * 27;
  // One path for every shape. With the mouth closed it folds into a smiling line.
  const curve = (bottom: number) => `${120 + half * 0.55} ${bottom} ${120 - half * 0.55} ${bottom}`;
  const path = `M${120 - half} ${y}C${120 - half * 0.55} ${y + 9} ${120 + half * 0.55} ${y + 9} ${120 + half} ${y}C${curve(y + 9 + depth * 1.33)} ${120 - half} ${y}Z`;
  return (
    <>
      <clipPath id={id}>
        <path d={path} />
      </clipPath>
      <path d={path} fill="#6b1f2e" stroke={line} strokeWidth={4} strokeLinejoin="round" />
      <g clipPath={`url(#${id})`}>
        <rect x={90} y={y - 4} width={60} height={14} fill="#ffffff" />
        <ellipse cx={120} cy={y + 8 + depth} rx={half * 0.7} ry={7} fill="#e8697a" />
      </g>
    </>
  );
}

/** The cartoon person. It only draws what it is told, so it looks the same in every frame it is asked for. */
export function Character({
  presenter,
  background,
  ring,
  mouth = CLOSED_MOUTH,
  blink = 0,
  tilt = 0,
  lift = 0,
  brows = 0,
}: {
  presenter: Presenter;
  background: string;
  ring: string;
  mouth?: Mouth;
  /** 1 is eyes closed. */
  blink?: number;
  /** Degrees. */
  tilt?: number;
  lift?: number;
  /** 0 to 1, how far the eyebrows are up. */
  brows?: number;
}) {
  const id = useId();
  const { skin, shirt, glasses, hair, hairColor, facialHair } = presenter;
  const browColor = hair === "scarf" ? "#4a3428" : hairColor;
  return (
    <svg viewBox="0 0 240 270" style={{ display: "block", width: "100%", aspectRatio: "240 / 270" }} aria-hidden>
      {/* Round at the bottom and open at the top, so the head stands out of the circle. */}
      <clipPath id={`${id}-frame`}>
        <path d="M10 0H230V150A110 110 0 0 1 10 150Z" />
      </clipPath>
      <circle cx={120} cy={150} r={110} fill={background} />
      <g clipPath={`url(#${id}-frame)`}>
        <g transform={`translate(0 ${-lift}) rotate(${tilt} 120 200)`}>
          <HairBack {...presenter} />
        </g>
        <path d="M26 280C26 226 66 212 100 208H140C174 212 214 226 214 280Z" fill={shirt} />
        <path d="M98 176H142V208Q120 232 98 208Z" fill={skin} />
        <path d="M98 184H142V196Q120 212 98 196Z" fill="#000000" opacity={0.12} />
        <g transform={`translate(0 ${-lift}) rotate(${tilt} 120 200)`}>
          {hair !== "scarf" && (
            <>
              <circle cx={61} cy={128} r={12} fill={skin} />
              <circle cx={179} cy={128} r={12} fill={skin} />
            </>
          )}
          <path d="M62 116C62 40 178 40 178 116C180 166 152 194 120 194C88 194 60 166 62 116Z" fill={skin} />
          <FacialHair {...presenter} />
          <path
            d="M120 122Q128 136 118 138"
            fill="none"
            stroke="#000000"
            strokeOpacity={0.3}
            strokeWidth={4}
            strokeLinecap="round"
          />
          {[96, 144].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy={118} rx={7} ry={Math.max(1.2, 9 * (1 - blink))} fill={INK} />
              {blink < 0.5 && <circle cx={x + 2.5} cy={114.5} r={2.4} fill="#ffffff" />}
              <path
                d={`M${x - 13} ${98 - brows * 6}Q${x} ${88 - brows * 7} ${x + 13} ${98 - brows * 6}`}
                fill="none"
                stroke={browColor}
                strokeWidth={6}
                strokeLinecap="round"
              />
            </g>
          ))}
          <MouthShape mouth={mouth} line={facialHair === "beard" ? "#c9656f" : INK} id={`${id}-mouth`} />
          <HairFront {...presenter} />
          {glasses && (
            <g fill="#ffffff" fillOpacity={0.18} stroke={INK} strokeWidth={5}>
              <rect x={75} y={102} width={39} height={33} rx={12} />
              <rect x={126} y={102} width={39} height={33} rx={12} />
              <path d="M114 115Q120 111 126 115M75 113L64 110M165 113L176 110" fill="none" />
            </g>
          )}
        </g>
      </g>
      {/* Only the lower half, so it doesn't cross the face. */}
      <path d="M10 150A110 110 0 0 0 230 150" fill="none" stroke={ring} strokeWidth={9} strokeLinecap="round" />
    </svg>
  );
}
