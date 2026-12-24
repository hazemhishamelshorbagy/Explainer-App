import type { Layer } from "@/core/project";

export type ShapeLayer = Extract<Layer, { kind: "shape" }>;

const STROKE = 10;

/** Draws a shape in the current text color. Sizes are design pixels. */
export function Shape({ shape, width: w, height: h, filled }: Omit<ShapeLayer, "id" | "kind">) {
  const inset = STROKE / 2;
  const paint = {
    fill: filled ? "currentColor" : "none",
    stroke: "currentColor",
    strokeWidth: STROKE,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const;
  const head = Math.min(w * 0.4, h - STROKE, 90);
  const middle = h / 2;
  const tail = Math.min(h * 0.25, 60);
  const bodyHeight = h - tail - inset;
  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} style={{ display: "block", overflow: "visible" }}>
      {shape === "line" && <path d={`M${inset} ${middle}H${w - inset}`} {...paint} />}
      {shape === "arrow" && (
        <path
          d={`M${inset} ${middle}H${w - inset}M${w - inset - head / 2} ${middle - head / 2}L${w - inset} ${middle}L${w - inset - head / 2} ${middle + head / 2}`}
          {...paint}
          fill="none"
        />
      )}
      {shape === "rectangle" && (
        <rect x={inset} y={inset} width={w - STROKE} height={h - STROKE} rx={Math.min(24, w / 4, h / 4)} {...paint} />
      )}
      {shape === "circle" && <ellipse cx={w / 2} cy={middle} rx={w / 2 - inset} ry={h / 2 - inset} {...paint} />}
      {shape === "triangle" && <path d={`M${w / 2} ${inset}L${w - inset} ${h - inset}H${inset}Z`} {...paint} />}
      {shape === "bubble" && (
        <path
          d={`M${inset + 30} ${inset}H${w - inset - 30}Q${w - inset} ${inset} ${w - inset} ${inset + 30}V${bodyHeight - 30}Q${w - inset} ${bodyHeight} ${w - inset - 30} ${bodyHeight}H${w * 0.42}L${w * 0.2} ${h - inset}L${w * 0.24} ${bodyHeight}H${inset + 30}Q${inset} ${bodyHeight} ${inset} ${bodyHeight - 30}V${inset + 30}Q${inset} ${inset} ${inset + 30} ${inset}Z`}
          {...paint}
        />
      )}
    </svg>
  );
}
