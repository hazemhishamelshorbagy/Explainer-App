"use client";

import type { PlayerRef } from "@remotion/player";
import { Minus, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from "react";
import { IconButton } from "@/components/ui";
import { designUnit, getFormat } from "@/core/formats";
import { palette } from "@/scene-kit/theme";
import { describeItem, type EditableItem } from "./items";
import { DEFAULT_STYLE, useEditor } from "./store";

const DRAG_THRESHOLD = 4;
const SWATCHES = [palette.ink, palette.white, palette.coral, palette.sun, palette.blue, palette.success];

interface Drag {
  sceneId: string;
  item: string;
  pointerX: number;
  pointerY: number;
  startX: number;
  startY: number;
  moved: boolean;
}

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Keeps track of where an item is on screen while it animates, moves or changes size. */
function useItemBox(root: RefObject<HTMLElement | null>, sceneId: string, item: string): Box | null {
  const [box, setBox] = useState<Box | null>(null);
  useEffect(() => {
    let request = 0;
    const measure = () => {
      const element = root.current?.querySelector(`[data-scene="${CSS.escape(sceneId)}"][data-item="${CSS.escape(item)}"]`);
      const outer = root.current?.getBoundingClientRect();
      if (element && outer) {
        const inner = element.getBoundingClientRect();
        const next = { left: inner.left - outer.left, top: inner.top - outer.top, width: inner.width, height: inner.height };
        setBox((last) =>
          last && last.left === next.left && last.top === next.top && last.width === next.width && last.height === next.height
            ? last
            : next,
        );
      }
      request = requestAnimationFrame(measure);
    };
    measure();
    return () => cancelAnimationFrame(request);
  }, [root, sceneId, item]);
  return box;
}

function ItemPanel({ root, sceneId, item, details, onClose }: { root: RefObject<HTMLElement | null>; sceneId: string; item: string; details: EditableItem; onClose: () => void }) {
  const style = useEditor((state) => state.project.scenes.find(({ id }) => id === sceneId)?.styles[item]);
  const updateScene = useEditor((state) => state.updateScene);
  const styleItem = useEditor((state) => state.styleItem);
  const removeLayer = useEditor((state) => state.removeLayer);
  const box = useItemBox(root, sceneId, item);
  const current = style ?? DEFAULT_STYLE;
  if (!box) return null;

  const resize = (step: number) =>
    styleItem(sceneId, item, { scale: Math.min(5, Math.max(0.2, Number((current.scale + step).toFixed(2)))) });
  const input = {
    autoFocus: true,
    "aria-label": details.label,
    value: details.text ?? "",
    onFocus: (event: { currentTarget: HTMLInputElement | HTMLTextAreaElement }) => event.currentTarget.select(),
    onChange: (event: { target: HTMLInputElement | HTMLTextAreaElement }) =>
      updateScene(sceneId, details.write(event.target.value)),
    className: "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm",
  };
  // Below the item, or above it when it sits in the lower half.
  const height = root.current?.clientHeight ?? 0;
  const width = root.current?.clientWidth ?? 0;
  const above = box.top + box.height / 2 > height / 2;
  const left = Math.max(0, Math.min(box.left + box.width / 2 - 144, width - 288));

  return (
    <>
      <div aria-hidden className="pointer-events-none absolute rounded-sm outline-2 outline-offset-4 outline-accent" style={box} />
      <div
        role="dialog"
        aria-label={`Edit ${details.label}`}
        onKeyDown={(event) => event.key === "Escape" && onClose()}
        className="absolute z-20 w-72 space-y-3 rounded-xl border border-border bg-surface p-3 shadow-lg"
        style={
          above
            ? { left, bottom: Math.min(height - box.top + 14, height - 180) }
            : { left, top: Math.min(box.top + box.height + 14, height - 180) }
        }
      >
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold">{details.label}</p>
          <IconButton label="Close" className="size-7" onClick={onClose}>
            <X aria-hidden className="size-4" />
          </IconButton>
        </div>
        {details.text !== null && (details.multiline ? <textarea rows={3} {...input} /> : <input type="text" {...input} />)}
        {details.text !== null && (
          <div className="flex items-center gap-1.5" role="group" aria-label="Color">
            {SWATCHES.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Color ${color}`}
                aria-pressed={current.color === color}
                onClick={() => styleItem(sceneId, item, { color })}
                className="size-7 rounded-full border border-border aria-pressed:ring-2 aria-pressed:ring-accent"
                style={{ background: color }}
              />
            ))}
            <input
              type="color"
              aria-label="Any color"
              value={current.color ?? palette.ink}
              onChange={(event) => styleItem(sceneId, item, { color: event.target.value })}
              className="h-7 w-9 rounded border border-border bg-surface"
            />
          </div>
        )}
        <div className="flex items-center gap-1">
          <IconButton label="Smaller" onClick={() => resize(-0.1)}>
            <Minus aria-hidden className="size-4" />
          </IconButton>
          <span className="w-12 text-center text-sm tabular-nums">{Math.round(current.scale * 100)}%</span>
          <IconButton label="Bigger" onClick={() => resize(0.1)}>
            <Plus aria-hidden className="size-4" />
          </IconButton>
          <span className="flex-1" />
          <IconButton label="Undo position, size and color" disabled={!style} onClick={() => styleItem(sceneId, item, null)}>
            <RotateCcw aria-hidden className="size-4" />
          </IconButton>
          {details.layerId && (
            <IconButton
              label={`Delete ${details.label.toLowerCase()}`}
              onClick={() => {
                if (details.layerId) removeLayer(sceneId, details.layerId);
                onClose();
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

/** Makes the video itself editable: click an item to change it, drag it to move it. */
export function VideoCanvas({ player, width, children }: { player: RefObject<PlayerRef | null>; width: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const scenes = useEditor((state) => state.project.scenes);
  const selectedId = useEditor((state) => state.selectedId);
  const selectedItem = useEditor((state) => state.selectedItem);
  const selectItem = useEditor((state) => state.selectItem);
  const styleItem = useEditor((state) => state.styleItem);
  const format = useEditor((state) => getFormat(state.formatId));

  const scene = scenes.find(({ id }) => id === selectedId);
  const details = scene && selectedItem ? describeItem(scene, selectedItem) : null;

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const target = event.target as Element;
    if (target.closest('[role="dialog"]')) return;
    const element = target.closest<HTMLElement>("[data-item]");
    const sceneId = element?.dataset.scene;
    const item = element?.dataset.item;
    if (!sceneId || !item) {
      selectItem(null);
      return;
    }
    event.preventDefault(); // no text selection while dragging
    player.current?.pause();
    const style = scenes.find(({ id }) => id === sceneId)?.styles[item] ?? DEFAULT_STYLE;
    drag.current = { sceneId, item, pointerX: event.clientX, pointerY: event.clientY, startX: style.x, startY: style.y, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || !root.current) return;
    const deltaX = event.clientX - current.pointerX;
    const deltaY = event.clientY - current.pointerY;
    if (!current.moved && Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD) return;
    current.moved = true;
    // Styles are stored in design pixels, so a move looks alike in every size.
    const perPixel = format.width / root.current.clientWidth / designUnit(format);
    styleItem(current.sceneId, current.item, {
      x: Math.round(current.startX + deltaX * perPixel),
      y: Math.round(current.startY + deltaY * perPixel),
    });
  }

  function onPointerUp() {
    const current = drag.current;
    drag.current = null;
    if (current && !current.moved) selectItem({ sceneId: current.sceneId, item: current.item });
  }

  return (
    <div
      ref={root}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (drag.current = null)}
      className="relative [&_[data-item]]:cursor-move [&_[data-item]]:touch-none [&_[data-item]:hover]:outline-4 [&_[data-item]:hover]:outline-offset-8 [&_[data-item]:hover]:outline-accent [&_[data-item]:hover]:outline-dashed"
      style={{ width }}
    >
      {children}
      {details && selectedItem && (
        <ItemPanel
          key={`${selectedId}-${selectedItem}`}
          root={root}
          sceneId={selectedId}
          item={selectedItem}
          details={details}
          onClose={() => selectItem(null)}
        />
      )}
    </div>
  );
}
