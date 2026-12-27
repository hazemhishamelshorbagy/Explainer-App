import { Check, Heart, Plus, Pointer } from "lucide-react";
import { useContext, type CSSProperties, type ReactNode } from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { textDirection } from "@/scene-kit/direction";
import { EditableText } from "@/scene-kit/editable-text";
import { PresenterContext, SceneContext, useStage } from "@/scene-kit/stage";
import { usePalette } from "@/scene-kit/theme";
import { placePresenter, PRESENTER_ITEM } from "@/video/presenter-place";
import { lineTime, parseIcon, placePhone, usePhoneUnit, usePopAt } from "./frame";

export interface ScreenProps {
  title: string;
  subtitle: string;
  lines: string[];
  button: string;
  done: string;
}

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SUCCESS = "#1f9d6f";
const STICKER = "#ffc857";
const STICKER_INK = "#1f2a44";

/** Lines with their place in the field, without the empty ones. */
const numbered = (lines: string[]) =>
  lines.map((line, index) => ({ line, item: `lines.${index}` })).filter(({ line }) => line.trim());

function useColors() {
  const { blue, coral, leaf, sun } = usePalette();
  return [coral, blue, leaf, sun];
}

function Body({ title, lines, children, style }: Pick<ScreenProps, "title" | "lines"> & BodyProps) {
  const k = usePhoneUnit();
  return (
    <div
      dir={textDirection(title || (lines[0] ?? "").replace(/^[^:]*:/, ""))}
      style={{
        position: "absolute",
        inset: 0,
        padding: `${92 * k}px ${32 * k}px`,
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
    >
      {children}
    </div>
  );
}
interface BodyProps {
  children: ReactNode;
  style?: CSSProperties;
}

function Heading({ children }: { children: string }) {
  const k = usePhoneUnit();
  if (!children) return null;
  return (
    <EditableText item="title" style={{ fontSize: 46 * k, fontWeight: 800, lineHeight: 1.2, marginBottom: 26 * k }}>
      {children}
    </EditableText>
  );
}

function RoundIcon({
  Icon,
  color,
  size = 76,
}: {
  Icon: ReturnType<typeof parseIcon>["Icon"];
  color: string;
  size?: number;
}) {
  const k = usePhoneUnit();
  return (
    <div
      style={{
        flex: "none",
        width: size * k,
        height: size * k,
        borderRadius: 24 * k,
        display: "grid",
        placeItems: "center",
        background: color,
        color: "#ffffff",
      }}
    >
      <Icon size={size * 0.56 * k} strokeWidth={2.4} />
    </div>
  );
}

/** A finger that comes in and presses at a share of the scene. */
function Finger({ at, style }: { at: number; style?: CSSProperties }) {
  const k = usePhoneUnit();
  const palette = usePalette();
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const press = at * durationInFrames;
  const away = interpolate(frame, [press - 26, press - 4], [1, 0], clamp);
  return (
    <Pointer
      size={104 * k}
      strokeWidth={1.8}
      color={palette.ink}
      fill={palette.white}
      style={{
        position: "absolute",
        zIndex: 1,
        opacity: interpolate(frame, [press - 26, press - 16, press + 16, press + 26], [0, 1, 1, 0], clamp),
        transform: `translate(${away * 110 * k}px, ${away * 170 * k}px) scale(${interpolate(frame, [press - 4, press, press + 6], [1, 0.84, 1], clamp)})`,
        ...style,
      }}
    />
  );
}

/** The locked phone. Notifications drop in one by one. */
export function Notifications({ title, subtitle, lines }: ScreenProps) {
  const k = usePhoneUnit();
  const popAt = usePopAt();
  const palette = usePalette();
  const colors = useColors();
  const shown = numbered(lines);
  // One Arabic line is enough: technical words in English may come first.
  const arabic = shown.map(({ line }) => parseIcon(line).label).find((label) => textDirection(label) === "rtl");
  const isRtl = arabic !== undefined;
  return (
    <Body title={arabic ?? ""} lines={lines} style={{ color: "#ffffff" }}>
      <EditableText item="title" style={{ textAlign: "center", fontSize: 150 * k, fontWeight: 800, lineHeight: 1.1 }}>
        {title}
      </EditableText>
      <EditableText
        item="subtitle"
        style={{ textAlign: "center", fontSize: 32 * k, fontWeight: 500, lineHeight: 1.3, marginBottom: 34 * k }}
      >
        {subtitle}
      </EditableText>
      {shown.map(({ line, item }, index) => {
        const { Icon, label } = parseIcon(line);
        const pop = popAt(lineTime(index, shown.length));
        return (
          <div
            key={item}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20 * k,
              marginBottom: 18 * k,
              padding: 20 * k,
              borderRadius: 34 * k,
              color: palette.ink,
              background: palette.white,
              opacity: Math.min(1, pop),
              transform: `translateY(${(1 - pop) * -70 * k}px) scale(${0.86 + pop * 0.14})`,
            }}
          >
            <RoundIcon Icon={Icon} color={colors[index % colors.length]} />
            <EditableText
              item={item}
              style={{
                flex: 1,
                fontSize: 34 * k,
                fontWeight: 700,
                lineHeight: 1.25,
                textAlign: isRtl ? "right" : "left",
              }}
            >
              {label}
            </EditableText>
          </div>
        );
      })}
    </Body>
  );
}

/** A profile page. The presenter is its picture. With a button, a finger comes and presses it. */
export function Profile({ title, subtitle, lines, button, done }: ScreenProps) {
  const k = usePhoneUnit();
  const popAt = usePopAt();
  const palette = usePalette();
  const stage = useStage();
  const scene = useContext(SceneContext);
  const someone = useContext(PresenterContext);
  const phone = placePhone(stage);
  // PROFILE_PRESENTER in core/template-parts.ts puts the presenter in the space kept here.
  const person = someone && scene?.showPresenter ? placePresenter(stage, someone, scene.styles[PRESENTER_ITEM]) : null;
  const below = person ? person.top + person.height - phone.top : 400 * k;
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const press = 0.55;
  const isDone = button !== "" && frame >= press * durationInFrames;
  const party = popAt(press);
  const shown = numbered(lines);
  return (
    <>
      <div
        style={{
          position: "absolute",
          insetInline: 0,
          top: 0,
          height: Math.max(180 * k, below * 0.62),
          background: palette.blue,
        }}
      />
      {isDone &&
        [-1, 1].map((side) => (
          <Heart
            key={side}
            size={72 * k}
            color={palette.coral}
            fill={palette.coral}
            style={{
              position: "absolute",
              left: "50%",
              top: below * 0.45,
              marginLeft: -36 * k,
              transform: `translate(${side * 215 * party * k}px, ${Math.sin(frame / 12 + side) * 10 * k}px) rotate(${side * 14}deg) scale(${party})`,
            }}
          />
        ))}
      <Body
        title={title}
        lines={lines}
        style={{ top: below + 4 * k, padding: `0 ${28 * k}px`, alignItems: "center", textAlign: "center" }}
      >
        <EditableText item="title" style={{ fontSize: 62 * k, fontWeight: 800, lineHeight: 1.2 }}>
          {title}
        </EditableText>
        <EditableText
          item="subtitle"
          style={{ fontSize: 34 * k, fontWeight: 600, lineHeight: 1.3, marginTop: 6 * k, color: palette.inkSoft }}
        >
          {subtitle}
        </EditableText>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14 * k, marginTop: 28 * k }}>
          {shown.map(({ line, item }, index) => {
            const { Icon, label } = parseIcon(line);
            const pop = popAt(0.3 + (index / shown.length) * 0.5);
            return (
              <div
                key={item}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12 * k,
                  padding: `${12 * k}px ${24 * k}px`,
                  borderRadius: 99 * k,
                  fontSize: 31 * k,
                  fontWeight: 700,
                  color: "#ffffff",
                  background: ["#2b3f8f", "#c4482a", "#1f7a58"][index % 3],
                  transform: `scale(${pop})`,
                }}
              >
                <Icon size={34 * k} strokeWidth={2.4} />
                <EditableText item={item}>{label}</EditableText>
              </div>
            );
          })}
        </div>
        {button && (
          <div style={{ position: "relative", marginTop: 32 * k }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14 * k,
                padding: `${18 * k}px ${64 * k}px`,
                borderRadius: 30 * k,
                fontSize: 46 * k,
                fontWeight: 800,
                lineHeight: 1.25,
                color: isDone ? "#ffffff" : palette.white,
                background: isDone ? SUCCESS : palette.ink,
                transform: `scale(${popAt(0.12)})`,
              }}
            >
              {isDone ? <Check size={48 * k} strokeWidth={3.5} /> : <Plus size={48 * k} strokeWidth={3.5} />}
              <EditableText item={isDone ? "done" : "button"}>{isDone ? done : button}</EditableText>
            </div>
            <Finger at={press} style={{ left: "55%", top: "45%" }} />
          </div>
        )}
      </Body>
    </>
  );
}

/** An app being built piece by piece, then marked with a sticker. */
export function Shop({ title, subtitle, lines, button }: ScreenProps) {
  const k = usePhoneUnit();
  const popAt = usePopAt();
  const palette = usePalette();
  const colors = useColors();
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const tiles = numbered(lines).slice(0, 4);
  const touch = 0.82;
  const isTouched = frame >= touch * durationInFrames;
  const sticker = popAt(0.36);
  return (
    <Body title={title} lines={lines}>
      <Heading>{title}</Heading>
      <div
        style={{
          position: "relative",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 20 * k,
          padding: 16 * k,
          borderRadius: 40 * k,
          outline: `${6 * k * sticker}px dashed ${palette.coral}`,
        }}
      >
        {tiles.map(({ line, item }, index) => {
          const { Icon, label } = parseIcon(line);
          const isPressed = isTouched && index === tiles.length - 1;
          return (
            <div
              key={item}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 16 * k,
                padding: `${28 * k}px ${10 * k}px`,
                borderRadius: 30 * k,
                textAlign: "center",
                background: isPressed ? palette.sun : palette.sky,
                transform: `scale(${popAt(0.03 + index * 0.07)})`,
              }}
            >
              <RoundIcon Icon={Icon} color={colors[index % 3]} size={98} />
              <EditableText item={item} style={{ fontSize: 32 * k, fontWeight: 700, lineHeight: 1.2 }}>
                {label}
              </EditableText>
            </div>
          );
        })}
        <Finger at={touch} style={{ insetInlineEnd: "18%", bottom: "-7%" }} />
      </div>
      {button && (
        <div
          style={{
            alignSelf: "flex-start",
            marginTop: 30 * k,
            padding: `${10 * k}px ${26 * k}px`,
            borderRadius: 22 * k,
            background: STICKER,
            color: STICKER_INK,
            fontSize: 42 * k,
            fontWeight: 800,
            lineHeight: 1.3,
            transform: `rotate(-3deg) scale(${sticker})`,
          }}
        >
          <EditableText item="button">{button}</EditableText>
        </div>
      )}
      {subtitle && (
        <EditableText
          item="subtitle"
          style={{ fontSize: 30 * k, fontWeight: 600, lineHeight: 1.3, marginTop: 16 * k, color: palette.inkSoft }}
        >
          {subtitle}
        </EditableText>
      )}
    </Body>
  );
}

const POST = 176;
const POSTS_ON_SCREEN = 3;

/** Posts that arrive one by one. The page scrolls to make room. */
export function Feed({ title, lines }: ScreenProps) {
  const k = usePhoneUnit();
  const popAt = usePopAt();
  const palette = usePalette();
  const colors = useColors();
  const posts = numbered(lines);
  const pops = posts.map((_, index) => popAt(lineTime(index, posts.length)));
  const scrolled = pops.slice(POSTS_ON_SCREEN).reduce((sum, pop) => sum + pop, 0);
  return (
    <Body title={title} lines={lines}>
      <Heading>{title}</Heading>
      <div
        style={{ position: "relative", height: POST * POSTS_ON_SCREEN * k, overflow: "hidden", borderRadius: 34 * k }}
      >
        {posts.map(({ line, item }, index) => {
          const { Icon, label } = parseIcon(line);
          return (
            <div
              key={item}
              style={{
                position: "absolute",
                insetInline: 0,
                top: (index - scrolled) * POST * k,
                height: (POST - 20) * k,
                display: "flex",
                alignItems: "center",
                gap: 24 * k,
                padding: `0 ${24 * k}px`,
                borderRadius: 34 * k,
                background: palette.sky,
                opacity: Math.min(1, pops[index]),
                transform: `translateY(${(1 - pops[index]) * 90 * k}px)`,
              }}
            >
              <RoundIcon Icon={Icon} color={colors[index % 3]} size={96} />
              <EditableText
                item={item}
                style={{ flex: 1, fontSize: (label.length > 26 ? 35 : 42) * k, fontWeight: 800, lineHeight: 1.2 }}
              >
                {label}
              </EditableText>
            </div>
          );
        })}
      </div>
    </Body>
  );
}

export const CHAT_PREFIX = /^\s*(?:me|them)\s*:\s*/i;

/** A chat. Lines starting with "them:" come from the other person. */
export function Chat({ title, lines }: ScreenProps) {
  const k = usePhoneUnit();
  const popAt = usePopAt();
  const palette = usePalette();
  const messages = numbered(lines);
  return (
    <Body title={title} lines={lines}>
      <Heading>{title}</Heading>
      {messages.map(({ line, item }, index) => {
        const isMine = !/^\s*them\s*:/i.test(line);
        const pop = popAt(lineTime(index, messages.length));
        return (
          <div
            key={item}
            style={{
              alignSelf: isMine ? "flex-end" : "flex-start",
              maxWidth: "88%",
              marginBottom: 20 * k,
              padding: `${18 * k}px ${28 * k}px`,
              borderRadius: 36 * k,
              [isMine ? "borderEndEndRadius" : "borderEndStartRadius"]: 8 * k,
              fontSize: 38 * k,
              fontWeight: 700,
              lineHeight: 1.3,
              color: isMine ? "#ffffff" : palette.ink,
              background: isMine ? "#2b3f8f" : palette.sky,
              opacity: Math.min(1, pop),
              transform: `translateY(${(1 - pop) * 50 * k}px) scale(${0.8 + pop * 0.2})`,
            }}
          >
            <EditableText item={item}>{line.replace(CHAT_PREFIX, "")}</EditableText>
          </div>
        );
      })}
    </Body>
  );
}

export const SWITCH_PREFIX = /^\s*(?:on|off)\s*:\s*/i;

/** Settings. Each switch moves to its "on:" or "off:" while you talk about it. */
export function Settings({ title, lines }: ScreenProps) {
  const k = usePhoneUnit();
  const popAt = usePopAt();
  const palette = usePalette();
  const rows = numbered(lines);
  return (
    <Body title={title} lines={lines}>
      <Heading>{title}</Heading>
      {rows.map(({ line, item }, index) => {
        const endsOn = !/^\s*off\s*:/i.test(line);
        const moved = popAt(lineTime(index, rows.length) + 0.08);
        const on = endsOn ? moved : 1 - moved;
        const isRtl = textDirection(line.replace(SWITCH_PREFIX, "")) === "rtl";
        return (
          <div
            key={item}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20 * k,
              minHeight: 150 * k,
              marginBottom: 20 * k,
              padding: `0 ${26 * k}px`,
              borderRadius: 34 * k,
              background: palette.sky,
            }}
          >
            <EditableText item={item} style={{ flex: 1, fontSize: 40 * k, fontWeight: 800, lineHeight: 1.25 }}>
              {line.replace(SWITCH_PREFIX, "")}
            </EditableText>
            <div
              style={{
                flex: "none",
                position: "relative",
                width: 124 * k,
                height: 68 * k,
                borderRadius: 99 * k,
                background: on > 0.5 ? SUCCESS : "#a8b0c2",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 6 * k,
                  left: (6 + 56 * (isRtl ? 1 - on : on)) * k,
                  width: 56 * k,
                  height: 56 * k,
                  borderRadius: "50%",
                  background: "#ffffff",
                }}
              />
            </div>
          </div>
        );
      })}
    </Body>
  );
}
