"use client";

import { createContext, useContext } from "react";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { trackSave } from "@/components/pending-saves";
import { api } from "@/core/api";
import { DEFAULT_FORMAT_ID, type FormatId } from "@/core/formats";
import { createScene, type Project, type Scene } from "@/core/project";

const AUTOSAVE_MS = 600;

export interface EditorState {
  project: Project;
  selectedId: string;
  formatId: FormatId;
  save: { status: "saved" | "unsaved" | "saving" } | { status: "error"; message: string };
  rename(name: string): void;
  select(sceneId: string): void;
  setFormat(formatId: FormatId): void;
  updateScene(sceneId: string, change: Partial<Omit<Scene, "id">>): void;
  addScene(): void;
  duplicateScene(sceneId: string): void;
  removeScene(sceneId: string): void;
  moveScene(sceneId: string, overId: string): void;
  /** Writes pending edits now. Rejects if they can't be saved. */
  flush(): Promise<void>;
}

export function createEditorStore(initial: Project) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastSaved = initial;
  // Saves run one after another so an older one can never land last.
  let queue: Promise<void> = Promise.resolve();

  return createStore<EditorState>()((set, get) => {
    const write = async () => {
      const { project } = get();
      if (project === lastSaved) return;
      set({ save: { status: "saving" } });
      try {
        // An empty name can't be saved, so keep the previous one until there is one.
        await api.saveProject({ ...project, name: project.name.trim() || lastSaved.name });
        lastSaved = project;
        set({ save: { status: get().project === project ? "saved" : "unsaved" } });
      } catch (error) {
        set({ save: { status: "error", message: error instanceof Error ? error.message : "Saving failed." } });
        throw error;
      }
    };

    const flush = () => {
      clearTimeout(timer);
      const result = queue.then(write);
      trackSave(result);
      queue = result.catch(() => {}); // a failed save must not block the next one
      return result;
    };

    const edit = (change: Partial<Project>, extra: Partial<EditorState> = {}) => {
      set({ project: { ...get().project, ...change }, save: { status: "unsaved" }, ...extra });
      clearTimeout(timer);
      // The header shows the failure, so there is nothing more to do here.
      timer = setTimeout(() => void flush().catch(() => {}), AUTOSAVE_MS);
    };

    const insertAfter = (sceneId: string, scene: Scene) => {
      const scenes = [...get().project.scenes];
      scenes.splice(scenes.findIndex(({ id }) => id === sceneId) + 1, 0, scene);
      edit({ scenes }, { selectedId: scene.id });
    };

    return {
      project: initial,
      selectedId: initial.scenes[0].id,
      formatId: DEFAULT_FORMAT_ID,
      save: { status: "saved" },
      flush,
      rename: (name) => edit({ name }),
      select: (selectedId) => set({ selectedId }),
      setFormat: (formatId) => set({ formatId }),
      updateScene: (sceneId, change) =>
        edit({ scenes: get().project.scenes.map((scene) => (scene.id === sceneId ? { ...scene, ...change } : scene)) }),
      addScene: () => insertAfter(get().selectedId, createScene("title")),
      duplicateScene: (sceneId) => {
        const source = get().project.scenes.find(({ id }) => id === sceneId);
        if (source) insertAfter(sceneId, { ...structuredClone(source), id: crypto.randomUUID() });
      },
      removeScene: (sceneId) => {
        const { scenes } = get().project;
        if (scenes.length === 1) return;
        const index = scenes.findIndex(({ id }) => id === sceneId);
        const rest = scenes.filter(({ id }) => id !== sceneId);
        const selectedId = get().selectedId === sceneId ? rest[Math.min(index, rest.length - 1)].id : get().selectedId;
        edit({ scenes: rest }, { selectedId });
      },
      moveScene: (sceneId, overId) => {
        const scenes = [...get().project.scenes];
        const from = scenes.findIndex(({ id }) => id === sceneId);
        const to = scenes.findIndex(({ id }) => id === overId);
        if (from < 0 || to < 0 || from === to) return;
        scenes.splice(to, 0, ...scenes.splice(from, 1));
        edit({ scenes });
      },
    };
  });
}

export type EditorStore = ReturnType<typeof createEditorStore>;

export const EditorContext = createContext<EditorStore | null>(null);

export function useEditor<T>(selector: (state: EditorState) => T): T {
  const store = useContext(EditorContext);
  if (!store) throw new Error("useEditor must be used inside the editor");
  return useStore(store, selector);
}
