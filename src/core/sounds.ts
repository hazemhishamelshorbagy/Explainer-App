import type { Project } from "./project";
import { buildTimeline, FPS, spokenFrames } from "./timeline";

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

export interface FreeTrack {
  file: string;
  name: string;
  /** What the track suits, in the words of someone choosing music. */
  mood: string;
  artist: string;
  durationMs: number;
}

/** Public domain (CC0) music in assets/music. Where each track came from is in CREDITS.md there. */
export const FREE_MUSIC: readonly FreeTrack[] = [
  {
    file: "free-happy-lofi-day.mp3",
    name: "Happy Lofi Day",
    mood: "Relaxed beat, for everyday explanations",
    artist: "Tarush Singhal",
    durationMs: 116428,
  },
  {
    file: "free-vaporware.mp3",
    name: "Vaporware",
    mood: "Calm piano, for serious or technical topics",
    artist: "The Cynic Project (cynicmusic)",
    durationMs: 161672,
  },
  {
    file: "free-apple-cider.mp3",
    name: "Apple Cider",
    mood: "Cozy and friendly, with a retro game feel",
    artist: "Zane Little Music",
    durationMs: 196702,
  },
  {
    file: "free-happy-vibes.mp3",
    name: "Happy Vibes",
    mood: "Upbeat and cheerful, for short videos",
    artist: "Ruskerdax",
    durationMs: 45479,
  },
  {
    file: "free-mocha-frapp.mp3",
    name: "Mocha Frapp",
    mood: "Chill and jazzy",
    artist: "Pro Sensory",
    durationMs: 126041,
  },
  {
    file: "free-forget-me-not.mp3",
    name: "Forget Me Not",
    mood: "Soft piano, for stories",
    artist: "Kistol",
    durationMs: 185626,
  },
];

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
    const talking = voices.reduce((most, { from, scene }) => {
      const distance = Math.max(from - frame, frame - (from + spokenFrames(scene)), 0);
      return Math.max(most, 1 - distance / FADE_FRAMES);
    }, 0);
    const ending = clamp01((total - 1 - frame) / (FPS * 1.5));
    return volume * (1 - (1 - UNDER_VOICE) * clamp01(talking)) * ending;
  };
}
