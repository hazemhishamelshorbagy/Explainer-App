import { random } from "remotion";
import type { Beat, Feeling } from "@/core/feelings";

/** What the face does besides talking. 0 everywhere is the face as it was drawn. */
export interface Expression {
  /** Both eyebrows, from -1 (down) to 1 (up). */
  brows: number;
  /** One eyebrow higher than the other, from -1 (left) to 1 (right). */
  oneBrow: number;
  /** Inner ends of the eyebrows, from -1 (down, stern) to 1 (up, worried). */
  innerBrows: number;
  /** From -1 (sad) to 1 (big smile). */
  smile: number;
  /** From -1 (narrow, as in a real smile) to 1 (wide open). */
  eyes: number;
  /** Where the eyes look, from -1 to 1: right and down are positive. */
  lookX: number;
  lookY: number;
  /** The head, from -1 to 1: turned to the right and down are positive. */
  turn: number;
  nod: number;
  /** Degrees. */
  tilt: number;
  lift: number;
  /** 1 is eyes closed. */
  blink: number;
}

export const RESTING: Expression = {
  brows: 0,
  oneBrow: 0,
  innerBrows: 0,
  smile: 0,
  eyes: 0,
  lookX: 0,
  lookY: 0,
  turn: 0,
  nod: 0,
  tilt: 0,
  lift: 0,
  blink: 0,
};

const FACES: Record<Feeling, Partial<Expression>> = {
  calm: { smile: 0.1 },
  happy: { smile: 0.8, eyes: -0.6, brows: 0.25, lift: 2 },
  excited: { smile: 1, eyes: 0.25, brows: 0.8, lift: 5 },
  surprised: { smile: -0.15, eyes: 1, brows: 1, lift: 4, nod: -0.4 },
  curious: { oneBrow: 0.9, brows: 0.35, tilt: 5, smile: 0.1, turn: 0.25, eyes: 0.2 },
  serious: { innerBrows: -0.75, brows: -0.35, smile: -0.45, eyes: -0.25, nod: 0.3 },
  worried: { innerBrows: 1, brows: 0.15, smile: -0.8, eyes: 0.25, tilt: -3, nod: 0.2 },
};

const parts = Object.keys(RESTING) as (keyof Expression)[];
const limit = (value: number) => Math.max(-1, Math.min(1, value));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Goes from one random value to the next, moving for `move` frames and then holding still. */
function wander(frame: number, name: string, every: number, move: number): number {
  const turn = Math.floor(frame / every);
  const at = (index: number) => random(`${name}-${index}`) * 2 - 1;
  return at(turn - 1) + (at(turn) - at(turn - 1)) * smooth(Math.min(1, (frame - turn * every) / move));
}

const BLINK_EVERY = 95;
/** Blinks come at uneven times, but the same ones in every render. */
function blinkAt(frame: number): number {
  const turn = Math.floor(frame / BLINK_EVERY);
  const start = turn * BLINK_EVERY + random(`blink-${turn}`) * (BLINK_EVERY - 24);
  const once = (from: number) => Math.max(0, 1 - Math.abs(frame - from - 3) / 3);
  return Math.max(once(start), random(`twice-${turn}`) > 0.75 ? once(start + 9) : 0);
}

const EASE = 7;
/** The feeling of the moment, melting into the next one instead of jumping. */
function feelingAt(at: number, beats: Beat[]): Expression {
  const face = { ...RESTING };
  let total = 0;
  for (let offset = -EASE; offset <= EASE; offset++) {
    const weight = EASE + 1 - Math.abs(offset);
    // A little early: a face changes just before the words come.
    const beat = beats.findLast(({ from }) => from <= at + offset + 4) ?? beats[0];
    for (const part of parts) face[part] += (FACES[beat.feeling][part] ?? 0) * weight;
    total += weight;
  }
  for (const part of parts) face[part] /= total;
  return face;
}

/** The whole performance in one frame: feeling, stressed words, and the small moves nobody plans. */
export function act({
  frame,
  at,
  beats,
  stresses,
  energy,
}: {
  /** In the video. */
  frame: number;
  /** In the scene. */
  at: number;
  beats: Beat[];
  /** Frames of the scene, from `findStresses`. */
  stresses: number[];
  /** How loud the voice is around now, from 0 to 1. */
  energy: number;
}): Expression {
  const face = feelingAt(at, beats);
  for (const stress of stresses) {
    const since = at - stress + 5;
    if (since <= 0 || since >= 22) continue;
    const push = since < 6 ? smooth(since / 6) : 1 - smooth((since - 6) / 16);
    // Not every stressed word gets the same gesture, or it looks like a machine.
    const gesture = random(`gesture-${frame - at}-${stress}`);
    if (gesture < 0.7) face.brows += push * 0.55;
    if (gesture > 0.35) face.nod += push * 0.8;
    if (gesture > 0.75) face.tilt += push * (gesture > 0.87 ? 3 : -3);
  }
  const look = wander(frame, "look", 47, 4);
  // Mostly into the camera, with short looks away.
  const away = Math.abs(look) > 0.55 ? look : 0;
  face.lookX += away * 0.8;
  face.lookY += Math.abs(away) * wander(frame, "look-y", 47, 4) * 0.5;
  face.turn += wander(frame, "turn", 71, 26) * 0.55 + away * 0.15;
  face.nod += wander(frame, "nod", 53, 24) * 0.25;
  face.tilt += wander(frame, "tilt", 83, 30) * (1.2 + energy * 2.5);
  face.lift += Math.sin(frame / 19) * 0.8 + energy * 4;
  face.blink = blinkAt(frame);
  for (const part of parts) if (part !== "tilt" && part !== "lift") face[part] = limit(face[part]);
  return face;
}
