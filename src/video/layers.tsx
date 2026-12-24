import { Img } from "remotion";
import type { Layer } from "@/core/project";
import { EditableText } from "@/scene-kit/editable-text";
import { useEnter, useStage } from "@/scene-kit/stage";
import { fonts, palette } from "@/scene-kit/theme";

/** Text and images added on top of a look. They start in the middle and move from there. */
export function Layers({ layers, imageBaseUrl }: { layers: Layer[]; imageBaseUrl: string }) {
  const { unit, content } = useStage();
  const enter = useEnter(6);
  return layers.map((layer) => (
    <EditableText
      key={layer.id}
      item={`layer.${layer.id}`}
      style={{
        position: "absolute",
        left: content.left + content.width / 2,
        top: content.top + content.height / 2,
        transform: `translate(-50%, -50%) scale(${enter})`,
        width: "max-content",
        maxWidth: content.width,
        fontFamily: fonts.display,
        fontSize: 64 * unit,
        fontWeight: 800,
        lineHeight: 1.1,
        textAlign: "center",
        whiteSpace: "pre-wrap",
        color: palette.ink,
      }}
    >
      {layer.kind === "text" ? (
        layer.text
      ) : (
        <Img
          src={`${imageBaseUrl}/${layer.file}`}
          draggable={false}
          style={{ display: "block", width: 420 * unit, maxHeight: content.height, objectFit: "contain" }}
        />
      )}
    </EditableText>
  ));
}
