import { Bell, Play } from "lucide-react";
import { interpolate, useCurrentFrame } from "remotion";
import { defineScene } from "@/scene-kit/define-scene";
import { textDirection } from "@/scene-kit/direction";
import { EditableText } from "@/scene-kit/editable-text";
import { field } from "@/scene-kit/fields";
import { Stage, useEnter, useStage } from "@/scene-kit/stage";
import { usePalette } from "@/scene-kit/theme";
import { usePresenterRoom } from "@/video/presenter-room";

interface EndScreenProps {
  title: string;
  subtitle: string;
  subscribe: string;
}

/** YouTube puts a real video and a real Subscribe button over the two shapes this draws. */
function EndScreen({ title, subtitle, subscribe }: EndScreenProps) {
  const palette = usePalette();
  const { unit, content, isWide } = useStage();
  const { person, isOnLeft, beside, left, right } = usePresenterRoom();
  const isRtl = textDirection(title) === "rtl";
  const gap = (isWide ? 48 : 24) * unit;
  const words = Math.min(230 * unit, content.height * (isWide ? 0.32 : 0.22));
  const below = content.height - words;
  const label = 70 * unit;
  // On a tall video the video comes first, with the circle and the presenter under it. When that
  // would make it small, the presenter stands beside it instead.
  const underneath = Math.max(person?.height ?? 0, 200 * unit) + gap;
  const videoWidth = isWide
    ? Math.min(content.width - left - right - 220 * unit - gap, (below * 16) / 9)
    : Math.max(
        Math.min(content.width, ((below - underneath) * 16) / 9),
        Math.min(content.width - beside, ((below - 220 * unit) * 16) / 9),
      );
  const circle = isWide ? 220 * unit : Math.min(250 * unit, below - (videoWidth * 9) / 16 - gap - label);
  const titleSize = Math.min(88 * unit, (content.width - left - right) / Math.max(1, title.length * 0.56));
  const frame = useCurrentFrame();
  const titleIn = useEnter(4);
  const videoIn = useEnter(12);
  const circleIn = useEnter(20);
  const breathe = 1 + Math.sin(frame / 12) * 0.025;

  return (
    <Stage
      background={palette.sun}
      style={{
        justifyContent: "flex-start",
        paddingLeft: left,
        paddingRight: right,
        textAlign: isRtl ? "right" : "left",
      }}
    >
      <div style={{ height: words, flex: "none", display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <EditableText item="title" style={{ fontSize: titleSize, fontWeight: 800, lineHeight: 1.1, opacity: titleIn }}>
          {title}
        </EditableText>
        {subtitle && (
          <EditableText
            item="subtitle"
            style={{ fontSize: 40 * unit, fontWeight: 500, lineHeight: 1.3, marginTop: 10 * unit, opacity: titleIn }}
          >
            {subtitle}
          </EditableText>
        )}
      </div>
      <div
        style={{
          display: "flex",
          gap,
          alignItems: isWide ? "center" : isOnLeft ? "flex-end" : "flex-start",
          flexDirection: isWide ? (isRtl ? "row-reverse" : "row") : "column",
        }}
      >
        <div
          style={{
            width: videoWidth,
            aspectRatio: "16 / 9",
            flex: "none",
            display: "grid",
            placeItems: "center",
            borderRadius: 28 * unit,
            background: palette.white,
            border: `${8 * unit}px solid ${palette.ink}`,
            opacity: videoIn,
            transform: `translateY(${interpolate(videoIn, [0, 1], [50 * unit, 0])}px)`,
          }}
        >
          <Play size={130 * unit} color={palette.ink} fill={palette.ink} />
        </div>
        <div style={{ width: circle, flex: "none", textAlign: "center", transform: `scale(${circleIn})` }}>
          <div
            style={{
              width: circle,
              height: circle,
              display: "grid",
              placeItems: "center",
              borderRadius: "50%",
              background: palette.coral,
              transform: `scale(${breathe})`,
            }}
          >
            <Bell size={circle * 0.42} color={palette.white} fill={palette.white} />
          </div>
          {subscribe && (
            <EditableText item="subscribe" style={{ fontSize: 42 * unit, fontWeight: 700, marginTop: 14 * unit }}>
              {subscribe}
            </EditableText>
          )}
        </div>
      </div>
    </Stage>
  );
}

export default defineScene({
  id: "end-screen",
  name: "YouTube end screen",
  description: "The last scene. It leaves room for the next video and the Subscribe button that YouTube adds.",
  dimension: "2D",
  fields: {
    title: field.text({ label: "Title", default: "Watch this next" }),
    subtitle: field.text({ label: "Line below", default: "One idea at a time, in plain words" }),
    subscribe: field.text({ label: "Under the circle", default: "Subscribe" }),
  },
  Component: EndScreen,
});
