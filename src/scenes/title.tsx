import { useContext } from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { defineScene } from "@/scene-kit/define-scene";
import { EditableText } from "@/scene-kit/editable-text";
import { field } from "@/scene-kit/fields";
import { PresenterContext, SceneContext, Stage, useEnter, useStage } from "@/scene-kit/stage";
import { usePalette } from "@/scene-kit/theme";
import { PRESENTER_ITEM, placePresenter } from "@/video/presenter-place";

function Title({ kicker, title, subtitle }: { kicker: string; title: string; subtitle: string }) {
  const palette = usePalette();
  const stage = useStage();
  const { unit, content } = stage;
  const scene = useContext(SceneContext);
  const presenter = useContext(PresenterContext);
  // On a wide video the presenter stands beside the words. On a tall one there is room below them.
  const person =
    stage.isWide && presenter && scene?.showPresenter
      ? placePresenter(stage, presenter, scene.styles[PRESENTER_ITEM])
      : null;
  const room = person ? person.width + 40 * unit : 0;
  const side = person && person.left + person.width / 2 < stage.width / 2 ? "paddingLeft" : "paddingRight";
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = title.split(/\s+/).filter(Boolean);
  const subtitleIn = useEnter(10 + words.length * 3);
  // Longer titles get smaller type so they always fit the box.
  const size = Math.min(150 * unit, ((content.width - room) * 2.5) / Math.max(12, title.length * 0.62));

  return (
    <Stage background={palette.sun} style={{ [side]: room }}>
      {kicker && (
        <EditableText item="kicker" style={{ fontSize: 40 * unit, fontWeight: 600, marginBottom: 28 * unit }}>
          {kicker}
        </EditableText>
      )}
      <EditableText
        item="title"
        style={{ fontSize: size, fontWeight: 800, lineHeight: 1.02, letterSpacing: "-0.03em" }}
      >
        {words.map((word, index) => {
          const enter = spring({ frame: frame - 4 - index * 3, fps, config: { damping: 16, stiffness: 140 } });
          return (
            <span
              key={index}
              style={{
                display: "inline-block",
                marginInlineEnd: "0.24em",
                opacity: enter,
                transform: `translateY(${interpolate(enter, [0, 1], [70 * unit, 0])}px)`,
              }}
            >
              {word}
            </span>
          );
        })}
      </EditableText>
      {subtitle && (
        <EditableText
          item="subtitle"
          style={{ fontSize: 46 * unit, fontWeight: 500, lineHeight: 1.25, marginTop: 36 * unit, opacity: subtitleIn }}
        >
          {subtitle}
        </EditableText>
      )}
    </Stage>
  );
}

export default defineScene({
  id: "title",
  name: "Big title",
  description: "One bold sentence. Good for openings and endings.",
  dimension: "2D",
  fields: {
    kicker: field.text({ label: "Small line above", default: "" }),
    title: field.text({ label: "Title", default: "How does it really work?" }),
    subtitle: field.text({ label: "Line below", default: "A short visual explainer" }),
  },
  Component: Title,
});
