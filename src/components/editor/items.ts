import type { Layer, Scene } from "@/core/project";
import { resolveValue } from "@/scene-kit/fields";
import { getSceneDefinition } from "@/scene-kit/registry";
import { PLACES, SCENERY, type PlaceId } from "@/video/city/map";
import { MODELS } from "@/video/city/models";
import { PRESENTER_ITEM } from "@/video/presenter-place";

export interface EditableItem {
  kind: "text" | "image" | "icon" | "shape" | "3d" | "presenter";
  label: string;
  /** Null when there is no text to edit. */
  text: string | null;
  multiline: boolean;
  /** Set when this is something added on top of the look. */
  layer: Layer | null;
  /** The scene change that stores new text. */
  write: (text: string) => Partial<Scene>;
}

const base = { kind: "text", text: null, multiline: false, layer: null, write: () => ({}) } as const;
const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1);

function describe3D(scene: Scene, id: string): string | undefined {
  if (id === "traveler") return "What travels";
  if (Object.hasOwn(PLACES, id)) return PLACES[id as PlaceId].name;
  const thing = SCENERY.find((candidate) => candidate.id === id) ?? scene.objects.find((object) => object.id === id);
  return thing && MODELS[thing.model]?.name;
}

/** Finds what a clicked item is and where its text is stored. */
export function describeItem(scene: Scene, item: string): EditableItem | null {
  if (item === "@caption") {
    // While the caption shows the script, changing it on the video changes what is said too. Deleting it doesn't.
    const isScript = scene.caption === scene.narration;
    const write = (caption: string) => (isScript && caption.trim() ? { caption, narration: caption } : { caption });
    return { ...base, label: "Caption", text: scene.caption, multiline: true, write };
  }

  if (item === PRESENTER_ITEM) {
    if (!scene.showPresenter) return null;
    return { ...base, kind: "presenter", label: "Presenter", write: () => ({ showPresenter: false }) };
  }

  const [name, part] = item.split(".");
  if (name === "3d") {
    const label = describe3D(scene, part);
    return label ? { ...base, kind: "3d", label } : null;
  }
  if (name === "layer") {
    const layer = scene.layers.find(({ id }) => id === part);
    if (!layer) return null;
    if (layer.kind === "image") return { ...base, kind: "image", label: "Image", layer };
    if (layer.kind === "icon") return { ...base, kind: "icon", label: `Icon: ${layer.icon}`, layer };
    if (layer.kind === "shape") return { ...base, kind: "shape", label: capitalize(layer.shape), layer };
    return {
      ...base,
      label: "Text",
      text: layer.text,
      multiline: true,
      layer,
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

/** Everything in a scene that can appear and disappear, front to back. */
export function listItems(scene: Scene): { item: string; details: EditableItem }[] {
  const fields = Object.entries(getSceneDefinition(scene.type)?.fields ?? {}).flatMap(([key, field]) => {
    const value = resolveValue(field, scene.values[key]);
    if (Array.isArray(value)) return value.map((_, index) => `${key}.${index}`);
    return field.kind === "text" || field.kind === "code" ? [key] : [];
  });
  return ["@caption", ...scene.layers.map(({ id }) => `layer.${id}`).reverse(), ...fields].flatMap((item) => {
    const details = describeItem(scene, item);
    return details && details.text?.trim() !== "" ? [{ item, details }] : [];
  });
}
