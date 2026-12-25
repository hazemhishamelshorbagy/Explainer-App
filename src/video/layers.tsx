import { useContext } from "react";
import { Img } from "remotion";
import type { Layer } from "@/core/project";
import { EditableText } from "@/scene-kit/editable-text";
import { useStage } from "@/scene-kit/stage";
import { fonts, usePalette } from "@/scene-kit/theme";
import { ICONS } from "./icons";
import { Shape } from "./shapes";
import { FileQueryContext } from "./file-query";

function LayerPicture({ layer, imageBaseUrl }: { layer: Exclude<Layer, { kind: "text" }>; imageBaseUrl: string }) {
  const fileQuery = useContext(FileQueryContext);
  const { unit, content } = useStage();
  switch (layer.kind) {
    case "image":
      return (
        <Img
          src={`${imageBaseUrl}/${layer.file}${fileQuery}`}
          draggable={false}
          style={{ display: "block", width: 420 * unit, maxHeight: content.height, objectFit: "contain" }}
        />
      );
    case "icon": {
      const Icon = ICONS[layer.icon] ?? ICONS.star;
      return <Icon size={220 * unit} strokeWidth={1.75} style={{ display: "block" }} />;
    }
    case "shape":
      return (
        <div style={{ width: layer.width * unit, height: layer.height * unit }}>
          <Shape {...layer} />
        </div>
      );
  }
}

/** Things added on top of a look. They start in the middle and move from there. */
export function Layers({ layers, imageBaseUrl }: { layers: Layer[]; imageBaseUrl: string }) {
  const { unit, content } = useStage();
  const palette = usePalette();
  return layers.map((layer) => (
    <EditableText
      key={layer.id}
      item={`layer.${layer.id}`}
      defaultEnter="pop"
      style={{
        position: "absolute",
        left: content.left + content.width / 2,
        top: content.top + content.height / 2,
        transform: "translate(-50%, -50%)",
        // `transform` runs after the hand-made rotation, so both have to turn around the visible middle.
        transformOrigin: "0 0",
        width: "max-content",
        maxWidth: layer.kind === "text" ? content.width : undefined,
        fontFamily: fonts.display,
        fontSize: 64 * unit,
        fontWeight: 800,
        lineHeight: 1.1,
        textAlign: "center",
        whiteSpace: "pre-wrap",
        color: palette.ink,
      }}
    >
      {/* Plain text, not a component, so the typewriter can see its letters. */}
      {layer.kind === "text" ? layer.text : <LayerPicture layer={layer} imageBaseUrl={imageBaseUrl} />}
    </EditableText>
  ));
}
