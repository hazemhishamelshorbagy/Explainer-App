import { Bell, Check, Heart, MousePointer2, Plus, UserPlus } from "lucide-react";
import { useContext } from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { defineScene } from "@/scene-kit/define-scene";
import { EditableText } from "@/scene-kit/editable-text";
import { field } from "@/scene-kit/fields";
import { PresenterContext, SceneContext, Stage, useEnter, useStage } from "@/scene-kit/stage";
import { usePalette } from "@/scene-kit/theme";
import { PRESENTER_ITEM, placePresenter } from "@/video/presenter-place";

/** Height of the picture at the top when there is no presenter to stand there. */
const PICTURE = 340;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

interface FollowProps {
  title: string;
  subtitle: string;
  name: string;
  button: string;
  done: string;
}

function Follow({ title, subtitle, name, button, done }: FollowProps) {
  const palette = usePalette();
  const stage = useStage();
  const { unit, content } = stage;
  const scene = useContext(SceneContext);
  const someone = useContext(PresenterContext);
  const presenter = scene?.showPresenter ? someone : null;
  // FOLLOW_PRESENTER in core/templates.ts puts the presenter exactly in this space.
  const top = presenter ? placePresenter(stage, presenter, scene?.styles[PRESENTER_ITEM]).height / unit : PICTURE;
  // The words fill what is left under the presenter: larger on tall videos, smaller on wide ones.
  const room = content.height / unit - top;
  const size = unit * Math.min(1.35, Math.max(0.55, room / (name ? 440 : 370)));
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const titleIn = useEnter(6);
  const subtitleIn = useEnter(14);
  const buttonIn = useEnter(20);
  const press = durationInFrames * 0.5;
  const isDone = frame >= press;
  const squeeze = interpolate(frame, [press - 5, press, press + 7], [1, 0.92, 1], clamp);
  const party = spring({ frame: frame - press, fps, config: { damping: 12, stiffness: 130 } });
  const pointer = interpolate(frame, [press - 28, press - 6], [1, 0], clamp);
  const [Icon, label] = isDone ? [Check, done] : [Plus, button];
  const friends = [
    { Friend: Heart, color: palette.coral, x: -260, y: -60, turn: -14 },
    { Friend: Bell, color: palette.blue, x: 260, y: -60, turn: 14 },
  ];

  return (
    <Stage background={palette.sun} style={{ alignItems: "center", textAlign: "center", justifyContent: "flex-start" }}>
      <div style={{ position: "relative", flex: "none", width: top * unit, height: top * unit }}>
        {!presenter && (
          <div
            style={{
              position: "absolute",
              inset: 30 * unit,
              borderRadius: "50%",
              display: "grid",
              placeItems: "center",
              background: palette.white,
              transform: `scale(${titleIn})`,
            }}
          >
            <UserPlus size={130 * unit} strokeWidth={2} />
          </div>
        )}
        {friends.map(({ Friend, color, x, y, turn }, index) => (
          <div
            key={index}
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: 104 * unit,
              height: 104 * unit,
              margin: -52 * unit,
              borderRadius: "50%",
              display: "grid",
              placeItems: "center",
              background: palette.white,
              transform: `translate(${x * party * unit}px, ${(y + Math.sin(frame / 14 + index * 2) * 10) * party * unit}px) rotate(${turn}deg) scale(${party})`,
            }}
          >
            <Friend size={54 * unit} color={color} fill={color} />
          </div>
        ))}
      </div>
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <EditableText
          item="title"
          style={{ fontSize: 96 * size, fontWeight: 800, lineHeight: 1.15, marginTop: 18 * size, opacity: titleIn }}
        >
          {title}
        </EditableText>
        {subtitle && (
          <EditableText
            item="subtitle"
            style={{ fontSize: 42 * size, fontWeight: 500, lineHeight: 1.3, marginTop: 10 * size, opacity: subtitleIn }}
          >
            {subtitle}
          </EditableText>
        )}
        <div style={{ position: "relative", marginTop: 30 * size, transform: `scale(${buttonIn * squeeze})` }}>
          <div
            dir="auto"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16 * size,
              padding: `${20 * size}px ${52 * size}px`,
              borderRadius: 999,
              fontSize: 50 * size,
              fontWeight: 700,
              lineHeight: 1.2,
              color: isDone ? "#ffffff" : palette.white,
              background: isDone ? "#1f9d6f" : palette.ink,
            }}
          >
            <Icon size={50 * size} strokeWidth={3.5} />
            <EditableText item={isDone ? "done" : "button"}>{label}</EditableText>
          </div>
          <MousePointer2
            size={84 * size}
            fill={palette.white}
            style={{
              position: "absolute",
              right: 10 * size,
              top: 62 * size,
              opacity: interpolate(frame, [press - 28, press - 20, press + 14, press + 24], [0, 1, 1, 0], clamp),
              transform: `translate(${pointer * 220 * size}px, ${pointer * 160 * size}px)`,
            }}
          />
        </div>
        {name && (
          <EditableText item="name" style={{ fontSize: 40 * size, fontWeight: 700, marginTop: 22 * size }}>
            {name}
          </EditableText>
        )}
      </div>
    </Stage>
  );
}

export default defineScene({
  id: "follow",
  name: "Follow us",
  description: "The last scene. A button gets tapped, and there is room for the presenter above it.",
  dimension: "2D",
  fields: {
    title: field.text({ label: "Title", default: "Follow us" }),
    subtitle: field.text({ label: "Line below", default: "One tech idea at a time, in plain words" }),
    name: field.text({ label: "Your page's name", default: "" }),
    button: field.text({ label: "Button", default: "Follow" }),
    done: field.text({ label: "Button after the tap", default: "Following" }),
  },
  Component: Follow,
});
