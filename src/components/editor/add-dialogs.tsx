"use client";

import type { ReactNode } from "react";
import { Dialog } from "@/components/ui";
import { SHAPES, type Layer } from "@/core/project";
import { MODELS } from "@/video/city/models";
import { ICONS } from "@/video/icons";
import { Shape } from "@/video/shapes";

const SIZES: Record<(typeof SHAPES)[number], [width: number, height: number]> = {
  arrow: [360, 100],
  line: [360, 40],
  rectangle: [420, 260],
  circle: [280, 280],
  triangle: [300, 260],
  bubble: [440, 280],
};

function Tile({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex w-full flex-col items-center gap-2 rounded-xl border border-border bg-background p-3 text-xs font-semibold capitalize hover:border-accent"
      >
        {children}
        <span className="max-w-full truncate">{label}</span>
      </button>
    </li>
  );
}

export function ShapePicker({ onPick, onClose }: { onPick: (layer: Layer) => void; onClose: () => void }) {
  const id = () => crypto.randomUUID();
  return (
    <Dialog title="Add a shape or icon" onClose={onClose} className="max-w-2xl">
      <h3 className="text-sm font-semibold">Shapes</h3>
      <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {SHAPES.map((shape) => {
          const [width, height] = SIZES[shape];
          return (
            <Tile
              key={shape}
              label={shape}
              onClick={() => onPick({ id: id(), kind: "shape", shape, width, height, filled: false })}
            >
              <span aria-hidden className="block h-12 w-16">
                <Shape shape={shape} width={width} height={height} filled={false} />
              </span>
            </Tile>
          );
        })}
      </ul>
      <h3 className="mt-6 text-sm font-semibold">Icons</h3>
      <ul className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-7">
        {Object.entries(ICONS).map(([name, Icon]) => (
          <Tile key={name} label={name} onClick={() => onPick({ id: id(), kind: "icon", icon: name })}>
            <Icon aria-hidden className="size-7" strokeWidth={1.75} />
          </Tile>
        ))}
      </ul>
    </Dialog>
  );
}

export function CityObjectPicker({ onPick, onClose }: { onPick: (model: string) => void; onClose: () => void }) {
  return (
    <Dialog title="Add a 3D object" onClose={onClose} className="max-w-lg">
      <p className="text-sm text-muted">It lands next to where the scene goes. Then drag it anywhere in the city.</p>
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {Object.entries(MODELS).map(([model, { name }]) => (
          <Tile key={model} label={name} onClick={() => onPick(model)}>
            {null}
          </Tile>
        ))}
      </ul>
    </Dialog>
  );
}
