import { useId, type ReactNode } from "react";
import type { Presenter } from "@/core/project";
import { CLOSED_MOUTH, type Mouth } from "@/core/speech";
import { RESTING, type Expression } from "./acting";

const INK = "#2a2230";

const FACE_SHAPES: Record<Presenter["face"], string> = {
  oval: "M62 116C62 40 178 40 178 116C180 166 152 194 120 194C88 194 60 166 62 116Z",
  full: "M63 108C63 40 177 40 177 108C179 138 176 160 168 176C159 192 140 203 120 203C100 203 81 192 72 176C64 160 61 138 63 108Z",
};

/** Small uneven bumps along the outline of wavy hair: x, y and radius. */
const WAVES = Array.from({ length: 31 }, (_, index) => {
  const angle = Math.PI * (0.94 + (index / 30) * 1.12);
  const radius = [4.6, 3.4, 5.2, 3.8][index % 4];
  // Rounded so that the server and the browser draw exactly the same numbers.
  return [120 + 58 * Math.cos(angle), 92 + 48 * Math.sin(angle), radius].map((value) => Math.round(value * 10) / 10);
});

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
    case "waves":
      return (
        <>
          {WAVES.map(([cx, cy, r]) => (
            <circle key={`${cx} ${cy}`} cx={cx} cy={cy} r={r} fill={hairColor} />
          ))}
          <path
            d="M60 124C56 104 56 80 68 64C82 44 104 41 120 41C138 41 160 45 172 64C184 80 184 104 180 124L175 118C176 104 174 95 168 88C163 80 154 78 146 76C130 73 110 73 95 76C86 78 77 80 72 88C66 95 64 104 65 118Z"
            fill={hairColor}
          />
          <path
            d="M70 78q4-6 9-2M82 70q4-6 10-1M96 73q5-6 10-1M110 68q5-6 10 0M124 73q5-6 10-1M138 69q5-5 10 1M152 75q5-5 9 1M76 64q5-6 10-2M90 58q5-6 10-1M105 56q5-6 10-1M120 57q5-6 10 0M135 57q5-5 10 1M149 62q5-4 9 2M163 72q5-2 6 4"
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.13}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        </>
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

const BEARD_STRENGTH = { shadow: 0.1, stubble: 0.28, beard: 1 };

/** Drawn a little too large, because the face cuts it to its own shape. */
function FacialHair({ facialHair, hairColor }: Presenter) {
  if (facialHair === "none") return null;
  if (facialHair === "mustache")
    return <path d="M94 153Q107 140 120 148Q133 140 146 153Q133 156 120 152Q107 156 94 153Z" fill={hairColor} />;
  return (
    <path
      d={
        facialHair === "shadow"
          ? "M58 142C66 164 78 166 90 160Q104 150 120 153Q136 150 150 160C162 166 174 164 182 142V204H58Z"
          : "M56 126C62 148 74 150 88 149Q104 143 120 149Q136 143 152 149C166 150 178 148 184 126V204H56Z"
      }
      fill={hairColor}
      opacity={BEARD_STRENGTH[facialHair]}
    />
  );
}

function Eye({ x, expression }: { x: number; expression: Expression }) {
  const { blink, eyes, lookX, lookY } = expression;
  const open = Math.max(0.08, (1 - blink) * (1 + eyes * 0.22));
  return (
    <g transform={`translate(${x} 121) scale(0.9)`}>
      <g transform={`scale(1 ${open})`}>
        <path d="M-12 1C-7-9 7-9 12 1C7 8-7 8-12 1Z" fill="#ffffff" />
        <g transform={`translate(${lookX * 3} ${lookY * 1.5})`}>
          <circle cy={-0.5} r={6.4} fill="#3a2419" />
          <circle cy={-0.5} r={3.4} fill="#120c0a" />
          <circle cx={2.4} cy={-3} r={1.9} fill="#ffffff" />
        </g>
      </g>
      <path
        d={`M-13 1C-7 ${1 - 11 * open} 7 ${1 - 11 * open} 13 1`}
        fill="none"
        stroke={INK}
        strokeWidth={3.4}
        strokeLinecap="round"
      />
    </g>
  );
}

function Brows({ kind, color, expression }: { kind: Presenter["brows"]; color: string; expression: Expression }) {
  const { brows, oneBrow, innerBrows } = expression;
  return [1, -1].map((side) => (
    <g
      key={side}
      transform={`translate(120 ${-6 * (brows + Math.max(0, oneBrow * side))}) scale(${side} 1) rotate(${innerBrows * 12} 26 104)`}
    >
      {kind === "thick" ? (
        <path
          d="M9 106C16 100 30 97 41 104C46 108 48 114 46 114C36 107 24 106 13 112C8 114 5 109 9 106Z"
          fill={color}
        />
      ) : (
        <path d="M12 104Q25 95 38 103" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" />
      )}
    </g>
  ));
}

function Nose({ kind }: { kind: Presenter["nose"] }) {
  if (kind === "small")
    return (
      <path
        d="M120 126Q128 139 118 141"
        fill="none"
        stroke="#000000"
        strokeOpacity={0.3}
        strokeWidth={4}
        strokeLinecap="round"
      />
    );
  return (
    <>
      <path
        d="M113 116C113 130 105 134 103 141C102 150 110 151 114 149Q120 154 126 149C130 151 138 150 137 141C135 134 127 130 127 116Z"
        fill="#000000"
        opacity={0.07}
      />
      <path
        d="M103 141C102 148 108 150 112 147M128 147C132 150 138 148 137 141M114 149Q120 153 126 149"
        fill="none"
        stroke="#000000"
        strokeOpacity={0.26}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M116 120C115 130 114 136 116 141"
        fill="none"
        stroke="#ffffff"
        strokeOpacity={0.16}
        strokeWidth={5}
        strokeLinecap="round"
      />
    </>
  );
}

/** Drawn over the neck, unlike the rest of the outfit. */
function Collar({ shirt }: Presenter) {
  return (
    <path
      d="M88 197L120 233L103 246L82 209ZM152 197L120 233L137 246L158 209Z"
      fill={shirt}
      stroke="#000000"
      strokeOpacity={0.2}
      strokeWidth={2}
      strokeLinejoin="round"
    />
  );
}

const BODY = "M22 280C22 226 62 214 98 206H142C178 214 218 226 218 280Z";

function Outfit({ outfit, shirt, jacket }: Presenter) {
  if (outfit === "tshirt") return <path d={BODY} fill={shirt} />;
  const mirrored = (draw: ReactNode) => [
    <g key="left">{draw}</g>,
    <g key="right" transform="translate(240 0) scale(-1 1)">
      {draw}
    </g>,
  ];
  if (outfit === "hoodie")
    return (
      <>
        <path d="M66 236C62 190 178 190 174 236Z" fill={jacket} />
        <path d="M66 236C62 190 178 190 174 236Z" fill="#000000" opacity={0.25} />
        <path d={BODY} fill={jacket} />
        <path d="M92 208L112 280H128L148 208Z" fill={shirt} />
        {mirrored(
          <>
            <path
              d="M94 202C74 208 68 220 74 236C88 244 100 262 108 280L112 280C108 250 100 226 94 202Z"
              fill="#000000"
              opacity={0.16}
            />
            <path d="M88 234V258" stroke="#f3eadb" strokeWidth={4} strokeLinecap="round" />
          </>,
        )}
      </>
    );
  return (
    <>
      <path d={BODY} fill={jacket} />
      <path d="M90 206L108 280H132L150 206Z" fill={shirt} />
      <path d="M120 226V280" stroke="#000000" strokeOpacity={0.15} strokeWidth={2.5} />
      {mirrored(
        <path
          d="M89 206L111 280H92L68 240L80 233L70 224Z"
          fill={jacket}
          stroke="#000000"
          strokeOpacity={0.28}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />,
      )}
    </>
  );
}

function MouthShape({ mouth, smile, lips, id }: { mouth: Mouth; smile: number; lips: string; id: string }) {
  const half = 17 + mouth.wide * 9 + smile * 3;
  const y = 162 - smile * 4;
  const bow = 9 + smile * 7;
  const depth = mouth.open * 27;
  // One path for every shape. With the mouth closed it folds into a smiling line.
  const curve = (bottom: number) => `${120 + half * 0.55} ${bottom} ${120 - half * 0.55} ${bottom}`;
  const path = `M${120 - half} ${y}C${120 - half * 0.55} ${y + bow} ${120 + half * 0.55} ${y + bow} ${120 + half} ${y}C${curve(y + bow + depth * 1.33)} ${120 - half} ${y}Z`;
  return (
    <>
      <clipPath id={id}>
        <path d={path} />
      </clipPath>
      <path d={path} fill="none" stroke={lips} strokeWidth={7} strokeLinejoin="round" />
      <path d={path} fill="#6b1f2e" stroke="#6b2a2a" strokeWidth={2.4} strokeLinejoin="round" />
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
  expression = RESTING,
}: {
  presenter: Presenter;
  background: string;
  ring: string;
  mouth?: Mouth;
  expression?: Expression;
}) {
  const id = useId();
  const { tilt, lift, turn, nod } = expression;
  const { skin, face, brows: browKind, nose, glasses, hair, hairColor, facialHair } = presenter;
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
        <Outfit {...presenter} />
        <path d={face === "full" ? "M87 172H153V206Q120 240 87 206Z" : "M94 172H146V204Q120 236 94 204Z"} fill={skin} />
        <path
          d={face === "full" ? "M87 180H153V200Q120 226 87 200Z" : "M94 180H146V194Q120 218 94 194Z"}
          fill="#000000"
          opacity={0.16}
        />
        {presenter.outfit === "blazer" && <Collar {...presenter} />}
        <g transform={`translate(0 ${-lift}) rotate(${tilt} 120 200)`}>
          {hair !== "scarf" &&
            [61, 179].map((x) => (
              <g key={x}>
                <ellipse cx={x} cy={128} rx={10} ry={15} fill={skin} />
                <ellipse cx={x} cy={129} rx={5} ry={9} fill="#000000" opacity={0.14} />
              </g>
            ))}
          <clipPath id={`${id}-face`}>
            <path d={FACE_SHAPES[face]} />
          </clipPath>
          <path d={FACE_SHAPES[face]} fill={skin} />
          <g clipPath={`url(#${id}-face)`}>
            <path d="M168 60C176 120 172 176 118 200H200V60Z" fill="#000000" opacity={0.05} />
            <FacialHair {...presenter} />
          </g>
          <g transform={`translate(${turn * 4} ${nod * 3})`}>
            <Nose kind={nose} />
            <Eye x={96} expression={expression} />
            <Eye x={144} expression={expression} />
            <Brows kind={browKind} color={browColor} expression={expression} />
            <MouthShape
              mouth={mouth}
              smile={expression.smile}
              lips={facialHair === "beard" ? "#c9757a" : "#b06a5a"}
              id={`${id}-mouth`}
            />
          </g>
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
