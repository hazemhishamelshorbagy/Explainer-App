"use client";

import type { PlayerRef } from "@remotion/player";
import clsx from "clsx";
import { Minus, Plus, RotateCcw, Trash2, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { IconButton } from "@/components/ui";
import { designUnit, getFormat } from "@/core/formats";
import { DEFAULT_STYLE, type Scene } from "@/core/project";
import { FPS, sceneFrames } from "@/core/timeline";
import { EditingContext, type Editing } from "@/scene-kit/editing";
import { palette } from "@/scene-kit/theme";
import { screenToGround } from "@/video/city/camera";
import { describeItem, type EditableItem } from "./items";
import { useEditor } from "./store";

const DRAG_THRESHOLD = 4;
const SWATCHES = [palette.ink, palette.white, palette.coral, palette.sun, palette.blue, palette.success];
const CORNERS = [
  "-left-2 -top-2 cursor-nwse-resize",
  "-right-2 -top-2 cursor-nesw-resize",
  "-left-2 -bottom-2 cursor-nesw-resize",
  "-right-2 -bottom-2 cursor-nwse-resize",
];

const clampScale = (scale: number) => Math.min(5, Math.max(0.2, Number(scale.toFixed(2))));

type Drag = { sceneId: string; item: string; pointerX: number; pointerY: number } & (
  | { kind: "move"; startX: number; startY: number; moved: boolean; element: HTMLElement }
  | { kind: "resize"; startScale: number; centerX: number; centerY: number }
);

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const findItem = (root: HTMLElement | null, sceneId: string, item: string) =>
  root?.querySelector<HTMLElement>(`[data-scene="${CSS.escape(sceneId)}"][data-item="${CSS.escape(item)}"]`) ?? null;

/** Keeps track of where an item is on screen while it animates, moves or changes size. */
function useItemBox(root: RefObject<HTMLElement | null>, sceneId: string, item: string): Box | null {
  const [box, setBox] = useState<Box | null>(null);
  useEffect(() => {
    let request = 0;
    const measure = () => {
      const inner = findItem(root.current, sceneId, item)?.getBoundingClientRect();
      const outer = root.current?.getBoundingClientRect();
      if (outer) {
        const next = inner && {
          left: inner.left - outer.left,
          top: inner.top - outer.top,
          width: inner.width,
          height: inner.height,
        };
        setBox((last) => (JSON.stringify(last) === JSON.stringify(next ?? null) ? last : (next ?? null)));
      }
      request = requestAnimationFrame(measure);
    };
    measure();
    return () => cancelAnimationFrame(request);
  }, [root, sceneId, item]);
  return box;
}

function Timing({ scene, item }: { scene: Scene; item: string }) {
  const styleItem = useEditor((state) => state.styleItem);
  const { from, until } = scene.styles[item] ?? DEFAULT_STYLE;
  const seconds = sceneFrames(scene) / FPS;
  const step = 0.1 / seconds;
  const rows = [
    { label: "Appears", value: from, set: (value: number) => ({ from: Math.min(value, until - step) }) },
    { label: "Disappears", value: until, set: (value: number) => ({ until: Math.max(value, from + step) }) },
  ];
  return rows.map(({ label, value, set }) => (
    <label key={label} className="flex items-center gap-2 text-xs">
      <span className="w-16">{label}</span>
      <input
        type="range"
        min={0}
        max={1}
        step="any"
        value={value}
        onChange={(event) => {
          const change = set(event.target.valueAsNumber);
          styleItem(scene.id, item, change);
        }}
        className="min-w-0 flex-1 accent-accent"
      />
      <span className="w-9 text-right tabular-nums">{(value * seconds).toFixed(1)}s</span>
    </label>
  ));
}

function ItemPanel({
  root,
  scene,
  item,
  details,
  onResizeStart,
  onClose,
}: {
  root: RefObject<HTMLElement | null>;
  scene: Scene;
  item: string;
  details: EditableItem;
  onResizeStart: (event: PointerEvent) => void;
  onClose: () => void;
}) {
  const styleItem = useEditor((state) => state.styleItem);
  const removeLayer = useEditor((state) => state.removeLayer);
  const box = useItemBox(root, scene.id, item);
  const style = scene.styles[item];
  const current = style ?? DEFAULT_STYLE;
  if (!box) return null;

  const resize = (step: number) => styleItem(scene.id, item, { scale: clampScale(current.scale + step) });
  // Below the item, or above it when it sits in the lower half.
  const height = root.current?.clientHeight ?? 0;
  const width = root.current?.clientWidth ?? 0;
  const above = box.top + box.height / 2 > height / 2;
  const left = Math.max(0, Math.min(box.left + box.width / 2 - 136, width - 272));

  return (
    <>
      <div className="pointer-events-none absolute z-10 outline-2 outline-accent" style={box}>
        {CORNERS.map((corner) => (
          <span
            key={corner}
            data-resize
            onPointerDown={onResizeStart}
            className={clsx(
              "pointer-events-auto absolute size-4 touch-none rounded-full border-2 border-accent bg-surface",
              corner,
            )}
          />
        ))}
      </div>
      <div
        role="dialog"
        aria-label={`Edit ${details.label}`}
        className="absolute z-20 w-68 space-y-2.5 rounded-xl border border-border bg-surface p-3 shadow-lg"
        style={
          above
            ? { left, bottom: Math.max(0, Math.min(height - box.top + 14, height - 190)) }
            : { left, top: Math.max(0, Math.min(box.top + box.height + 14, height - 190)) }
        }
      >
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold">{details.label}</p>
          <IconButton label="Close" className="size-7" onClick={onClose}>
            <X aria-hidden className="size-4" />
          </IconButton>
        </div>
        {details.hasColor && (
          <div className="flex items-center gap-1.5" role="group" aria-label="Color">
            {SWATCHES.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Color ${color}`}
                aria-pressed={current.color === color}
                onClick={() => styleItem(scene.id, item, { color })}
                className="size-6 rounded-full border border-border aria-pressed:ring-2 aria-pressed:ring-accent"
                style={{ background: color }}
              />
            ))}
            <input
              type="color"
              aria-label="Any color"
              value={current.color ?? palette.ink}
              onChange={(event) => styleItem(scene.id, item, { color: event.target.value })}
              className="h-7 w-9 rounded border border-border bg-surface"
            />
          </div>
        )}
        {details.hasTiming && <Timing scene={scene} item={item} />}
        <div className="flex items-center gap-1">
          <IconButton label="Smaller" onClick={() => resize(-0.1)}>
            <Minus aria-hidden className="size-4" />
          </IconButton>
          <span className="w-12 text-center text-sm tabular-nums">{Math.round(current.scale * 100)}%</span>
          <IconButton label="Bigger" onClick={() => resize(0.1)}>
            <Plus aria-hidden className="size-4" />
          </IconButton>
          <span className="flex-1" />
          <IconButton label="Back to original" disabled={!style} onClick={() => styleItem(scene.id, item, null)}>
            <RotateCcw aria-hidden className="size-4" />
          </IconButton>
          {details.layerId && (
            <IconButton
              label={`Delete ${details.label.toLowerCase()}`}
              onClick={() => {
                onClose();
                if (details.layerId) removeLayer(scene.id, details.layerId);
              }}
            >
              <Trash2 aria-hidden className="size-4" />
            </IconButton>
          )}
        </div>
      </div>
    </>
  );
}

/**
 * Makes the video itself editable. Click text to type on it, drag anything to
 * move it, pull a corner to resize it. 3D objects work the same way.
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
  /** Text was cleared. Stored only when typing ends, or the item would vanish mid-typing. */
  const cleared = useRef(false);
  const scenes = useEditor((state) => state.project.scenes);
  const selectedId = useEditor((state) => state.selectedId);
  const selectedItem = useEditor((state) => state.selectedItem);
  const selectItem = useEditor((state) => state.selectItem);
  const styleItem = useEditor((state) => state.styleItem);
  const updateScene = useEditor((state) => state.updateScene);
  const removeLayer = useEditor((state) => state.removeLayer);
  const format = useEditor((state) => getFormat(state.formatId));

  const scene = scenes.find(({ id }) => id === selectedId);
  const details = useMemo(
    () => (scene && selectedItem ? describeItem(scene, selectedItem) : null),
    [scene, selectedItem],
  );

  const finish = useCallback(() => {
    if (cleared.current && details) {
      if (details.layerId) removeLayer(selectedId, details.layerId);
      else updateScene(selectedId, details.write(""));
    }
    cleared.current = false;
    selectItem(null);
  }, [details, selectedId, removeLayer, updateScene, selectItem]);

  const editing = useMemo<Editing>(
    () => ({
      target: selectedItem ? { sceneId: selectedId, item: selectedItem } : null,
      text: details?.text ?? null,
      multiline: details?.multiline ?? false,
      onText: (text) => {
        cleared.current = text.trim() === "";
        if (!cleared.current && details) updateScene(selectedId, details.write(text));
      },
      onDone: finish,
    }),
    [selectedId, selectedItem, details, updateScene, finish],
  );

  // Video pixels per screen pixel.
  const perPixel = () => format.width / (root.current?.clientWidth || format.width);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    // Let the panel, the corners and the text cursor do their own thing.
    if (target.closest('[role="dialog"], [data-resize]') || target.isContentEditable) return;
    const element = target.closest<HTMLElement>("[data-item]");
    const sceneId = element?.dataset.scene;
    const item = element?.dataset.item;
    if (selectedItem && (item !== selectedItem || sceneId !== selectedId)) finish();
    if (!element || !sceneId || !item) return;
    event.preventDefault(); // no text selection while dragging
    player.current?.pause();
    const style = scenes.find(({ id }) => id === sceneId)?.styles[item] ?? DEFAULT_STYLE;
    drag.current = {
      kind: "move",
      sceneId,
      item,
      element,
      moved: false,
      pointerX: event.clientX,
      pointerY: event.clientY,
      startX: style.x,
      startY: style.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onResizeStart(event: PointerEvent) {
    if (!selectedItem || !scene) return;
    const box = findItem(root.current, selectedId, selectedItem)?.getBoundingClientRect();
    if (!box) return;
    event.preventDefault();
    drag.current = {
      kind: "resize",
      sceneId: selectedId,
      item: selectedItem,
      pointerX: event.clientX,
      pointerY: event.clientY,
      startScale: (scene.styles[selectedItem] ?? DEFAULT_STYLE).scale,
      centerX: box.left + box.width / 2,
      centerY: box.top + box.height / 2,
    };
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
    const deltaX = event.clientX - current.pointerX;
    const deltaY = event.clientY - current.pointerY;
    if (!current.moved && Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD) return;
    current.moved = true;
    const { zoom, azimuth, fixed } = current.element.dataset;
    if (fixed) return; // a car follows its road
    if (zoom && azimuth) {
      const view = { zoom: Number(zoom), azimuth: Number(azimuth) };
      const [x, z] = screenToGround(deltaX * perPixel(), deltaY * perPixel(), view);
      styleItem(current.sceneId, current.item, {
        x: Number((current.startX + x).toFixed(2)),
        y: Number((current.startY + z).toFixed(2)),
      });
      return;
    }
    // Styles are stored in design pixels, so a move looks alike in every size.
    const scale = perPixel() / designUnit(format);
    styleItem(current.sceneId, current.item, {
      x: Math.round(current.startX + deltaX * scale),
      y: Math.round(current.startY + deltaY * scale),
    });
  }

  function onPointerUp() {
    const current = drag.current;
    drag.current = null;
    if (current?.kind === "move" && !current.moved) selectItem({ sceneId: current.sceneId, item: current.item });
  }

  return (
    <div
      ref={root}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(event) => event.key === "Escape" && selectedItem && finish()}
      className="relative [&_[data-item]]:cursor-pointer [&_[data-item]]:touch-none [&_[data-item]:hover]:outline-4 [&_[data-item]:hover]:outline-offset-8 [&_[data-item]:hover]:outline-accent [&_[data-item]:hover]:outline-dashed"
      style={{ width }}
    >
      <EditingContext.Provider value={editing}>{children}</EditingContext.Provider>
      {scene && details && selectedItem && (
        <ItemPanel
          key={`${selectedId}-${selectedItem}`}
          root={root}
          scene={scene}
          item={selectedItem}
          details={details}
          onResizeStart={onResizeStart}
          onClose={finish}
        />
      )}
    </div>
  );
}
