import { designUnit, type FormatPreset } from "@/core/formats";
import type { ItemStyle } from "@/core/project";

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const findItem = (root: ParentNode | null, sceneId: string, item: string) =>
  root?.querySelector<HTMLElement>(`[data-scene="${CSS.escape(sceneId)}"][data-item="${CSS.escape(item)}"]`) ?? null;

/** Where an element is inside the video, in screen pixels. */
export function boxInside(root: HTMLElement, element: HTMLElement): Box {
  const inner = element.getBoundingClientRect();
  const outer = root.getBoundingClientRect();
  return { left: inner.left - outer.left, top: inner.top - outer.top, width: inner.width, height: inner.height };
}

/** Design pixels per screen pixel. Moves are stored in design pixels, so they look alike in every size. */
export const designPerScreen = (root: HTMLElement | null, format: FormatPreset) =>
  format.width / (root?.clientWidth || format.width) / designUnit(format);

/** Turns a move in design pixels into the item's new `x` and `y`. */
export function createMover(element: HTMLElement, style: Pick<ItemStyle, "x" | "y">) {
  if (!element.dataset.place) {
    return (x: number, y: number) => ({ x: Math.round(style.x + x), y: Math.round(style.y + y) });
  }
  // The presenter's place is a share of the video. See placePresenter.
  const place = JSON.parse(element.dataset.place) as Record<"x" | "y" | "travelX" | "travelY", number>;
  return (x: number, y: number) => ({
    x: Number((place.x + x / place.travelX).toFixed(4)),
    y: Number((place.y + y / place.travelY).toFixed(4)),
  });
}

/** Where an item has to be to sit in the middle of the video. */
export function middlePlace(
  format: FormatPreset,
  sceneId: string,
  item: string,
  style: Pick<ItemStyle, "x" | "y">,
): { x: number; y: number } | null {
  const root = document.querySelector<HTMLElement>("[data-video-canvas]");
  const element = findItem(root, sceneId, item);
  if (!root || !element) return null;
  const { left, top, width, height } = boxInside(root, element);
  const scale = designPerScreen(root, format);
  return createMover(element, style)(
    (root.clientWidth / 2 - left - width / 2) * scale,
    (root.clientHeight / 2 - top - height / 2) * scale,
  );
}
