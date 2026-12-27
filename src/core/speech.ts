import { FPS } from "./timeline";
import { readWav } from "./wav";

/** The mouth in one frame, both from 0 to 1. */
export interface Mouth {
  open: number;
  /** Narrow for deep sounds ("oo"), wide for sharp ones ("ee", "s"). */
  wide: number;
}

export const CLOSED_MOUTH: Mouth = { open: 0, wide: 0.5 };

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const round = (value: number) => Math.round(value * 100) / 100;
/** Quieter than this is background noise, even if nothing in the recording is louder. */
const SILENCE = 0.01;

/**
 * Reads mouth shapes from a recording, one per video frame. Loudness opens the
 * mouth, and how sharp the sound is stretches it. No speech recognition, so it
 * works in every language.
 */
export function readMouths(wav: ArrayBuffer): Mouth[] {
  const audio = readWav(wav);
  if (!audio) return [];
  const { samples, sampleRate } = audio;
  const step = sampleRate / FPS;
  const frames = Array.from({ length: Math.ceil(samples.length / step) }, (_, index) => {
    const part = samples.subarray(Math.floor(index * step), Math.floor((index + 1) * step));
    let energy = 0;
    let crossings = 0;
    part.forEach((sample, i) => {
      energy += sample * sample;
      if (i > 0 && sample >= 0 !== part[i - 1] >= 0) crossings++;
    });
    const hertz = (crossings / 2 / Math.max(1, part.length)) * sampleRate;
    return {
      loudness: Math.sqrt(energy / Math.max(1, part.length)),
      sharp: clamp(Math.log2(hertz / 250 + 0.01) / 3.5),
    };
  });
  // Compared with this recording's own loud moments, so a quiet microphone works too.
  const loudest = frames.map(({ loudness }) => loudness).sort((a, b) => a - b)[Math.floor(frames.length * 0.95)] ?? 0;
  let open = 0;
  let wide = CLOSED_MOUTH.wide;
  return frames.map(({ loudness, sharp }) => {
    const isSilent = loudness < SILENCE;
    // Sharp sounds like "s" are made with the teeth nearly together.
    const target = isSilent ? 0 : clamp((loudness / loudest - 0.08) / 0.8) * (1 - 0.5 * sharp);
    open += (target - open) * (target > open ? 0.75 : 0.5);
    wide += ((isSilent ? CLOSED_MOUTH.wide : sharp) - wide) * 0.5;
    return { open: round(open), wide: round(wide) };
  });
}
