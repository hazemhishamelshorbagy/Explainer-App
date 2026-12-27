import type { PuppetRig } from "@/core/project";

export interface PuppetPose {
  /** 0 to 1. */
  open: number;
  /** 1 is eyes closed. */
  blink: number;
  /** Radians. */
  tilt: number;
  /** Pixels of the picture, up. */
  lift: number;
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
function drawFace(target: CanvasRenderingContext2D, picture: CanvasImageSource, rig: PuppetRig, pose: PuppetPose) {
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

  if (pose.blink > 0.02) {
    for (const eye of eyes) {
      const lash = eye.height * 0.16;
      const lids: [number, number][] = [];
      for (let x = Math.ceil(eye.x - eye.width / 2); x <= eye.x + eye.width / 2; x++) {
        const arc = Math.sqrt(Math.max(0, 1 - ((x - eye.x) / (eye.width / 2)) ** 2));
        const corner = eye.y + eye.height * 0.18;
        const top = corner - eye.height * 0.68 * arc;
        const bottom = corner + eye.height * 0.32 * arc;
        const lid = top + (bottom - lash * 0.6 - top) * pose.blink;
        const skin = eye.height * 0.09;
        column(target, picture, x, [top - skin, top - 1], [top - skin, lid]);
        lids.push([x, lid]);
      }
      target.beginPath();
      lids.forEach(([x, y]) => target.lineTo(x, y));
      target.strokeStyle = INK;
      target.lineWidth = lash;
      target.lineCap = "round";
      target.lineJoin = "round";
      target.stroke();
    }
  }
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

type Layers = Record<"head" | "body" | "whole", CanvasRenderingContext2D>;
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
    layers = { head: create(), body: create(), whole: create() };
    layersOf.set(canvas, layers);
  }
  for (const context of Object.values(layers)) context.clearRect(0, 0, width, height);
  return layers;
}

/** The head turns on its neck, over a body that stays. */
function drawPerson({ head, body, whole }: Layers, picture: CanvasImageSource, rig: PuppetRig, pose: PuppetPose) {
  const { mouth, chin, width, height } = rig;
  const fade = mouth.width * 0.35;
  // Below the mouth the head is only as wide as the jaw, so the shoulders don't turn with it.
  head.save();
  head.beginPath();
  head.rect(0, 0, width, mouth.y);
  head.rect(mouth.x - mouth.width * 1.12, mouth.y - 1, mouth.width * 2.24, height);
  head.clip();
  drawFace(head, picture, rig, pose);
  head.restore();
  keep(head, "above", chin + mouth.width * 0.12, fade);
  body.drawImage(picture, 0, 0, width, height);
  keep(body, "below", chin - mouth.width * 0.22, fade * 0.4);

  const neck = chin + mouth.width * 0.2;
  whole.drawImage(body.canvas, 0, 0);
  whole.save();
  whole.translate(mouth.x, neck - pose.lift);
  whole.rotate(pose.tilt);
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
  pose: PuppetPose,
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
