import type { Project, Scene } from "./project";

export const FPS = 30;

/** Silence after each recording so scenes don't cut on the last syllable. */
const TAIL_MS = 400;

/** The part of a scene with talking and captions. */
export function spokenFrames(scene: Pick<Scene, "clip" | "seconds">): number {
  const ms = scene.clip ? scene.clip.durationMs + TAIL_MS : scene.seconds * 1000;
  return Math.max(1, Math.ceil((ms / 1000) * FPS));
}

/** The whole scene: the talking, plus the time it stays on screen after the voice. */
export const sceneFrames = (scene: Pick<Scene, "clip" | "seconds" | "pause">): number =>
  spokenFrames(scene) + (scene.clip ? Math.round(scene.pause * FPS) : 0);

export interface TimelineEntry {
  scene: Scene;
  from: number;
  frames: number;
}

export function buildTimeline(scenes: Project["scenes"]): TimelineEntry[] {
  let from = 0;
  return scenes.map((scene) => {
    const entry = { scene, from, frames: sceneFrames(scene) };
    from += entry.frames;
    return entry;
  });
}

export function totalFrames(scenes: Project["scenes"]): number {
  return scenes.reduce((sum, scene) => sum + sceneFrames(scene), 0);
}

export function formatDuration(frames: number): string {
  const seconds = Math.round(frames / FPS);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
