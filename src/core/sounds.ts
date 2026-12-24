import type { Project } from "./project";
import { buildTimeline, FPS } from "./timeline";

/** Made by scripts/make-sounds.mjs, so nobody else owns the rights. */
export const BUILTIN_SOUNDS = [
  { file: "builtin-pop.wav", name: "Pop", durationMs: 140 },
  { file: "builtin-click.wav", name: "Click", durationMs: 60 },
  { file: "builtin-whoosh.wav", name: "Whoosh", durationMs: 550 },
  { file: "builtin-ding.wav", name: "Ding", durationMs: 1200 },
  { file: "builtin-success.wav", name: "Success", durationMs: 900 },
  { file: "builtin-error.wav", name: "Error", durationMs: 500 },
  { file: "builtin-typing.wav", name: "Typing", durationMs: 1200 },
  { file: "builtin-boom.wav", name: "Boom", durationMs: 1100 },
] as const;

/** Share of the music's volume left while someone is talking. */
const UNDER_VOICE = 0.35;
const FADE_FRAMES = FPS / 2;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Music volume at a frame: quieter under a voice, and silent by the last frame. */
export function createMusicVolume(scenes: Project["scenes"], volume: number): (frame: number) => number {
  const timeline = buildTimeline(scenes);
  const last = timeline.at(-1);
  const total = last ? last.from + last.frames : 0;
  const voices = timeline.filter(({ scene }) => scene.clip);
  return (frame) => {
    const talking = voices.reduce((most, { from, frames }) => {
      const distance = Math.max(from - frame, frame - (from + frames), 0);
      return Math.max(most, 1 - distance / FADE_FRAMES);
    }, 0);
    const ending = clamp01((total - 1 - frame) / (FPS * 1.5));
    return volume * (1 - (1 - UNDER_VOICE) * clamp01(talking)) * ending;
  };
}
