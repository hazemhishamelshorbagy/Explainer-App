import { designUnit, type FormatPreset } from "@/core/formats";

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

/** How far an item has to move to sit in the middle of the video, in design pixels. */
export function distanceToMiddle(format: FormatPreset, sceneId: string, item: string): { x: number; y: number } | null {
  const root = document.querySelector<HTMLElement>("[data-video-canvas]");
  const element = findItem(root, sceneId, item);
  if (!root || !element) return null;
  const { left, top, width, height } = boxInside(root, element);
  const scale = designPerScreen(root, format);
  return {
    x: (root.clientWidth / 2 - left - width / 2) * scale,
    y: (root.clientHeight / 2 - top - height / 2) * scale,
  };
}
