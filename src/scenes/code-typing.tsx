import { useCurrentFrame } from "remotion";
import { defineScene } from "@/scene-kit/define-scene";
import { EditableText } from "@/scene-kit/editable-text";
import { field } from "@/scene-kit/fields";
import { tokenizeLine, type TokenKind } from "@/scene-kit/highlight";
import { Stage, useEnter, useProgress, useStage } from "@/scene-kit/stage";
import { fonts, usePalette } from "@/scene-kit/theme";

/** Always dark, whatever the theme, because the code colors need it. */
const CODE_BACKGROUND = "#1f2a44";

const COLORS: Record<TokenKind, string> = {
  comment: "#8b97b5",
  string: "#9fe0b8",
  keyword: "#ff9d85",
  number: "#ffd27a",
  plain: "#eef1fa",
};

function CodeTyping({
  heading,
  fileName,
  code,
  highlight,
}: {
  heading: string;
  fileName: string;
  code: string;
  highlight: number;
}) {
  const palette = usePalette();
  const { unit, content } = useStage();
  const frame = useCurrentFrame();
  const enter = useEnter();
  const lines = code.replace(/\s+$/, "").split("\n");
  const typed = Math.floor(useProgress(0.08, 0.68) * code.length);
  const highlightIn = useProgress(0.7, 0.76);

  const longest = Math.max(20, ...lines.map((line) => line.length));
  const padding = 44 * unit;
  // 0.6 is the width of one JetBrains Mono character relative to its size.
  const byWidth = (content.width - padding * 2) / (longest * 0.602);
  const byHeight = (content.height - 260 * unit) / (lines.length * 1.65);
  const size = Math.min(40 * unit, byWidth, byHeight);

  // How many characters of each line have been typed so far.
  const lineStarts = lines.map((_, index) => lines.slice(0, index).reduce((sum, line) => sum + line.length + 1, 0));

  return (
    <Stage background={palette.lilac}>
      {heading && (
        <EditableText
          item="heading"
          style={{
            fontSize: 58 * unit,
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: "-0.02em",
            marginBottom: 36 * unit,
          }}
        >
          {heading}
        </EditableText>
      )}
      <div
        style={{
          background: CODE_BACKGROUND,
          color: COLORS.plain,
          borderRadius: 28 * unit,
          padding,
          fontFamily: fonts.mono,
          fontSize: size,
          lineHeight: 1.65,
          transform: `translateY(${(1 - enter) * 60 * unit}px)`,
          opacity: enter,
        }}
      >
        <EditableText item="fileName" style={{ color: COLORS.comment, fontSize: 26 * unit, marginBottom: 20 * unit }}>
          {fileName}
        </EditableText>
        <EditableText item="code" style={{ whiteSpace: "pre" }}>
          {lines.map((line, index) => {
            let remaining = typed - lineStarts[index];
            const isTyping = remaining >= 0 && remaining <= line.length && typed < code.length;
            const isHighlighted = index + 1 === highlight;
            return (
              <div
                key={index}
                style={{
                  whiteSpace: "pre",
                  minHeight: "1.65em",
                  margin: `0 ${-padding}px`,
                  padding: `0 ${padding}px`,
                  background: isHighlighted ? `rgba(255, 200, 87, ${highlightIn * 0.24})` : undefined,
                  opacity: highlight > 0 && !isHighlighted ? 1 - highlightIn * 0.45 : 1,
                }}
              >
                {tokenizeLine(line).map((token, tokenIndex) => {
                  const text = token.text.slice(0, Math.max(0, remaining));
                  remaining -= token.text.length;
                  return (
                    <span key={tokenIndex} style={{ color: COLORS[token.kind] }}>
                      {text}
                    </span>
                  );
                })}
                {isTyping && frame % 20 < 12 && <span style={{ color: COLORS.number }}>▌</span>}
              </div>
            );
          })}
        </EditableText>
      </div>
    </Stage>
  );
}

export default defineScene({
  id: "code-typing",
  name: "Code typing",
  description: "Code appears as if typed, then one line lights up.",
  dimension: "2D",
  fields: {
    heading: field.text({ label: "Heading", default: "One key per payment" }),
    fileName: field.text({ label: "File name", default: "pay.ts" }),
    code: field.code({
      label: "Code",
      default: `async function pay(key, amount) {
  const seen = await db.find(key);
  if (seen) return seen.result;

  const result = await bank.charge(amount);
  await db.save(key, result);
  return result;
}`,
    }),
    highlight: field.number({ label: "Line to light up", hint: "0 for none", min: 0, max: 99, default: 3 }),
  },
  Component: CodeTyping,
});
