import { Database, Landmark, Laptop, Server, ShieldCheck, Smartphone, type LucideIcon } from "lucide-react";
import { interpolate } from "remotion";
import { defineScene } from "@/scene-kit/define-scene";
import { EditableText } from "@/scene-kit/editable-text";
import { field } from "@/scene-kit/fields";
import { Stage, useEnter, useProgress, useStage } from "@/scene-kit/stage";
import { usePalette } from "@/scene-kit/theme";
import { usePresenterRoom } from "@/video/presenter-room";

const ICONS: Partial<Record<string, LucideIcon>> = {
  phone: Smartphone,
  laptop: Laptop,
  server: Server,
  gateway: ShieldCheck,
  database: Database,
  bank: Landmark,
};

const ICON_PREFIX = new RegExp(`^\\s*(?:${Object.keys(ICONS).join("|")})\\s*:\\s*`, "i");

/** Reads "bank: Your bank" as an icon name plus a label. */
function parseStop(line: string) {
  const [first, ...rest] = line.split(":");
  const icon = ICONS[first.trim().toLowerCase()];
  return icon && rest.length > 0 ? { Icon: icon, label: rest.join(":").trim() } : { Icon: Server, label: line.trim() };
}

function Stop({
  item,
  line,
  x,
  y,
  size,
  delay,
  reached,
}: {
  item: string;
  line: string;
  x: number;
  y: number;
  size: number;
  delay: number;
  reached: boolean;
}) {
  const { isWide } = useStage();
  const { Icon, label } = parseStop(line);
  const palette = usePalette();
  const enter = useEnter(delay);
  return (
    <div
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        transform: `scale(${enter})`,
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.24,
          background: reached ? palette.ink : palette.white,
          color: reached ? palette.white : palette.ink,
          display: "grid",
          placeItems: "center",
        }}
      >
        <Icon size={size * 0.46} strokeWidth={1.75} />
      </div>
      <EditableText
        item={item}
        style={{
          position: "absolute",
          fontSize: size * 0.21,
          fontWeight: 700,
          lineHeight: 1.15,
          // Below the box when horizontal, left of it when vertical.
          ...(isWide
            ? { top: size * 1.08, left: "50%", transform: "translateX(-50%)", whiteSpace: "nowrap" }
            : {
                right: size * 1.14,
                top: "50%",
                transform: "translateY(-50%)",
                width: size * 1.25,
                textAlign: "right",
              }),
        }}
      >
        {label}
      </EditableText>
    </div>
  );
}

function RequestFlow({ stops, request, response }: { stops: string[]; request: string; response: string }) {
  const palette = usePalette();
  const { unit, content, isWide } = useStage();
  const lines = stops
    .map((line, index) => ({ line, item: `stops.${index}` }))
    .filter(({ line }) => line.trim())
    .slice(0, 5);
  const there = useProgress(0.18, 0.52);
  const back = useProgress(0.62, 0.9);
  const returning = back > 0;
  const position = there - back; // 0 = first stop, 1 = last stop

  const { left, right } = usePresenterRoom();
  const length = isWide ? content.width - left - right : content.height;
  const size = Math.min(210 * unit, (length / Math.max(lines.length, 1)) * 0.55);
  const inset = size * 0.75;
  const pointAt = (share: number) => {
    const along = inset + share * (length - inset * 2);
    return isWide ? { x: left + along, y: content.height / 2 } : { x: content.width / 2, y: along - size * 0.1 };
  };
  const start = pointAt(0);
  const end = pointAt(1);
  const packet = pointAt(position);
  const message = returning ? response : request;
  const packetVisible = interpolate(there, [0, 0.02], [0, 1], { extrapolateRight: "clamp" });

  return (
    <Stage background={palette.sky} style={{ display: "block" }}>
      <svg
        width={content.width}
        height={content.height}
        style={{ position: "absolute", inset: 0, overflow: "visible" }}
      >
        <line
          x1={start.x}
          y1={start.y}
          x2={end.x}
          y2={end.y}
          stroke={palette.white}
          strokeWidth={14 * unit}
          strokeLinecap="round"
        />
        <line
          x1={start.x}
          y1={start.y}
          x2={packet.x}
          y2={packet.y}
          stroke={returning ? palette.success : palette.coral}
          strokeWidth={14 * unit}
          strokeLinecap="round"
        />
      </svg>
      {lines.map(({ line, item }, index) => {
        const share = lines.length === 1 ? 0 : index / (lines.length - 1);
        return (
          <Stop
            key={item}
            item={item}
            line={line}
            {...pointAt(share)}
            size={size}
            delay={index * 5}
            reached={there > 0 && there >= share - 0.02}
          />
        );
      })}
      <EditableText
        item={returning ? "response" : "request"}
        style={{
          position: "absolute",
          left: packet.x,
          top: packet.y,
          opacity: packetVisible,
          // Beside the line when vertical, above it when horizontal.
          transform: isWide ? `translate(-50%, calc(-100% - ${size * 0.62}px))` : `translate(${size * 0.66}px, -50%)`,
          background: returning ? palette.success : palette.coral,
          color: returning ? palette.white : palette.ink,
          fontSize: 34 * unit,
          fontWeight: 700,
          width: "max-content",
          padding: `${14 * unit}px ${24 * unit}px`,
          borderRadius: 18 * unit,
          maxWidth: isWide ? 420 * unit : content.width / 2 - size * 0.66,
        }}
      >
        {message}
      </EditableText>
    </Stage>
  );
}

export default defineScene({
  id: "request-flow",
  name: "Request flow",
  description: "A message travels between boxes and comes back with an answer.",
  dimension: "2D",
  fields: {
    stops: field.lines({
      label: "Stops",
      prefix: ICON_PREFIX,
      hint: "One per line, up to 5. Start with an icon: phone, laptop, gateway, server, database or bank.",
      default: ["phone: Your phone", "server: Payment server", "bank: Your bank"],
    }),
    request: field.text({ label: "Message on the way there", default: "Pay $25" }),
    response: field.text({ label: "Message on the way back", default: "Approved" }),
  },
  Component: RequestFlow,
});
