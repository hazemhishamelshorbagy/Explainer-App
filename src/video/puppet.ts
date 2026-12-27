import type { PuppetRig } from "@/core/project";
import type { Mouth } from "@/core/speech";
import type { Expression } from "./acting";

type Pose = Expression & Mouth;
type Point = { x: number; y: number };

const between = (value: number, from: number, to: number) => {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** 1 up to `full` away from the middle, fading to 0 at `none`. */
const around = (distance: number, full: number, none: number) => 1 - between(Math.abs(distance), full, none);

/** How far each point of the picture moves for an expression. Smooth everywhere, so nothing tears. */
export function bend(rig: PuppetRig, pose: Expression & Pick<Mouth, "wide">, { x, y }: Point): Point {
  const { mouth, eyes, chin } = rig;
  const size = mouth.width;
  let dx = 0;
  let dy = 0;

  // The middle of the face moves more than its edge, which looks like a head turning.
  const eyeLine = eyes[0]?.y ?? mouth.y - size * 0.9;
  const middle = (eyeLine + mouth.y) / 2;
  const depth = around(Math.hypot((x - mouth.x) / (size * 1.02), (y - middle) / ((chin - middle) * 1.0)), 0.1, 1);
  dx += pose.turn * size * 0.13 * depth;
  dy += pose.nod * size * 0.1 * depth;

  for (const eye of eyes) {
    const wide = eye.width;
    const outward = eye.x < mouth.x ? -1 : 1;
    const side = ((x - eye.x) / wide) * outward; // -1 is toward the nose
    const up = (eye.y - y) / wide;
    const inner = 1 - between(side, -0.75, 0.55);
    const raise =
      pose.brows * 0.13 + Math.max(0, pose.oneBrow * outward) * 0.13 + pose.innerBrows * (0.26 * inner - 0.08);
    const height = Math.max(-0.05, Math.min(0.19, raise));
    // 1 on the lashes, about 1.4 on the fold above them and 2 under the eyebrow. Only the plain skin
    // between the last two stretches, so the eyebrows never pull the eye out of shape. Lowered ones
    // need more room, or the skin would fold.
    const fromEye = Math.hypot(side / 0.5, up / 0.25);
    const brow =
      (height > 0 ? between(fromEye, 1.52, 1.85) : between(fromEye, 1.1, 1.95)) *
      between(up, -0.1, 0.24) *
      around(up - 0.66, 0.34, 1.05) *
      around(side, 0.72, 1.12);
    dy -= brow * wide * height;

    // The whole eye moves or grows as one piece, so the pupil stays round.
    const iris = around(side + 0.1, 0.25, 0.48) * around(up, 0.24, 0.38);
    dx += pose.lookX * wide * 0.075 * iris;
    dy += pose.lookY * wide * 0.02 * iris;
    if (pose.eyes > 0) {
      const grow = pose.eyes * 0.1 * (1 - between(Math.hypot(side / 0.5, up / 0.27), 1.1, 1.9));
      dx += (x - eye.x) * grow;
      dy += (y - eye.y) * grow;
    } else dy += pose.eyes * wide * 0.055 * around(side, 0.3, 0.62) * around(up + 0.34, 0.1, up > -0.34 ? 0.24 : 0.5);
  }

  const across = (x - mouth.x) / (size / 2);
  const below = (y - mouth.y) / size;
  const lips = around(below, 0.14, below < 0 ? 0.42 : 0.55);
  const corner = Math.min(1, across ** 2) * around(across, 1.05, 1.85);
  dy -= pose.smile * size * (pose.smile > 0 ? 0.1 : 0.13) * corner * lips;
  const stretch = pose.smile * 0.1 + (pose.wide - 0.5) * 0.16;
  dx += Math.max(-1, Math.min(1, across)) * (size / 2) * stretch * around(across, 1, 1.85) * lips;
  return { x: x + dx, y: y + dy };
}

/** The same face parts, where the expression has moved them. */
function moveRig(rig: PuppetRig, pose: Pose): PuppetRig {
  const { mouth, eyes, chin } = rig;
  const left = bend(rig, pose, { x: mouth.x - mouth.width / 2, y: mouth.y });
  const right = bend(rig, pose, { x: mouth.x + mouth.width / 2, y: mouth.y });
  const middle = bend(rig, pose, { x: mouth.x, y: mouth.y + mouth.curve });
  const y = (left.y + right.y) / 2;
  return {
    ...rig,
    mouth: { x: (left.x + right.x) / 2, y, width: right.x - left.x, curve: middle.y - y },
    eyes: eyes.map((eye) => {
      const still = { ...pose, lookX: 0, lookY: 0 };
      const at = (dx: number, dy: number) =>
        bend(rig, still, { x: eye.x + (dx * eye.width) / 2, y: eye.y + (dy * eye.height) / 2 });
      const [top, bottom, left, right] = [at(0, -1), at(0, 1), at(-1, 0), at(1, 0)];
      return {
        x: (left.x + right.x) / 2,
        y: (top.y + bottom.y) / 2,
        width: right.x - left.x,
        height: bottom.y - top.y,
      };
    }),
    chin: bend(rig, pose, { x: mouth.x, y: chin }).y,
  };
}

/** Draws the picture in small tiles, each moved and slanted to follow `bend`. */
function drawBent(target: CanvasRenderingContext2D, picture: CanvasImageSource, rig: PuppetRig, pose: Pose) {
  const { mouth, eyes, chin, width, height } = rig;
  target.drawImage(picture, 0, 0, width, height);
  const tile = Math.max(4, Math.round(mouth.width / 22));
  const eye = eyes[0] ?? { y: mouth.y - mouth.width, width: mouth.width / 2 };
  const left = Math.max(0, Math.floor(mouth.x - mouth.width * 1.2));
  const top = Math.max(0, Math.floor(eye.y - eye.width * 1.8));
  const columns = Math.ceil(Math.min(width - left, mouth.width * 2.4) / tile);
  const rows = Math.ceil(Math.min(height - top, chin + tile - top) / tile);
  const corners = Array.from({ length: rows + 1 }, (_, row) =>
    Array.from({ length: columns + 1 }, (_, column) =>
      bend(rig, pose, { x: left + column * tile, y: top + row * tile }),
    ),
  );
  const drawTile = (x: number, y: number, size: number, [a, b, c, d]: Point[]) => {
    const still = [a, b, c, d].every(
      (to, i) => Math.abs(to.x - x - (i % 2) * size) < 0.02 && Math.abs(to.y - y - (i > 1 ? size : 0)) < 0.02,
    );
    if (still) return;
    // A slanted tile only fits three of its corners. Where the fourth is off, smaller tiles leave no gaps.
    const gap = Math.hypot(a.x + d.x - b.x - c.x, a.y + d.y - b.y - c.y);
    if (gap > 0.3 && size > 1.5) {
      const half = size / 2;
      const [north, west, middle, east, south] = [
        [half, 0],
        [0, half],
        [half, half],
        [size, half],
        [half, size],
      ].map(([dx, dy]) => bend(rig, pose, { x: x + dx, y: y + dy }));
      drawTile(x, y, half, [a, north, west, middle]);
      drawTile(x + half, y, half, [north, b, middle, east]);
      drawTile(x, y + half, half, [west, middle, c, south]);
      drawTile(x + half, y + half, half, [middle, east, south, d]);
      return;
    }
    target.setTransform((b.x - a.x) / size, (b.y - a.y) / size, (c.x - a.x) / size, (c.y - a.y) / size, a.x, a.y);
    // A little more than the tile hides the seams.
    const w = Math.min(size + 0.7, width - x);
    const h = Math.min(size + 0.7, height - y);
    target.drawImage(picture, x, y, w, h, 0, 0, w, h);
  };
  target.save();
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++)
      drawTile(left + column * tile, top + row * tile, tile, [
        corners[row][column],
        corners[row][column + 1],
        corners[row + 1][column],
        corners[row + 1][column + 1],
      ]);
  target.restore();
}

const INK = "#24100f";

/** Share of the mouth's width that the lower lip drops when fully open. */
const MAX_DROP = 0.3;

/** Copies one column of the picture, stretched from one vertical range to another. */
function column(
  target: CanvasRenderingContext2D,
  picture: CanvasImageSource,
  x: number,
  [fromTop, fromBottom]: [number, number],
  [toTop, toBottom]: [number, number],
): void {
  if (toBottom - toTop < 0.5 || fromBottom - fromTop < 0.5) return;
  // A little overlap hides the seams between columns and ranges.
  target.drawImage(picture, x, fromTop, 1, fromBottom - fromTop, x, toTop, 1.6, toBottom - toTop + 0.6);
}

/** Opens the mouth and closes the eyes by stretching the picture itself, so it keeps the artist's style. */
function drawFace(target: CanvasRenderingContext2D, picture: CanvasImageSource, rig: PuppetRig, pose: Pose) {
  const { mouth, eyes, chin } = rig;
  const half = mouth.width / 2;
  const drop = pose.open * mouth.width * MAX_DROP;
  const jawHalf = mouth.width;
  const inMouth = (x: number) => Math.max(0, 1 - ((x - mouth.x) / half) ** 2);
  const lipLine = (x: number) => mouth.y + mouth.curve * inMouth(x);
  const lipDrop = (x: number) => drop * inMouth(x) ** 0.7;
  const neck = chin + mouth.width * 0.45;

  target.drawImage(picture, 0, 0, rig.width, rig.height);
  if (drop > 0.5) {
    for (let x = Math.ceil(mouth.x - jawHalf); x <= mouth.x + jawHalf; x++) {
      const across = Math.cos((((x - mouth.x) / jawHalf) * Math.PI) / 2) ** 2;
      const jaw = drop * 0.5 * across;
      const line = lipLine(x);
      column(target, picture, x, [line, chin], [line + lipDrop(x), chin + jaw]);
      column(target, picture, x, [chin, neck], [chin + jaw, neck]);
    }
    const trace = (offset: (x: number) => number, reverse = false) => {
      for (let i = 0; i <= 40; i++) {
        const x = mouth.x + half * ((reverse ? 40 - i : i) / 20 - 1);
        target.lineTo(x, lipLine(x) + offset(x));
      }
    };
    target.save();
    target.beginPath();
    trace(() => 0);
    trace(lipDrop, true);
    target.closePath();
    target.fillStyle = "#5a1a22";
    target.fill();
    target.clip();
    target.fillStyle = "#d9606b";
    target.beginPath();
    target.ellipse(mouth.x, mouth.y + mouth.curve + drop * 1.12, half * 0.55, drop * 0.42, 0, 0, Math.PI * 2);
    target.fill();
    target.beginPath();
    trace(() => 0);
    trace((x) => Math.min(mouth.width * 0.1, drop * 0.42) * inMouth(x) ** 0.4, true);
    target.fillStyle = "#fffaf2";
    target.fill();
    target.restore();
    target.beginPath();
    trace(() => 0);
    trace(lipDrop, true);
    target.closePath();
    target.strokeStyle = INK;
    target.lineWidth = mouth.width * 0.022;
    target.lineJoin = "round";
    target.stroke();
  }

  if (pose.blink > 0.02) for (const eye of eyes) closeEye(target, picture, eye, pose.blink);
}

/** Lowers the eyelid over the eye: plain skin with the lashes on its edge. */
function closeEye(
  target: CanvasRenderingContext2D,
  picture: CanvasImageSource,
  eye: PuppetRig["eyes"][number],
  blink: number,
) {
  const half = eye.width * 0.475;
  const lash = eye.width * 0.065;
  const corner = eye.y + eye.height * 0.16;
  const steps = Array.from({ length: 41 }, (_, i) => i / 20 - 1);
  const arc = (t: number) => Math.max(0, 1 - t * t) ** 0.62;
  const open = (t: number) => corner - eye.height * 0.62 * arc(t);
  const closed = (t: number) => corner + eye.height * 0.3 * arc(t);
  const lid = (t: number) => open(t) + (closed(t) - open(t)) * blink;
  const outline = (from: (t: number) => number, to: (t: number) => number) => {
    target.beginPath();
    for (const t of steps) target.lineTo(eye.x + t * half, from(t));
    for (const t of steps.toReversed()) target.lineTo(eye.x + t * half, to(t));
    target.closePath();
  };

  target.save();
  // A little wider and rounder than the lid, to cover the drawn lashes completely.
  const cover = (t: number) => Math.max(0, 1 - (t * 0.97) ** 2) ** 0.42;
  outline((t) => corner - (eye.height * 0.62 + lash * 0.9) * cover(t), lid);
  target.clip();
  // The clean skin just above the lashes, spread over the whole lid.
  const skin = { x: eye.x - eye.width * 0.04, y: open(0) - eye.width * 0.075 };
  target.drawImage(
    picture,
    skin.x,
    skin.y,
    eye.width * 0.08,
    eye.width * 0.02,
    eye.x - half - 2,
    eye.y - eye.height,
    half * 2 + 4,
    eye.height * 2,
  );
  target.restore();
  // Thick in the middle and thin at the corners, like the drawn ones.
  outline(
    (t) => lid(t) - lash * 0.5 * arc(t),
    (t) => lid(t) + lash * 0.5 * arc(t),
  );
  target.fillStyle = INK;
  target.fill();
}

/** Keeps only what is above `edge` (or below it), fading out over `fade` pixels. */
function keep(context: CanvasRenderingContext2D, part: "above" | "below", edge: number, fade: number) {
  const { width, height } = context.canvas;
  const gradient = context.createLinearGradient(0, edge, 0, edge + fade);
  gradient.addColorStop(0, part === "above" ? "#000" : "transparent");
  gradient.addColorStop(1, part === "above" ? "transparent" : "#000");
  context.globalCompositeOperation = "destination-in";
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = "source-over";
}

type Layers = Record<"face" | "head" | "body" | "whole", CanvasRenderingContext2D>;
const layersOf = new WeakMap<HTMLCanvasElement, Layers>();

/** Work space for one canvas, kept between frames. */
function getLayers(canvas: HTMLCanvasElement, { width, height }: PuppetRig): Layers {
  const create = () => {
    const context = document.createElement("canvas").getContext("2d")!;
    context.canvas.width = width;
    context.canvas.height = height;
    return context;
  };
  let layers = layersOf.get(canvas);
  if (layers?.whole.canvas.width !== width || layers.whole.canvas.height !== height) {
    layers = { face: create(), head: create(), body: create(), whole: create() };
    layersOf.set(canvas, layers);
  }
  for (const context of Object.values(layers)) context.clearRect(0, 0, width, height);
  return layers;
}

/** The head turns on its neck, over a body that stays. */
function drawPerson({ face, head, body, whole }: Layers, picture: CanvasImageSource, rig: PuppetRig, pose: Pose) {
  const { mouth, chin, width, height } = rig;
  const fade = mouth.width * 0.35;
  // Below the mouth the head is only as wide as the jaw, so the shoulders don't turn with it.
  head.save();
  head.beginPath();
  head.rect(0, 0, width, mouth.y);
  head.rect(mouth.x - mouth.width * 1.12, mouth.y - 1, mouth.width * 2.24, height);
  head.clip();
  drawBent(face, picture, rig, pose);
  drawFace(head, face.canvas, moveRig(rig, pose), pose);
  head.restore();
  keep(head, "above", chin + mouth.width * 0.12, fade);
  body.drawImage(picture, 0, 0, width, height);
  keep(body, "below", chin - mouth.width * 0.22, fade * 0.4);

  const neck = chin + mouth.width * 0.2;
  whole.drawImage(body.canvas, 0, 0);
  whole.save();
  whole.translate(mouth.x, neck - (pose.lift * mouth.width) / 56);
  whole.rotate((pose.tilt * Math.PI) / 180);
  whole.drawImage(head.canvas, -mouth.x, -neck);
  whole.restore();
}

/** The size of the drawing, the same as the built-in character's. */
export const FRAME = { width: 240, height: 270 };
const CIRCLE = { x: 120, y: 150, radius: 110 };

/** Draws the person standing out of a circle, like the built-in character. */
export function drawPuppet(
  target: CanvasRenderingContext2D,
  picture: CanvasImageSource,
  rig: PuppetRig,
  pose: Pose,
  colors: { background: string; ring: string },
) {
  const layers = getLayers(target.canvas, rig);
  drawPerson(layers, picture, rig, pose);
  const { x, y, radius } = CIRCLE;
  const scale = target.canvas.width / FRAME.width;
  const size = 56 / rig.mouth.width; // the same mouth, and so the same head, whatever the picture's size
  target.setTransform(scale, 0, 0, scale, 0, 0);
  target.clearRect(0, 0, FRAME.width, FRAME.height);
  target.fillStyle = colors.background;
  target.beginPath();
  target.arc(x, y, radius, 0, Math.PI * 2);
  target.fill();
  target.save();
  target.beginPath();
  target.rect(x - radius, 0, radius * 2, y);
  target.arc(x, y, radius, 0, Math.PI);
  target.clip();
  target.imageSmoothingQuality = "high";
  target.drawImage(
    layers.whole.canvas,
    x - rig.mouth.x * size,
    208 - rig.chin * size,
    rig.width * size,
    rig.height * size,
  );
  target.restore();
  target.beginPath();
  target.arc(x, y, radius, 0, Math.PI);
  target.strokeStyle = colors.ring;
  target.lineWidth = 9;
  target.lineCap = "round";
  target.stroke();
}

/** A first guess for a face looking straight ahead, in the middle of the picture. */
export function guessRig(width: number, height: number): PuppetRig {
  const eye = { y: height * 0.384, width: width * 0.092, height: width * 0.046 };
  return {
    width,
    height,
    mouth: { x: width * 0.499, y: height * 0.538, width: width * 0.174, curve: width * 0.0176 },
    eyes: [
      { ...eye, x: width * 0.414 },
      { ...eye, x: width * 0.586 },
    ],
    chin: height * 0.671,
  };
}
