"use client";

import { useRef, useState } from "react";
import { LabeledField, SliderInput } from "@/components/ui";
import { api } from "@/core/api";
import type { Presenter, PuppetRig } from "@/core/project";

type Point = { x: number; y: number };
type Picture = NonNullable<Presenter["picture"]>;

/** The dots on the picture. Each knows where it is and what dragging it changes. */
const HANDLES: { name: string; get: (rig: PuppetRig) => Point; move: (rig: PuppetRig, to: Point) => PuppetRig }[] = [
  {
    name: "Left corner of the mouth",
    get: ({ mouth }) => ({ x: mouth.x - mouth.width / 2, y: mouth.y }),
    move: (rig, { x, y }) => resizeMouth(rig, x, rig.mouth.x + rig.mouth.width / 2, y),
  },
  {
    name: "Right corner of the mouth",
    get: ({ mouth }) => ({ x: mouth.x + mouth.width / 2, y: mouth.y }),
    move: (rig, { x, y }) => resizeMouth(rig, rig.mouth.x - rig.mouth.width / 2, x, y),
  },
  {
    name: "Middle of the lips",
    get: ({ mouth }) => ({ x: mouth.x, y: mouth.y + mouth.curve }),
    move: (rig, { y }) => ({ ...rig, mouth: { ...rig.mouth, curve: y - rig.mouth.y } }),
  },
  ...[0, 1].map((index) => ({
    name: index === 0 ? "Left eye" : "Right eye",
    get: ({ eyes }: PuppetRig) => eyes[index],
    move: (rig: PuppetRig, to: Point) => ({
      ...rig,
      eyes: rig.eyes.map((eye, i) => (i === index ? { ...eye, ...to } : eye)),
    }),
  })),
  {
    name: "Chin",
    get: ({ mouth, chin }) => ({ x: mouth.x, y: chin }),
    move: (rig, { y }) => ({ ...rig, chin: Math.max(y, rig.mouth.y + rig.mouth.width * 0.3) }),
  },
];

function resizeMouth(rig: PuppetRig, left: number, right: number, y: number): PuppetRig {
  const width = Math.max(rig.width * 0.03, right - left);
  return { ...rig, mouth: { ...rig.mouth, x: (left + right) / 2, y, width } };
}

/** Shows the app where the mouth, eyes and chin are on your picture. */
export function PuppetSetup({ picture, onChange }: { picture: Picture; onChange: (picture: Picture) => void }) {
  const { file, rig } = picture;
  const box = useRef<HTMLDivElement>(null);
  const [dragged, setDragged] = useState<number | null>(null);
  const change = (next: PuppetRig) => onChange({ file, rig: next });
  const move = (index: number, { x, y }: Point) =>
    change(
      HANDLES[index].move(rig, {
        x: Math.max(0, Math.min(rig.width, x)),
        y: Math.max(0, Math.min(rig.height, y)),
      }),
    );

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Drag the dots onto the corners of the mouth, the middle of the line between the lips, the center of each eye,
        and the bottom of the chin.
      </p>
      <div
        ref={box}
        className="relative touch-none overflow-hidden rounded-lg border border-border bg-background select-none"
        onPointerMove={(event) => {
          if (dragged === null || !box.current) return;
          const { left, top, width } = box.current.getBoundingClientRect();
          const scale = rig.width / width;
          move(dragged, { x: (event.clientX - left) * scale, y: (event.clientY - top) * scale });
        }}
        onPointerUp={() => setDragged(null)}
        onPointerCancel={() => setDragged(null)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a local file that needs no optimizing */}
        <img src={`${api.imageBaseUrl}/${file}`} alt="Your cartoon" draggable={false} className="block w-full" />
        {HANDLES.map(({ name, get }, index) => {
          const { x, y } = get(rig);
          return (
            <button
              key={name}
              type="button"
              aria-label={`${name}. Move it with the arrow keys.`}
              title={name}
              onPointerDown={(event) => {
                box.current?.setPointerCapture(event.pointerId);
                setDragged(index);
              }}
              onKeyDown={(event) => {
                const step = (event.shiftKey ? 0.01 : 0.002) * rig.width;
                const steps: Record<string, Point> = {
                  ArrowLeft: { x: x - step, y },
                  ArrowRight: { x: x + step, y },
                  ArrowUp: { x, y: y - step },
                  ArrowDown: { x, y: y + step },
                };
                const to = steps[event.key];
                if (!to) return;
                event.preventDefault();
                move(index, to);
              }}
              className="absolute size-4 -translate-1/2 cursor-grab rounded-full border-2 border-white bg-accent/70 shadow"
              style={{ left: `${(x / rig.width) * 100}%`, top: `${(y / rig.height) * 100}%` }}
            />
          );
        })}
      </div>
      <LabeledField label="Eye size">
        {({ id }) => (
          <SliderInput
            id={id}
            min={0.02}
            max={0.25}
            step={0.002}
            value={rig.eyes[0].width / rig.width}
            format={(value) => `${Math.round(value * 100)}%`}
            onChange={(share) =>
              change({
                ...rig,
                eyes: rig.eyes.map((eye) => ({
                  ...eye,
                  width: share * rig.width,
                  height: (eye.height / eye.width) * share * rig.width,
                })),
              })
            }
          />
        )}
      </LabeledField>
    </div>
  );
}
