import { Check, X } from "lucide-react";
import { useCurrentFrame, useVideoConfig, spring } from "remotion";
import { defineScene } from "@/scene-kit/define-scene";
import { textDirection } from "@/scene-kit/direction";
import { EditableText } from "@/scene-kit/editable-text";
import { field } from "@/scene-kit/fields";
import { Stage, useStage } from "@/scene-kit/stage";
import { usePalette } from "@/scene-kit/theme";

function Side({ title, points, good, startAt }: { title: string; points: string[]; good: boolean; startAt: number }) {
  const palette = usePalette();
  const { unit } = useStage();
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const start = startAt * durationInFrames;
  const enterAt = (delay: number) =>
    spring({ frame: frame - start - delay, fps, config: { damping: 18, stiffness: 130 } });
  const enter = enterAt(0);
  const Icon = good ? Check : X;
  return (
    <div
      dir={textDirection(title)}
      style={{
        flex: 1,
        background: palette.white,
        borderRadius: 32 * unit,
        padding: 44 * unit,
        opacity: enter,
        transform: `translateY(${(1 - enter) * 80 * unit}px)`,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 22 * unit,
          fontSize: 52 * unit,
          fontWeight: 800,
          lineHeight: 1.1,
        }}
      >
        <span
          style={{
            flex: "none",
            width: 72 * unit,
            height: 72 * unit,
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            color: palette.white,
            background: good ? palette.success : palette.error,
          }}
        >
          <Icon size={44 * unit} strokeWidth={3} />
        </span>
        <EditableText item={good ? "rightTitle" : "wrongTitle"}>{title}</EditableText>
      </div>
      {points.map(
        (point, index) =>
          point.trim() && (
            <EditableText
              key={index}
              item={`${good ? "rightPoints" : "wrongPoints"}.${index}`}
              style={{
                fontSize: 38 * unit,
                fontWeight: 500,
                lineHeight: 1.3,
                marginTop: 22 * unit,
                opacity: enterAt(8 + index * 7),
              }}
            >
              {point}
            </EditableText>
          ),
      )}
    </div>
  );
}

function Comparison(props: { wrongTitle: string; wrongPoints: string[]; rightTitle: string; rightPoints: string[] }) {
  const palette = usePalette();
  const { unit, isWide } = useStage();
  return (
    <Stage background={palette.ground}>
      <div style={{ display: "flex", flexDirection: isWide ? "row" : "column", gap: 32 * unit }}>
        <Side title={props.wrongTitle} points={props.wrongPoints} good={false} startAt={0.04} />
        <Side title={props.rightTitle} points={props.rightPoints} good startAt={0.42} />
      </div>
    </Stage>
  );
}

export default defineScene({
  id: "comparison",
  name: "Right vs wrong",
  description: "The mistake first, then the better way.",
  dimension: "2D",
  fields: {
    wrongTitle: field.text({ label: "Wrong: title", default: "Hope for one tap" }),
    wrongPoints: field.lines({
      label: "Wrong: points",
      hint: "One per line",
      default: ["Disable the button and pray", "A retry charges the card again"],
    }),
    rightTitle: field.text({ label: "Right: title", default: "Make retries safe" }),
    rightPoints: field.lines({
      label: "Right: points",
      hint: "One per line",
      default: ["Send a unique key every time", "The same key gets the same answer"],
    }),
  },
  Component: Comparison,
});
