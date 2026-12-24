import type { Project } from "@/core/project";

const LIMIT = 100;
const MERGE_MS = 1000;

/**
 * Undo steps. Quick changes to the same thing, like typing a word or dragging,
 * share a `tag` and count as one step.
 */
export function createHistory() {
  let past: Project[] = [];
  let future: Project[] = [];
  let lastTag: string | null = null;
  let lastTime = 0;

  return {
    record(before: Project, tag: string | null, now = Date.now()) {
      const continues = tag !== null && tag === lastTag && now - lastTime < MERGE_MS;
      if (!continues) past = [...past, before].slice(-LIMIT);
      future = [];
      lastTag = tag;
      lastTime = now;
    },
    undo(current: Project): Project | null {
      const previous = past.at(-1);
      if (!previous) return null;
      past = past.slice(0, -1);
      future = [...future, current];
      lastTag = null;
      return previous;
    },
    redo(current: Project): Project | null {
      const next = future.at(-1);
      if (!next) return null;
      future = future.slice(0, -1);
      past = [...past, current];
      lastTag = null;
      return next;
    },
    state: () => ({ canUndo: past.length > 0, canRedo: future.length > 0 }),
  };
}
