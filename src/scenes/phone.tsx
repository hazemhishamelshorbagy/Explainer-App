import { AbsoluteFill, useCurrentFrame } from "remotion";
import { defineScene } from "@/scene-kit/define-scene";
import { field, type ValuesOf } from "@/scene-kit/fields";
import { useBackground, useStage } from "@/scene-kit/stage";
import { fonts, usePalette } from "@/scene-kit/theme";
import { ICONS } from "@/video/icons";
import { PhoneFrame } from "./phone/frame";
import { Chat, Feed, Notifications, Profile, Settings, Shop } from "./phone/screens";

const SCREENS = {
  notifications: Notifications,
  profile: Profile,
  shop: Shop,
  feed: Feed,
  chat: Chat,
  settings: Settings,
};

/** The start of a line that is not shown: an icon, who is talking, or where a switch goes. */
const PREFIX = new RegExp(`^\\s*(?:${[...Object.keys(ICONS), "me", "them", "on", "off"].join("|")})\\s*:\\s*`, "i");

const fields = {
  screen: field.select({
    label: "What the phone shows",
    options: {
      notifications: "Locked, with notifications",
      profile: "A profile page",
      shop: "An app being built",
      feed: "Posts",
      chat: "A chat",
      settings: "Switches",
    },
    default: "notifications",
  }),
  title: field.text({ label: "Title, or the time on a locked phone", default: "9:41" }),
  subtitle: field.text({ label: "Line below", default: "Monday, 4 January" }),
  lines: field.lines({
    label: "Lines",
    prefix: PREFIX,
    hint: "One per line. Start with an icon, like cart: or bank:. In a chat start with me: or them:. For switches start with on: or off:.",
    default: ["card: You paid $25", "check: Done in 2 seconds", "message: You have a new message"],
  }),
  button: field.text({ label: "Button or sticker", default: "" }),
  done: field.text({ label: "Button after it's pressed", default: "Following" }),
};

function Phone({ screen, ...props }: ValuesOf<typeof fields>) {
  const palette = usePalette();
  const { unit, width, height } = useStage();
  const frame = useCurrentFrame();
  const background = useBackground(palette.lilac);
  const Screen = SCREENS[screen];
  const isDark = screen === "notifications";
  return (
    <AbsoluteFill style={{ background, color: palette.ink, fontFamily: fonts.display }}>
      {[
        { x: 0.04, y: 0.2, size: 420 },
        { x: 0.98, y: 0.55, size: 620 },
        { x: 0.12, y: 0.95, size: 360 },
      ].map(({ x, y, size }, index) => (
        <div
          key={index}
          style={{
            position: "absolute",
            left: x * width - (size * unit) / 2,
            top: y * height - (size * unit) / 2 + Math.sin(frame / 40 + index * 2) * 14 * unit,
            width: size * unit,
            height: size * unit,
            borderRadius: "50%",
            background: "rgba(255, 255, 255, 0.16)",
          }}
        />
      ))}
      <PhoneFrame screen={isDark ? "#2b2a5c" : palette.white} ink={isDark ? "#ffffff" : palette.ink}>
        <Screen {...props} />
      </PhoneFrame>
    </AbsoluteFill>
  );
}

export default defineScene({
  id: "phone",
  name: "Phone app",
  description:
    "One big phone tells the story: notifications, a profile, posts, a chat, switches or an app being built.",
  dimension: "2D",
  fields,
  Component: Phone,
});
