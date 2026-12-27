"use client";

import type { PlayerRef } from "@remotion/player";
import clsx from "clsx";
import { RotateCw } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from "react";
import { designUnit, getFormat } from "@/core/formats";
import { DEFAULT_STYLE, type Scene } from "@/core/project";
import { EditingContext, type Editing } from "@/scene-kit/editing";
import { resolveValue } from "@/scene-kit/fields";
import { getSceneDefinition } from "@/scene-kit/registry";
import { screenToGround } from "@/video/city/camera";
import { PRESENTER_ITEM } from "@/video/presenter-place";
import { describeItem } from "./items";
import { boxInside, createMover, designPerScreen, findItem, type Box } from "./on-screen";
import { useEditor } from "./store";

const DRAG_THRESHOLD = 4;
/** How close, in screen pixels, an item has to be to jump onto a guide line. */
const SNAP = 6;
const CORNERS = [
  "-left-2 -top-2 cursor-nwse-resize",
  "-right-2 -top-2 cursor-nesw-resize",
  "-left-2 -bottom-2 cursor-nesw-resize",
  "-right-2 -bottom-2 cursor-nwse-resize",
];

const clampScale = (scale: number) => Math.min(5, Math.max(0.2, Number(scale.toFixed(2))));
const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.closest("input, textarea, select, [role=dialog], dialog") !== null);

interface Guides {
  /** Screen pixels from the left and top of the video. */
  x: number | null;
  y: number | null;
}

type Drag = { sceneId: string; pointerX: number; pointerY: number } & (
  | {
      kind: "move";
      item: string;
      startX: number;
      startY: number;
      moved: boolean;
      element: HTMLElement;
      /** Middle of the item when the drag began, and the lines it can jump onto. */
      center: { x: number; y: number };
      box: Box;
      move: ReturnType<typeof createMover>;
      lines: { x: number[]; y: number[] };
    }
  | { kind: "resize"; item: string; startScale: number; centerX: number; centerY: number }
  | { kind: "rotate"; item: string; startRotate: number; centerX: number; centerY: number }
  | { kind: "camera"; startX: number; startY: number; moved: boolean }
);

/** Keeps track of where an item is on screen while it animates, moves or changes size. */
function useItemBox(root: RefObject<HTMLElement | null>, sceneId: string, item: string): Box | null {
  const [box, setBox] = useState<Box | null>(null);
  useEffect(() => {
    let request = 0;
    const measure = () => {
      const element = findItem(root.current, sceneId, item);
      const next = root.current && element ? boxInside(root.current, element) : null;
      setBox((last) => (JSON.stringify(last) === JSON.stringify(next) ? last : next));
      request = requestAnimationFrame(measure);
    };
    measure();
    return () => cancelAnimationFrame(request);
  }, [root, sceneId, item]);
  return box;
}

function SelectionFrame({
  root,
  sceneId,
  item,
  onResizeStart,
  onRotateStart,
}: {
  root: RefObject<HTMLElement | null>;
  sceneId: string;
  item: string;
  onResizeStart: (event: PointerEvent) => void;
  onRotateStart: (event: PointerEvent) => void;
}) {
  const box = useItemBox(root, sceneId, item);
  if (!box) return null;
  const canRotate = !item.startsWith("3d.") && item !== PRESENTER_ITEM;
  return (
    <div data-selection className="pointer-events-none absolute z-10 outline-2 outline-accent" style={box}>
      {CORNERS.map((corner) => (
        <span
          key={corner}
          data-handle="resize"
          onPointerDown={onResizeStart}
          className={clsx(
            "pointer-events-auto absolute size-4 touch-none rounded-full border-2 border-accent bg-surface",
            corner,
          )}
        />
      ))}
      {canRotate && (
        <span
          data-handle="rotate"
          title="Drag to rotate"
          onPointerDown={onRotateStart}
          className={clsx(
            "pointer-events-auto absolute left-1/2 grid size-6 -translate-x-1/2 cursor-grab touch-none place-items-center rounded-full border-2 border-accent bg-surface text-accent",
            // Below the item when there is no room above it.
            box.top > 36 ? "-top-9" : "-bottom-9",
          )}
        >
          <RotateCw aria-hidden className="size-3.5" />
        </span>
      )}
    </div>
  );
}

function cameraPan(scene: Scene): { x: number; y: number } {
  const fields = getSceneDefinition(scene.type)?.fields ?? {};
  const read = (key: string) => (fields[key] ? Number(resolveValue(fields[key], scene.values[key])) : 0);
  return { x: read("panX"), y: read("panY") };
}

/**
 * Makes the video itself editable. Click text to type on it, drag anything to
 * move it, pull a corner to resize it. 3D objects work the same way, and an
 * empty spot of the city moves the camera.
 */
export function VideoCanvas({
  player,
  width,
  children,
}: {
  player: RefObject<PlayerRef | null>;
  width: string;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [guides, setGuides] = useState<Guides>({ x: null, y: null });
  const scenes = useEditor((state) => state.project.scenes);
  const selectedId = useEditor((state) => state.selectedId);
  const selectedItem = useEditor((state) => state.selectedItem);
  const select = useEditor((state) => state.select);
  const selectItem = useEditor((state) => state.selectItem);
  const styleItem = useEditor((state) => state.styleItem);
  const updateScene = useEditor((state) => state.updateScene);
  const setCleared = useEditor((state) => state.setCleared);
  const removeItem = useEditor((state) => state.removeItem);
  const duplicateLayer = useEditor((state) => state.duplicateLayer);
  const format = useEditor((state) => getFormat(state.formatId));

  const scene = scenes.find(({ id }) => id === selectedId);
  const details = useMemo(
    () => (scene && selectedItem ? describeItem(scene, selectedItem) : null),
    [scene, selectedItem],
  );

  const editing = useMemo<Editing>(
    () => ({
      target: selectedItem ? { sceneId: selectedId, item: selectedItem } : null,
      text: details?.text ?? null,
      multiline: details?.multiline ?? false,
      onText: (text) => {
        const isEmpty = text.trim() === "";
        setCleared(isEmpty);
        if (!isEmpty && details) updateScene(selectedId, details.write(text));
      },
      onDone: () => selectItem(null),
    }),
    [selectedId, selectedItem, details, updateScene, setCleared, selectItem],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!selectedItem) return;
      const layer = details?.layer;
      if (layer && (event.ctrlKey || event.metaKey) && event.code === "KeyD") {
        event.preventDefault(); // the browser's bookmark window
        duplicateLayer(selectedId, layer.id);
        return;
      }
      if (isTyping(event.target)) return;
      if (event.key === "Escape") selectItem(null);
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        removeItem(selectedId, selectedItem);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedId, selectedItem, details, duplicateLayer, removeItem, selectItem]);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    // Let the handles and the text cursor do their own thing.
    if (target.closest("[data-handle]") || target.isContentEditable) return;
    const element = target.closest<HTMLElement>("[data-item], [data-camera]");
    const sceneId = element?.dataset.scene;
    const item = element?.dataset.item;
    if (selectedItem && (item !== selectedItem || sceneId !== selectedId)) selectItem(null);
    const owner = scenes.find(({ id }) => id === sceneId);
    if (!root.current || !element || !sceneId || !owner) return;
    event.preventDefault(); // no text selection while dragging
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); // so Delete reaches the video
    player.current?.pause();
    event.currentTarget.setPointerCapture(event.pointerId);
    const pointer = { sceneId, pointerX: event.clientX, pointerY: event.clientY };

    if (!item) {
      const pan = cameraPan(owner);
      drag.current = { kind: "camera", ...pointer, startX: pan.x, startY: pan.y, moved: false };
      return;
    }
    const style = owner.styles[item] ?? DEFAULT_STYLE;
    const middle = (box: Box) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
    const others = [...root.current.querySelectorAll<HTMLElement>(`[data-item][data-scene="${CSS.escape(sceneId)}"]`)]
      .filter((other) => other !== element && !other.dataset.zoom)
      .map((other) => middle(boxInside(root.current!, other)));
    const box = boxInside(root.current, element);
    drag.current = {
      kind: "move",
      ...pointer,
      item,
      element,
      moved: false,
      startX: style.x,
      startY: style.y,
      center: middle(box),
      box,
      move: createMover(element, style),
      lines: {
        x: [root.current.clientWidth / 2, ...others.map(({ x }) => x)],
        y: [root.current.clientHeight / 2, ...others.map(({ y }) => y)],
      },
    };
  }

  function startHandle(kind: "resize" | "rotate", event: PointerEvent) {
    if (!selectedItem || !scene) return;
    const box = findItem(root.current, selectedId, selectedItem)?.getBoundingClientRect();
    if (!box) return;
    event.preventDefault();
    const style = scene.styles[selectedItem] ?? DEFAULT_STYLE;
    const shared = {
      sceneId: selectedId,
      item: selectedItem,
      pointerX: event.clientX,
      pointerY: event.clientY,
      centerX: box.left + box.width / 2,
      centerY: box.top + box.height / 2,
    };
    drag.current =
      kind === "resize" ? { kind, ...shared, startScale: style.scale } : { kind, ...shared, startRotate: style.rotate };
    root.current?.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current) return;
    if (current.kind === "resize") {
      const from = Math.hypot(current.pointerX - current.centerX, current.pointerY - current.centerY);
      const to = Math.hypot(event.clientX - current.centerX, event.clientY - current.centerY);
      styleItem(current.sceneId, current.item, { scale: clampScale((current.startScale * to) / Math.max(from, 1)) });
      return;
    }
    if (current.kind === "rotate") {
      const angle = (x: number, y: number) => (Math.atan2(y - current.centerY, x - current.centerX) * 180) / Math.PI;
      const turned =
        current.startRotate + angle(event.clientX, event.clientY) - angle(current.pointerX, current.pointerY);
      const rotate = Math.round(((((turned + 180) % 360) + 360) % 360) - 180);
      // Close to straight counts as straight.
      const straight = Math.round(rotate / 90) * 90;
      styleItem(current.sceneId, current.item, { rotate: Math.abs(rotate - straight) < 4 ? straight : rotate });
      return;
    }

    let deltaX = event.clientX - current.pointerX;
    let deltaY = event.clientY - current.pointerY;
    if (!current.moved && Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD) return;
    current.moved = true;
    const scale = designPerScreen(root.current, format);

    if (current.kind === "camera") {
      const owner = scenes.find(({ id }) => id === current.sceneId);
      const limit = (value: number) => Math.min(1000, Math.max(-1000, Math.round(value)));
      const pan = { panX: limit(current.startX + deltaX * scale), panY: limit(current.startY + deltaY * scale) };
      if (owner) updateScene(current.sceneId, { values: { ...owner.values, ...pan } });
      return;
    }

    const { zoom, azimuth, fixed } = current.element.dataset;
    if (fixed) return; // a car follows its road
    if (zoom && azimuth) {
      const view = { zoom: Number(zoom), azimuth: Number(azimuth) };
      const perPixel = scale * designUnit(format);
      const [x, z] = screenToGround(deltaX * perPixel, deltaY * perPixel, view);
      styleItem(current.sceneId, current.item, {
        x: Number((current.startX + x).toFixed(2)),
        y: Number((current.startY + z).toFixed(2)),
      });
      return;
    }

    // Jump onto the middle of the video or of another item. Alt turns that off.
    const near = (lines: number[], position: number) =>
      event.altKey ? null : (lines.find((line) => Math.abs(line - position) < SNAP) ?? null);
    const lineX = near(current.lines.x, current.center.x + deltaX);
    const lineY = near(current.lines.y, current.center.y + deltaY);
    if (lineX !== null) deltaX = lineX - current.center.x;
    if (lineY !== null) deltaY = lineY - current.center.y;
    if (current.item === PRESENTER_ITEM && root.current) {
      // It never leaves the video, so the pointer shouldn't run ahead of it either.
      const { left, top, width, height } = current.box;
      deltaX = Math.min(root.current.clientWidth - left - width, Math.max(-left, deltaX));
      deltaY = Math.min(root.current.clientHeight - top - height, Math.max(-top, deltaY));
    }
    setGuides({ x: lineX, y: lineY });
    styleItem(current.sceneId, current.item, current.move(deltaX * scale, deltaY * scale));
  }

  function onPointerUp() {
    const current = drag.current;
    drag.current = null;
    setGuides({ x: null, y: null });
    if (current?.kind === "move" && !current.moved) selectItem({ sceneId: current.sceneId, item: current.item });
    if (current?.kind === "camera" && !current.moved) select(current.sceneId);
  }

  return (
    <div
      ref={root}
      data-video-canvas
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        drag.current = null;
        setGuides({ x: null, y: null });
      }}
      className="relative [&_[data-camera]]:cursor-grab [&_[data-camera]]:touch-none [&_[data-item]]:cursor-pointer [&_[data-item]]:touch-none [&_[data-item]:hover]:outline-4 [&_[data-item]:hover]:outline-offset-8 [&_[data-item]:hover]:outline-accent [&_[data-item]:hover]:outline-dashed"
      style={{ width }}
    >
      <EditingContext.Provider value={editing}>{children}</EditingContext.Provider>
      {guides.x !== null && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 z-10 w-px bg-record"
          style={{ left: guides.x }}
        />
      )}
      {guides.y !== null && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 z-10 h-px bg-record"
          style={{ top: guides.y }}
        />
      )}
      {details && selectedItem && (
        <SelectionFrame
          key={`${selectedId}-${selectedItem}`}
          root={root}
          sceneId={selectedId}
          item={selectedItem}
          onResizeStart={(event) => startHandle("resize", event)}
          onRotateStart={(event) => startHandle("rotate", event)}
        />
      )}
    </div>
  );
}
