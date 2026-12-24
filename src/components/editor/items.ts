import type { Scene } from "@/core/project";
import { resolveValue } from "@/scene-kit/fields";
import { getSceneDefinition } from "@/scene-kit/registry";

export interface EditableItem {
  label: string;
  /** Null for images, which have no text to edit. */
  text: string | null;
  multiline: boolean;
  layerId: string | null;
  /** The scene change that stores new text. */
  write: (text: string) => Partial<Scene>;
}

/** Finds what a clicked item is and where its text is stored. */
export function describeItem(scene: Scene, item: string): EditableItem | null {
  if (item === "@caption") {
    return { label: "Caption", text: scene.caption, multiline: true, layerId: null, write: (caption) => ({ caption }) };
  }

  const [name, part] = item.split(".");
  if (name === "layer") {
    const layer = scene.layers.find(({ id }) => id === part);
    if (!layer) return null;
    return {
      label: layer.kind === "text" ? "Text" : "Image",
      text: layer.kind === "text" ? layer.text : null,
      multiline: true,
      layerId: layer.id,
      write: (text) => ({
        layers: scene.layers.map((other) => (other.id === part && other.kind === "text" ? { ...other, text } : other)),
      }),
    };
  }

  const field = getSceneDefinition(scene.type)?.fields[name];
  if (!field) return null;
  const value = resolveValue(field, scene.values[name]);
  const store = (next: string | string[]) => ({ values: { ...scene.values, [name]: next } });
  if (Array.isArray(value)) {
    const index = Number(part);
    return {
      label: `${field.label}, line ${index + 1}`,
      text: value[index] ?? "",
      multiline: false,
      layerId: null,
      write: (text) => store(value.map((line, position) => (position === index ? text : line))),
    };
  }
  return { label: field.label, text: String(value), multiline: field.kind === "code", layerId: null, write: store };
}
