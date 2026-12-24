import { useContext, type CSSProperties, type ReactNode } from "react";
import { SceneContext, useStage } from "./stage";

/**
 * Text (or any item) you can click on the video. `item` is the name of the
 * field it shows, or "field.0" for the first line of a list. The editor finds
 * it through the data attributes, which do nothing in a render.
 */
export function EditableText({ item, style, children }: { item: string; style?: CSSProperties; children: ReactNode }) {
  const scene = useContext(SceneContext);
  const { unit } = useStage();
  const custom = scene?.styles[item];
  return (
    <div
      data-scene={scene?.id}
      data-item={item}
      style={{
        ...style,
        // `translate` and `scale` add to a look's own `transform`, so moving
        // something by hand doesn't break its animation.
        ...(custom && { translate: `${custom.x * unit}px ${custom.y * unit}px`, scale: String(custom.scale) }),
        ...(custom?.color && { color: custom.color }),
      }}
    >
      {children}
    </div>
  );
}
