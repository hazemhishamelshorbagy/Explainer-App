import { useContext } from "react";
import { EditingContext } from "@/scene-kit/editing";
import { SceneContext } from "@/scene-kit/stage";
import { projectToScreen, type CameraView } from "./camera";
import type { Point } from "./map";

/**
 * An invisible box over a 3D object, so it can be clicked and dragged like
 * text. The data attributes tell the editor how to turn a drag on screen into
 * a move on the ground. Drawn in the editor only.
 */
export function Hotspot({
  item,
  view,
  position: [x, z],
  width,
  height,
  fixed = false,
}: {
  item: string;
  view: CameraView;
  position: Point;
  width: number;
  height: number;
  fixed?: boolean;
}) {
  const scene = useContext(SceneContext);
  const isEditor = useContext(EditingContext) !== null;
  if (!isEditor || !scene) return null;
  const base = projectToScreen(view, [x, 0, z]);
  const top = projectToScreen(view, [x, height, z]);
  const halfWidth = (width * view.zoom) / 2;
  const footDepth = halfWidth * 0.5;
  return (
    <div
      data-scene={scene.id}
      data-item={item}
      data-zoom={view.zoom}
      data-azimuth={view.azimuth}
      data-fixed={fixed || undefined}
      style={{
        position: "absolute",
        left: base.x - halfWidth,
        top: top.y - footDepth * 0.4,
        width: halfWidth * 2,
        height: base.y - top.y + footDepth * 1.4,
      }}
    />
  );
}

/** Covers the city behind its objects, so dragging an empty spot moves the camera. */
export function CameraHandle() {
  const scene = useContext(SceneContext);
  const isEditor = useContext(EditingContext) !== null;
  if (!isEditor || !scene) return null;
  return <div data-camera data-scene={scene.id} style={{ position: "absolute", inset: 0 }} />;
}
