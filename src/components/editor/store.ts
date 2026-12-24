"use client";

import { createContext, useContext } from "react";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { createHistory } from "./history";
import { trackSave } from "@/components/pending-saves";
import { api } from "@/core/api";
import { DEFAULT_FORMAT_ID, type FormatId } from "@/core/formats";
import { createScene, DEFAULT_STYLE, type ItemStyle, type Layer, type Project, type Scene } from "@/core/project";

const AUTOSAVE_MS = 600;

const is3D = (item: string) => item.startsWith("3d.");

/** All city scenes show the same city, so its objects are styled together. */
const cityStyles = (scenes: Scene[]) =>
  Object.fromEntries(
    Object.entries(scenes.find(({ type }) => type === "city")?.styles ?? {}).filter(([item]) => is3D(item)),
  );

export interface EditorState {
  project: Project;
  selectedId: string;
  /** The item being edited on the video, inside the selected scene. */
  selectedItem: string | null;
  formatId: FormatId;
  save: { status: "saved" | "unsaved" | "saving" } | { status: "error"; message: string };
  canUndo: boolean;
  canRedo: boolean;
  undo(): void;
  redo(): void;
  rename(name: string): void;
  select(sceneId: string): void;
  selectItem(target: { sceneId: string; item: string } | null): void;
  setFormat(formatId: FormatId): void;
  updateScene(sceneId: string, change: Partial<Omit<Scene, "id">>): void;
  /** Null puts the item back where the look wants it. */
  styleItem(sceneId: string, item: string, change: Partial<ItemStyle> | null): void;
  addLayer(sceneId: string, layer: Layer): void;
  removeLayer(sceneId: string, layerId: string): void;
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
  const history = createHistory();
  // Saves run one after another so an older one can never land last.
  let queue: Promise<void> = Promise.resolve();

  return createStore<EditorState>()((set, get) => {
    const write = async () => {
      const { project } = get();
      if (project === lastSaved) {
        set({ save: { status: "saved" } }); // e.g. undone back to the saved version
        return;
      }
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

    const show = (project: Project, extra: Partial<EditorState> = {}) => {
      set({ project, save: { status: "unsaved" }, ...history.state(), ...extra });
      clearTimeout(timer);
      // The header shows the failure, so there is nothing more to do here.
      timer = setTimeout(() => void flush().catch(() => {}), AUTOSAVE_MS);
    };

    /** `tag` names what is being changed, so continuous edits undo together. */
    const edit = (change: Partial<Project>, extra: Partial<EditorState> = {}, tag: string | null = null) => {
      const { project } = get();
      history.record(project, tag);
      show({ ...project, ...change }, extra);
    };

    const restore = (project: Project | null) => {
      if (!project) return;
      const { selectedId } = get();
      const stillThere = project.scenes.some(({ id }) => id === selectedId);
      show(project, { selectedItem: null, selectedId: stillThere ? selectedId : project.scenes[0].id });
    };

    const insertAfter = (sceneId: string, scene: Scene) => {
      const scenes = [...get().project.scenes];
      scenes.splice(scenes.findIndex(({ id }) => id === sceneId) + 1, 0, scene);
      edit({ scenes }, { selectedId: scene.id, selectedItem: null });
    };

    const changeScene = (sceneId: string, change: (scene: Scene) => Partial<Scene>, tag: string | null = null) =>
      edit(
        {
          scenes: get().project.scenes.map((scene) => (scene.id === sceneId ? { ...scene, ...change(scene) } : scene)),
        },
        {},
        tag && `${sceneId} ${tag}`,
      );

    return {
      project: initial,
      selectedId: initial.scenes[0].id,
      selectedItem: null,
      formatId: DEFAULT_FORMAT_ID,
      save: { status: "saved" },
      canUndo: false,
      canRedo: false,
      undo: () => restore(history.undo(get().project)),
      redo: () => restore(history.redo(get().project)),
      flush,
      rename: (name) => edit({ name }, {}, "name"),
      select: (selectedId) => set({ selectedId, selectedItem: null }),
      selectItem: (target) =>
        set(target ? { selectedId: target.sceneId, selectedItem: target.item } : { selectedItem: null }),
      setFormat: (formatId) => set({ formatId }),
      updateScene: (sceneId, change) =>
        changeScene(
          sceneId,
          ({ styles, type }) =>
            // A scene that joins the city gets the city as it is in the other scenes.
            change.type === "city" && type !== "city"
              ? { ...change, styles: { ...styles, ...cityStyles(get().project.scenes) } }
              : change,
          change.type || change.clip !== undefined ? null : Object.keys(change).join(),
        ),
      styleItem: (sceneId, item, change) => {
        const restyle = (scene: Scene): Scene => {
          const { [item]: current = DEFAULT_STYLE, ...others } = scene.styles;
          return { ...scene, styles: change ? { ...others, [item]: { ...current, ...change } } : others };
        };
        const applies = (scene: Scene) => (is3D(item) ? scene.type === "city" : scene.id === sceneId);
        edit(
          { scenes: get().project.scenes.map((scene) => (applies(scene) ? restyle(scene) : scene)) },
          {},
          change && `${sceneId} ${item} ${Object.keys(change).join()}`,
        );
      },
      addLayer: (sceneId, layer) => changeScene(sceneId, ({ layers }) => ({ layers: [...layers, layer] })),
      removeLayer: (sceneId, layerId) =>
        changeScene(sceneId, ({ layers, styles }) => {
          const rest = { ...styles };
          delete rest[`layer.${layerId}`];
          return { layers: layers.filter(({ id }) => id !== layerId), styles: rest };
        }),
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
        edit({ scenes: rest }, { selectedId, selectedItem: null });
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
