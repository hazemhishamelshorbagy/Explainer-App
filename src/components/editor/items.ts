import type { Scene } from "@/core/project";
import { resolveValue } from "@/scene-kit/fields";
import { getSceneDefinition } from "@/scene-kit/registry";
import { PLACES, type PlaceId } from "@/video/city/map";

export interface EditableItem {
  label: string;
  /** Null for images and 3D objects, which have no text to edit. */
  text: string | null;
  multiline: boolean;
  hasColor: boolean;
  /** Whether it can appear and disappear during the scene. */
  hasTiming: boolean;
  layerId: string | null;
  /** The scene change that stores new text. */
  write: (text: string) => Partial<Scene>;
}

const base = { text: null, multiline: false, hasColor: true, hasTiming: true, layerId: null, write: () => ({}) };

/** Finds what a clicked item is and where its text is stored. */
export function describeItem(scene: Scene, item: string): EditableItem | null {
  if (item === "@caption") {
    return { ...base, label: "Caption", text: scene.caption, multiline: true, write: (caption) => ({ caption }) };
  }

  const [name, part] = item.split(".");
  if (name === "3d") {
    const label = part === "traveler" ? "What travels" : PLACES[part as PlaceId]?.name;
    return label ? { ...base, label, hasTiming: false } : null;
  }
  if (name === "layer") {
    const layer = scene.layers.find(({ id }) => id === part);
    if (!layer) return null;
    if (layer.kind === "image") return { ...base, label: "Image", hasColor: false, layerId: layer.id };
    return {
      ...base,
      label: "Text",
      text: layer.text,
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
  if (field.kind === "lines" && Array.isArray(value)) {
    const index = Number(part);
    const line = value[index] ?? "";
    const prefix = (field.prefix && line.match(field.prefix)?.[0]) ?? "";
    return {
      ...base,
      label: `${field.label}, line ${index + 1}`,
      text: line.slice(prefix.length),
      write: (text) => store(value.map((other, position) => (position === index ? prefix + text : other))),
    };
  }
  return { ...base, label: field.label, text: String(value), multiline: field.kind === "code", write: store };
}
