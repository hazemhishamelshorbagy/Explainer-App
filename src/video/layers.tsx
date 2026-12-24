import { Img, useVideoConfig } from "remotion";
import { useContext } from "react";
import type { Layer } from "@/core/project";
import { EditableText } from "@/scene-kit/editable-text";
import { SceneContext, useEnter, useStage } from "@/scene-kit/stage";
import { fonts, palette } from "@/scene-kit/theme";

/** Text and images added on top of a look. They start in the middle and move from there. */
export function Layers({ layers, imageBaseUrl }: { layers: Layer[]; imageBaseUrl: string }) {
  return layers.map((layer) => <LayerItem key={layer.id} layer={layer} imageBaseUrl={imageBaseUrl} />);
}

function LayerItem({ layer, imageBaseUrl }: { layer: Layer; imageBaseUrl: string }) {
  const { unit, content } = useStage();
  const { durationInFrames } = useVideoConfig();
  const from = useContext(SceneContext)?.styles[`layer.${layer.id}`]?.from ?? 0;
  const enter = useEnter(Math.round(from * durationInFrames) + (from === 0 ? 6 : 0));
  return (
    <EditableText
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
  );
}
