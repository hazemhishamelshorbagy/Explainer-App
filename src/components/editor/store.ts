"use client";

import { createContext, useContext } from "react";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { createHistory } from "./history";
import { trackSave } from "@/components/pending-saves";
import { api } from "@/core/api";
import type { FormatId } from "@/core/formats";
import {
  createScene,
  DEFAULT_STYLE,
  type CityObject,
  type ItemStyle,
  type Layer,
  type Presenter,
  type Project,
  type Scene,
} from "@/core/project";
import { PRESENTER_ITEM } from "@/video/presenter-place";
import { describeItem } from "./items";

const AUTOSAVE_MS = 600;

const is3D = (item: string) => item.startsWith("3d.");

/** All city scenes show the same city, so its objects and their styles are shared. */
function sharedCity(scenes: Scene[]): Pick<Scene, "styles" | "objects"> {
  const city = scenes.find(({ type }) => type === "city");
  return {
    styles: Object.fromEntries(Object.entries(city?.styles ?? {}).filter(([item]) => is3D(item))),
    objects: city?.objects ?? [],
  };
}

const withoutStyle = (styles: Scene["styles"], item: string) =>
  Object.fromEntries(Object.entries(styles).filter(([key]) => key !== item));

export interface EditorState {
  project: Project;
  selectedId: string;
  /** The item being edited on the video, inside the selected scene. */
  selectedItem: string | null;
  /** Its text was emptied. Stored only when typing ends, or it would vanish mid-typing. */
  isCleared: boolean;
  formatId: FormatId;
  save: { status: "saved" | "unsaved" | "saving" } | { status: "error"; message: string };
  canUndo: boolean;
  canRedo: boolean;
  undo(): void;
  redo(): void;
  updateProject(change: Partial<Pick<Project, "name" | "theme" | "music" | "presenter">>): void;
  setCleared(isCleared: boolean): void;
  select(sceneId: string): void;
  selectItem(target: { sceneId: string; item: string } | null): void;
  setFormat(formatId: FormatId): void;
  updateScene(sceneId: string, change: Partial<Omit<Scene, "id">>): void;
  /** Null puts the item back where the look wants it. */
  styleItem(sceneId: string, item: string, change: Partial<ItemStyle> | null): void;
  /** Gives the presenter the place and size it has in one scene in all of them. */
  placePresenterEverywhere(sceneId: string): void;
  /** Every scene comes in the same way. */
  setTransitionEverywhere(transition: Scene["transition"]): void;
  /** Sends the presenter to a corner in every scene. */
  setPresenterCorner(corner: Presenter["corner"]): void;
  /** Adds a layer and selects it. */
  addLayer(sceneId: string, layer: Layer): void;
  updateLayer(sceneId: string, layer: Layer): void;
  duplicateLayer(sceneId: string, layerId: string): void;
  /** Moves a layer one step to the front (1) or the back (-1). */
  reorderLayer(sceneId: string, layerId: string, step: 1 | -1): void;
  /** Adds a 3D object to the city of every city scene. */
  addCityObject(object: CityObject): void;
  /** Takes any item out of the scene. The city's own objects can come back with restoreCity. */
  removeItem(sceneId: string, item: string): void;
  restoreCity(): void;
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
      const { selectedId, formatId } = get();
      const stillThere = project.scenes.some(({ id }) => id === selectedId);
      show(
        { ...project, formatId },
        {
          selectedItem: null,
          isCleared: false,
          selectedId: stillThere ? selectedId : project.scenes[0].id,
        },
      );
    };

    /** Ends editing of the selected item. An emptied text is taken out now. */
    const settle = () => {
      const { isCleared, selectedId, selectedItem } = get();
      set({ isCleared: false, selectedItem: null });
      if (isCleared && selectedItem) get().removeItem(selectedId, selectedItem);
    };

    const changeCity = (change: (scene: Scene) => Partial<Scene>, tag: string | null = null) =>
      edit(
        {
          scenes: get().project.scenes.map((scene) => (scene.type === "city" ? { ...scene, ...change(scene) } : scene)),
        },
        {},
        tag,
      );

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
      isCleared: false,
      formatId: initial.formatId,
      save: { status: "saved" },
      canUndo: false,
      canRedo: false,
      undo: () => restore(history.undo(get().project)),
      redo: () => restore(history.redo(get().project)),
      flush,
      updateProject: (change) => {
        const isGone = change.presenter === null && get().selectedItem === PRESENTER_ITEM;
        edit(change, isGone ? { selectedItem: null } : {}, `project ${Object.keys(change).join()}`);
      },
      setCleared: (isCleared) => set({ isCleared }),
      select: (selectedId) => {
        settle();
        set({ selectedId });
      },
      selectItem: (target) => {
        const { selectedId, selectedItem } = get();
        if (target && target.sceneId === selectedId && target.item === selectedItem) return;
        settle();
        if (target) set({ selectedId: target.sceneId, selectedItem: target.item });
      },
      // Remembered with the video, but not an edit: undo never changes the size you look at.
      setFormat: (formatId) => {
        if (formatId !== get().formatId) show({ ...get().project, formatId }, { formatId });
      },
      updateScene: (sceneId, change) =>
        changeScene(
          sceneId,
          ({ styles, type, clip, narration }) => {
            // An older clip doesn't know its words. They are the ones written until this change.
            if (change.narration !== undefined && clip?.text === null)
              return { ...change, clip: { ...clip, text: narration } };
            if (change.type !== "city" || type === "city") return change;
            // A scene that joins the city gets the city as it is in the other scenes.
            const city = sharedCity(get().project.scenes);
            return { ...change, objects: city.objects, styles: { ...styles, ...city.styles } };
          },
          change.type || change.clip !== undefined ? null : Object.keys(change).join(),
        ),
      styleItem: (sceneId, item, change) => {
        const restyle = (scene: Scene): Scene => {
          if (!change) return { ...scene, styles: withoutStyle(scene.styles, item) };
          const current = scene.styles[item] ?? DEFAULT_STYLE;
          return { ...scene, styles: { ...scene.styles, [item]: { ...current, ...change } } };
        };
        const applies = (scene: Scene) => (is3D(item) ? scene.type === "city" : scene.id === sceneId);
        edit(
          { scenes: get().project.scenes.map((scene) => (applies(scene) ? restyle(scene) : scene)) },
          {},
          change && `${sceneId} ${item} ${Object.keys(change).join()}`,
        );
      },
      placePresenterEverywhere: (sceneId) => {
        const { scenes } = get().project;
        const style = scenes.find(({ id }) => id === sceneId)?.styles[PRESENTER_ITEM];
        edit({
          scenes: scenes.map((scene) => {
            const styles = withoutStyle(scene.styles, PRESENTER_ITEM);
            return { ...scene, styles: style ? { ...styles, [PRESENTER_ITEM]: style } : styles };
          }),
        });
      },
      setTransitionEverywhere: (transition) =>
        edit({ scenes: get().project.scenes.map((scene) => ({ ...scene, transition })) }),
      setPresenterCorner: (corner) => {
        const { scenes, presenter } = get().project;
        if (!presenter) return;
        edit({
          presenter: { ...presenter, corner },
          scenes: scenes.map((scene) => {
            const style = scene.styles[PRESENTER_ITEM];
            if (!style) return scene;
            return { ...scene, styles: { ...scene.styles, [PRESENTER_ITEM]: { ...style, x: 0, y: 0 } } };
          }),
        });
      },
      addLayer: (sceneId, layer) => {
        get().selectItem(null);
        changeScene(sceneId, ({ layers }) => ({ layers: [...layers, layer] }));
        set({ selectedId: sceneId, selectedItem: `layer.${layer.id}` });
      },
      updateLayer: (sceneId, layer) =>
        changeScene(
          sceneId,
          ({ layers }) => ({ layers: layers.map((other) => (other.id === layer.id ? layer : other)) }),
          `layer ${layer.id}`,
        ),
      duplicateLayer: (sceneId, layerId) => {
        const scene = get().project.scenes.find(({ id }) => id === sceneId);
        const source = scene?.layers.find(({ id }) => id === layerId);
        if (!scene || !source) return;
        const copy = { ...source, id: crypto.randomUUID() };
        const style = scene.styles[`layer.${layerId}`] ?? DEFAULT_STYLE;
        get().selectItem(null);
        changeScene(sceneId, ({ layers, styles }) => ({
          layers: [...layers, copy],
          styles: { ...styles, [`layer.${copy.id}`]: { ...style, x: style.x + 40, y: style.y + 40 } },
        }));
        set({ selectedId: sceneId, selectedItem: `layer.${copy.id}` });
      },
      reorderLayer: (sceneId, layerId, step) =>
        changeScene(sceneId, ({ layers }) => {
          const from = layers.findIndex(({ id }) => id === layerId);
          const to = from + step;
          if (from < 0 || to < 0 || to >= layers.length) return {};
          return { layers: layers.toSpliced(from, 1).toSpliced(to, 0, layers[from]) };
        }),
      addCityObject: (object) => {
        get().selectItem(null);
        changeCity(({ objects }) => ({ objects: [...objects, object] }));
        set({ selectedItem: `3d.${object.id}` });
      },
      removeItem: (sceneId, item) => {
        if (get().selectedItem === item) set({ selectedItem: null, isCleared: false });
        const scene = get().project.scenes.find(({ id }) => id === sceneId);
        if (!scene) return;
        const [kind, id] = item.split(".");
        if (kind === "layer") {
          changeScene(sceneId, ({ layers, styles }) => ({
            layers: layers.filter((layer) => layer.id !== id),
            styles: withoutStyle(styles, item),
          }));
        } else if (kind !== "3d") {
          changeScene(sceneId, () => describeItem(scene, item)?.write("") ?? {});
        } else if (scene.objects.some((object) => object.id === id)) {
          changeCity(({ objects, styles }) => ({
            objects: objects.filter((object) => object.id !== id),
            styles: withoutStyle(styles, item),
          }));
        } else {
          get().styleItem(sceneId, item, { hidden: true });
        }
      },
      restoreCity: () =>
        changeCity(({ styles }) => ({
          styles: Object.fromEntries(
            Object.entries(styles).map(([item, style]) => [item, is3D(item) ? { ...style, hidden: false } : style]),
          ),
        })),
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
