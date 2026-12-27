import type { ItemStyle, Presenter } from "@/core/project";
import type { StageInfo } from "@/scene-kit/stage";

/** The presenter's key in a scene's styles. */
export const PRESENTER_ITEM = "@presenter";

const SIZE = 260;

export interface PresenterPlace {
  left: number;
  top: number;
  width: number;
  height: number;
  /** Where it really is, as `x` and `y` of the style, after keeping it inside the video. */
  x: number;
  y: number;
  /** Real pixels that one whole `x` or `y` moves it. */
  travel: { x: number; y: number };
}

/** The nearest position that shows all of it, or the middle when it is bigger than the video. */
const inside = (start: number, size: number, room: number) =>
  size > room ? (room - size) / 2 : Math.min(room - size, Math.max(0, start));

/**
 * Where the presenter stands in one scene. Its `x` and `y` are shares of the way from its corner
 * to the opposite one, so the middle stays the middle in every format.
 */
export function placePresenter(
  { width: videoWidth, height: videoHeight, unit, content }: StageInfo,
  presenter: Pick<Presenter, "corner" | "size">,
  style: Pick<ItemStyle, "x" | "y" | "scale"> = { x: 0, y: 0, scale: 1 },
): PresenterPlace {
  const width = SIZE * unit * presenter.size * style.scale;
  const height = (width * 270) / 240;
  const [vertical, horizontal] = presenter.corner.split("-");
  // The caption sits right below `content`, so it stays free until you move the presenter there.
  const cornerLeft = horizontal === "left" ? content.left : content.left + content.width - width;
  const cornerTop = vertical === "top" ? content.top : content.top + content.height - height;
  const travel = {
    x: Math.max(100 * unit, content.width - width),
    y: Math.max(100 * unit, content.height - height),
  };
  const left = inside(cornerLeft + style.x * travel.x, width, videoWidth);
  const top = inside(cornerTop + style.y * travel.y, height, videoHeight);
  return { left, top, width, height, x: (left - cornerLeft) / travel.x, y: (top - cornerTop) / travel.y, travel };
}
