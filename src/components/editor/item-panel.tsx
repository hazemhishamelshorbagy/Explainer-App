"use client";

import clsx from "clsx";
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Bold,
  BringToFront,
  Copy,
  Italic,
  RotateCcw,
  SendToBack,
  Trash2,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button, IconButton, SliderInput } from "@/components/ui";
import { getFormat } from "@/core/formats";
import { DEFAULT_STYLE, type ItemStyle, type Scene } from "@/core/project";
import { FPS, sceneFrames } from "@/core/timeline";
import { fonts } from "@/scene-kit/theme";
import type { EditableItem } from "./items";
import { middlePlace } from "./on-screen";
import { useEditor } from "./store";
import { Swatches } from "./swatches";

const FONT_NAMES: Record<NonNullable<ItemStyle["font"]>, string> = {
  display: "Bricolage",
  arabic: "Cairo (Arabic)",
  serif: "Lora",
  hand: "Caveat",
  mono: "JetBrains Mono",
};
const ENTER_NAMES = {
  none: "None",
  fade: "Fade in",
  rise: "Rise up",
  slide: "Slide in",
  pop: "Pop",
  type: "Typewriter",
};
const EXIT_NAMES = { none: "None", fade: "Fade out", rise: "Rise away", slide: "Slide away", pop: "Shrink" };
const ALIGNMENTS = [
  ["left", AlignLeft],
  ["center", AlignCenter],
  ["right", AlignRight],
] as const;

const selectClass = "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm";
const percent = (value: number) => `${Math.round(value * 100)}%`;

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-semibold">{label}</span>
      {children}
    </label>
  );
}

function Toggle({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={clsx(
        "grid size-9 place-items-center rounded-lg border",
        pressed ? "border-accent bg-accent-soft text-accent" : "border-border hover:bg-accent-soft",
      )}
    >
      {children}
    </button>
  );
}

/** Everything that can be changed about the item selected on the video. */
export function ItemPanel({ scene, item, details }: { scene: Scene; item: string; details: EditableItem }) {
  const styleItem = useEditor((state) => state.styleItem);
  const selectItem = useEditor((state) => state.selectItem);
  const removeItem = useEditor((state) => state.removeItem);
  const placeEverywhere = useEditor((state) => state.placePresenterEverywhere);
  const updateLayer = useEditor((state) => state.updateLayer);
  const duplicateLayer = useEditor((state) => state.duplicateLayer);
  const reorderLayer = useEditor((state) => state.reorderLayer);

  const format = useEditor((state) => getFormat(state.formatId));

  const saved = scene.styles[item];
  const style = saved ?? DEFAULT_STYLE;
  const { kind, layer } = details;
  const is3D = kind === "3d";
  const isPresenter = kind === "presenter";
  const isTraveler = item === "3d.traveler";
  const seconds = sceneFrames(scene) / FPS;
  const change = (next: Partial<ItemStyle>) => styleItem(scene.id, item, next);
  const center = (axis: "x" | "y") => {
    const middle = middlePlace(format, scene.id, item, style);
    if (middle) change({ [axis]: middle[axis] });
  };
  const order = layer ? scene.layers.indexOf(layer) : -1;

  return (
    <section aria-label={`Edit ${details.label}`} className="space-y-5">
      <div className="flex items-center gap-2">
        <IconButton label="Back to the scene" onClick={() => selectItem(null)}>
          <ArrowLeft aria-hidden className="size-5" />
        </IconButton>
        <h3 className="min-w-0 flex-1 truncate font-bold">{details.label}</h3>
        <IconButton label="Back to original" disabled={!saved} onClick={() => styleItem(scene.id, item, null)}>
          <RotateCcw aria-hidden className="size-4" />
        </IconButton>
        <IconButton label="Delete" onClick={() => removeItem(scene.id, item)}>
          <Trash2 aria-hidden className="size-4" />
        </IconButton>
      </div>

      {kind === "text" && (
        <>
          <Row label="Font">
            <select
              className={selectClass}
              value={style.font ?? ""}
              onChange={(event) => change({ font: (event.target.value || null) as ItemStyle["font"] })}
            >
              <option value="">Original</option>
              {Object.entries(FONT_NAMES).map(([id, name]) => (
                <option key={id} value={id} style={{ fontFamily: fonts[id as keyof typeof fonts] }}>
                  {name}
                </option>
              ))}
            </select>
          </Row>
          <div className="flex gap-1.5">
            <Toggle label="Bold" pressed={style.bold === true} onClick={() => change({ bold: style.bold !== true })}>
              <Bold aria-hidden className="size-4" />
            </Toggle>
            <Toggle label="Italic" pressed={style.italic} onClick={() => change({ italic: !style.italic })}>
              <Italic aria-hidden className="size-4" />
            </Toggle>
            <span className="w-2" />
            {ALIGNMENTS.map(([align, Icon]) => (
              <Toggle
                key={align}
                label={`Align ${align}`}
                pressed={style.align === align}
                onClick={() => change({ align: style.align === align ? null : align })}
              >
                <Icon aria-hidden className="size-4" />
              </Toggle>
            ))}
          </div>
        </>
      )}

      {kind !== "image" && !isPresenter && (
        <Swatches label="Color" value={style.color} resetLabel="Original" onChange={(color) => change({ color })} />
      )}
      {kind === "text" && (
        <Swatches
          label="Box behind the text"
          value={style.background}
          resetLabel="Remove"
          onChange={(background) => change({ background })}
        />
      )}

      {layer?.kind === "shape" && (
        <>
          <Row label="Width">
            <SliderInput
              min={20}
              max={1600}
              value={layer.width}
              onChange={(width) => updateLayer(scene.id, { ...layer, width })}
            />
          </Row>
          <Row label="Height">
            <SliderInput
              min={20}
              max={1600}
              value={layer.height}
              onChange={(height) => updateLayer(scene.id, { ...layer, height })}
            />
          </Row>
          {layer.shape !== "arrow" && layer.shape !== "line" && (
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={layer.filled}
                onChange={(event) => updateLayer(scene.id, { ...layer, filled: event.target.checked })}
                className="size-4 accent-accent"
              />
              Filled
            </label>
          )}
        </>
      )}

      <Row label="Size">
        <SliderInput
          min={0.2}
          max={5}
          step={0.05}
          value={style.scale}
          format={percent}
          onChange={(scale) => change({ scale })}
        />
      </Row>
      {!isTraveler && !isPresenter && (
        <Row label="Rotate">
          <SliderInput
            min={-180}
            max={180}
            value={style.rotate}
            format={(value) => `${value}°`}
            onChange={(rotate) => change({ rotate })}
          />
        </Row>
      )}

      {!is3D && !isPresenter && (
        <>
          <Row label="Opacity">
            <SliderInput
              min={0.05}
              max={1}
              step={0.05}
              value={style.opacity}
              format={percent}
              onChange={(opacity) => change({ opacity })}
            />
          </Row>
          <div className="grid grid-cols-2 gap-3">
            <Row label="Comes in">
              <select
                className={selectClass}
                value={style.enter ?? ""}
                onChange={(event) => change({ enter: (event.target.value || null) as ItemStyle["enter"] })}
              >
                <option value="">Original</option>
                {Object.entries(ENTER_NAMES)
                  .filter(([id]) => (id !== "none" || layer) && (id !== "type" || kind === "text"))
                  .map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
              </select>
            </Row>
            <Row label="Goes out">
              <select
                className={selectClass}
                value={style.exit}
                onChange={(event) => change({ exit: event.target.value as ItemStyle["exit"] })}
              >
                {Object.entries(EXIT_NAMES).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </Row>
          </div>
          <Row label="Appears at">
            <SliderInput
              min={0}
              max={1}
              step="any"
              value={style.from}
              format={(value) => `${(value * seconds).toFixed(1)}s`}
              onChange={(from) => change({ from: Math.max(0, Math.min(from, style.until - 0.1 / seconds)) })}
            />
          </Row>
          <Row label="Disappears at">
            <SliderInput
              min={0}
              max={1}
              step="any"
              value={style.until}
              format={(value) => `${(value * seconds).toFixed(1)}s`}
              onChange={(until) => change({ until: Math.min(1, Math.max(until, style.from + 0.1 / seconds)) })}
            />
          </Row>
        </>
      )}

      {!is3D && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => center("x")}>
            <AlignCenterVertical aria-hidden className="size-4" />
            Center across
          </Button>
          <Button onClick={() => center("y")}>
            <AlignCenterHorizontal aria-hidden className="size-4" />
            Center down
          </Button>
        </div>
      )}
      {isPresenter && (
        <>
          <Button onClick={() => placeEverywhere(scene.id)}>
            <Copy aria-hidden className="size-4" />
            Use this place in every scene
          </Button>
          <p className="text-xs leading-relaxed text-muted">
            Drag it anywhere on the video. Each scene can have its own place, and the presenter glides from one to the
            next. Delete hides it in this scene only.
          </p>
        </>
      )}

      {layer && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => duplicateLayer(scene.id, layer.id)}>
            <Copy aria-hidden className="size-4" />
            Duplicate
          </Button>
          <Button disabled={order === scene.layers.length - 1} onClick={() => reorderLayer(scene.id, layer.id, 1)}>
            <BringToFront aria-hidden className="size-4" />
            Forward
          </Button>
          <Button disabled={order === 0} onClick={() => reorderLayer(scene.id, layer.id, -1)}>
            <SendToBack aria-hidden className="size-4" />
            Backward
          </Button>
        </div>
      )}
      {is3D && (
        <p className="text-xs leading-relaxed text-muted">
          Changes to 3D objects show in every city scene.
          {isTraveler && " This one follows the road, so it can't be dragged."}
        </p>
      )}
    </section>
  );
}
