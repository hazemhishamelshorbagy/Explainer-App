import { DEFAULT_STYLE, type Music, type SceneSound } from "./project";
import { BUILTIN_SOUNDS, FREE_MUSIC } from "./sounds";

/** Uses the narration as the caption, which is what most scenes want. */
export const spoken = (narration: string) => ({ narration, caption: narration });

/** One of the app's own sounds. `at` is a share of the scene, so it survives a new recording. */
export function sound(name: (typeof BUILTIN_SOUNDS)[number]["name"], at: number, volume: number): SceneSound {
  return { ...BUILTIN_SOUNDS.find((sound) => sound.name === name)!, id: crypto.randomUUID(), at, volume };
}

export function music(name: string): Music {
  const { file, durationMs } = FREE_MUSIC.find((track) => track.name === name)!;
  return { file, name, durationMs, volume: 0.25 };
}

/** Puts the presenter in the space the "Follow us" look keeps for it: the middle, at the top. */
export const FOLLOW_PRESENTER = { "@presenter": { ...DEFAULT_STYLE, x: -0.5, y: -1 } };

/** Makes the presenter the picture on the profile page of the "Phone app" look. */
export const PROFILE_PRESENTER = { "@presenter": { ...DEFAULT_STYLE, x: -0.5, y: -0.9 } };

/** In a city scene the car leaves at 0.1 and arrives at 0.58. */
export const drive = () => [sound("Whoosh", 0.1, 0.25), sound("Ding", 0.58, 0.3)];
