import { z } from "zod";
import { FEELINGS } from "./feelings";
import { DEFAULT_FORMAT_ID, FORMAT_IDS, type FormatId } from "./formats";

/** Ids become file names, so the allowed characters are deliberately narrow. */
export const idSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);

export const audioFileSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,64}\.wav$/);

export const voiceClipSchema = z.object({
  file: audioFileSchema,
  durationMs: z.number().positive(),
  /** Which voice provider made this clip, e.g. "microphone". */
  provider: z.string().max(64),
  /** The words it says. Null for a clip made before the app kept them. */
  text: z.string().max(5000).nullable().default(null),
});

/** e.g. "company-logo-1a2b3c4d.png" in the shared image library. */
export const imageFileSchema = z.string().regex(/^[a-z0-9-]{1,80}\.(png|jpg|webp|svg)$/);

/** An uploaded sound, or one that comes with the app ("builtin-pop.wav"). */
export const soundFileSchema = z.string().regex(/^[a-z0-9-]{1,80}\.(wav|mp3|ogg|m4a)$/);

const colorSchema = z.string().regex(/^#[0-9a-f]{6}$/i);
const share = z.number().min(0).max(1);

export const FONT_IDS = ["display", "arabic", "serif", "hand", "mono"] as const;
export const ENTRANCES = ["none", "fade", "rise", "slide", "pop", "type"] as const;
export const EXITS = ["none", "fade", "rise", "slide", "pop"] as const;
export const TRANSITIONS = ["smooth", "cut", "fade", "slide", "zoom", "wipe"] as const;
export const SHAPES = ["arrow", "line", "rectangle", "circle", "triangle", "bubble"] as const;

/**
 * Changes made by hand on the video. For 2D items x and y are pixels on a
 * 1080-wide frame. For 3D objects ("3d.bank") they are steps on the ground.
 */
export const itemStyleSchema = z.object({
  x: z.number(),
  y: z.number(),
  scale: z.number().min(0.2).max(5),
  color: colorSchema.nullable(),
  /** Degrees. For 3D objects this turns them on the ground. */
  rotate: z.number().min(-180).max(180).default(0),
  opacity: z.number().min(0.05).max(1).default(1),
  // Null in the next five means "as the look draws it".
  font: z.enum(FONT_IDS).nullable().default(null),
  bold: z.boolean().nullable().default(null),
  align: z.enum(["left", "center", "right"]).nullable().default(null),
  background: colorSchema.nullable().default(null),
  enter: z.enum(ENTRANCES).nullable().default(null),
  italic: z.boolean().default(false),
  exit: z.enum(EXITS).default("none"),
  /** Taken out of the scene. Only 3D objects use this, so they can be brought back. */
  hidden: z.boolean().default(false),
  /** When it is visible, as shares of the scene, so it survives a new recording. */
  from: share.default(0),
  until: share.default(1),
});

/** Something added on top of a look. Later layers are drawn in front. */
export const layerSchema = z.discriminatedUnion("kind", [
  z.object({ id: idSchema, kind: z.literal("text"), text: z.string().max(500) }),
  z.object({ id: idSchema, kind: z.literal("image"), file: imageFileSchema }),
  z.object({ id: idSchema, kind: z.literal("icon"), icon: z.string().max(40) }),
  z.object({
    id: idSchema,
    kind: z.literal("shape"),
    shape: z.enum(SHAPES),
    width: z.number().min(20).max(1600),
    height: z.number().min(20).max(1600),
    filled: z.boolean(),
  }),
]);

/** A sound effect inside a scene. */
export const soundSchema = z.object({
  id: idSchema,
  file: soundFileSchema,
  name: z.string().max(100),
  durationMs: z.number().positive(),
  /** When it starts, as a share of the scene. */
  at: share,
  volume: share,
});

export const musicSchema = soundSchema.omit({ id: true, at: true });

export const HAIR_STYLES = ["short", "waves", "side", "curly", "long", "scarf", "bald"] as const;
export const FACIAL_HAIR = ["none", "shadow", "stubble", "beard", "mustache"] as const;
export const FACES = ["oval", "full"] as const;
export const BROWS = ["thin", "thick"] as const;
export const NOSES = ["small", "broad"] as const;
export const OUTFITS = ["tshirt", "blazer", "hoodie"] as const;
export const CORNERS = ["bottom-right", "bottom-left", "top-right", "top-left"] as const;

const point = { x: z.number(), y: z.number() };

/** Where the moving parts are, in pixels of the picture. */
export const puppetRigSchema = z.object({
  width: z.number().positive(),
  height: z.number().positive(),
  /** `x` and `y` are halfway between the corners. `curve` is how far the middle of the lips hangs below them. */
  mouth: z.object({ ...point, width: z.number().positive(), curve: z.number() }),
  eyes: z.array(z.object({ ...point, width: z.number().positive(), height: z.number().positive() })).max(2),
  chin: z.number(),
});

/** The cartoon person who tells the story. */
export const presenterSchema = z.object({
  skin: colorSchema,
  face: z.enum(FACES).default("oval"),
  brows: z.enum(BROWS).default("thin"),
  nose: z.enum(NOSES).default("small"),
  hair: z.enum(HAIR_STYLES),
  /** Also the color of the beard, or of the headscarf. */
  hairColor: colorSchema,
  facialHair: z.enum(FACIAL_HAIR),
  glasses: z.boolean(),
  outfit: z.enum(OUTFITS).default("tshirt"),
  shirt: colorSchema,
  /** Color of the blazer or hoodie worn over the shirt. */
  jacket: colorSchema.default("#c9b899"),
  /** Your own cartoon. The choices above only matter without one. */
  picture: z.object({ file: imageFileSchema, rig: puppetRigSchema }).nullable().default(null),
  corner: z.enum(CORNERS),
  size: z.number().min(0.5).max(2),
});

/** Something extra placed in the 3D city. Moves and colors live in the scene's styles. */
export const cityObjectSchema = z.object({ id: idSchema, model: z.string().max(40), x: z.number(), z: z.number() });

export const fieldValueSchema = z.union([z.string(), z.number(), z.array(z.string())]);

export const sceneSchema = z.object({
  id: idSchema,
  /** Id of a look in src/scenes. */
  type: z.string().max(64),
  narration: z.string().max(5000),
  caption: z.string().max(5000),
  values: z.record(z.string(), fieldValueSchema),
  /** Keyed by item: "title", "points.0", "@caption", "layer.<id>" or "3d.bank". */
  styles: z.record(z.string(), itemStyleSchema).default({}),
  layers: z.array(layerSchema).max(30).default([]),
  sounds: z.array(soundSchema).max(20).default([]),
  /** Every city scene holds the same list, because they show the same city. */
  objects: z.array(cityObjectSchema).max(60).default([]),
  /** Null keeps the look's own background. */
  background: colorSchema.nullable().default(null),
  /** How this scene replaces the one before it. */
  transition: z.enum(TRANSITIONS).default("cut"),
  /** Only matters when the video has a presenter. */
  showPresenter: z.boolean().default(true),
  /** How the presenter feels. "auto" reads it from the words. */
  feeling: z.enum(["auto", ...FEELINGS]).default("auto"),
  /** Length used until a voice clip exists. After that, the clip decides. */
  seconds: z.number().min(1).max(120),
  /** Seconds it stays on screen after the voice ends. */
  pause: z.number().min(0).max(20).default(0),
  /** A YouTube chapter with this name starts here. Empty means the one before goes on. */
  chapter: z.string().max(100).default(""),
  clip: voiceClipSchema.nullable(),
});

export const projectSchema = z.object({
  version: z.literal(1),
  id: idSchema,
  name: z.string().trim().min(1).max(120),
  createdAt: z.string(),
  updatedAt: z.string(),
  scenes: z.array(sceneSchema).min(1).max(100),
  /** Id of a color theme in src/scene-kit/theme.ts. */
  theme: z.string().max(40).default("fresh"),
  music: musicSchema.nullable().default(null),
  presenter: presenterSchema.nullable().default(null),
  /** The size this video is made for. The editor opens with it. */
  formatId: z.enum(FORMAT_IDS).default(DEFAULT_FORMAT_ID),
});

export type VoiceClip = z.infer<typeof voiceClipSchema>;
export type FieldValue = z.infer<typeof fieldValueSchema>;
export type ItemStyle = z.infer<typeof itemStyleSchema>;
export const DEFAULT_STYLE: ItemStyle = itemStyleSchema.parse({ x: 0, y: 0, scale: 1, color: null });
export type Layer = z.infer<typeof layerSchema>;
export type SceneSound = z.infer<typeof soundSchema>;
export type Music = z.infer<typeof musicSchema>;
export type PuppetRig = z.infer<typeof puppetRigSchema>;
export type Presenter = z.infer<typeof presenterSchema>;
export const DEFAULT_PRESENTER: Presenter = {
  skin: "#dba47a",
  face: "oval",
  brows: "thin",
  nose: "small",
  hair: "short",
  hairColor: "#1d1a1f",
  facialHair: "none",
  glasses: false,
  outfit: "tshirt",
  shirt: "#5aa9f0",
  jacket: "#c9b899",
  picture: null,
  corner: "bottom-right",
  size: 1.15,
};
export type CityObject = z.infer<typeof cityObjectSchema>;
export type Scene = z.infer<typeof sceneSchema>;
export type Project = z.infer<typeof projectSchema>;

/** The script changed after this voice was made, so the video would say the old words. */
export const isVoiceOld = ({ clip, narration }: Pick<Scene, "clip" | "narration">) =>
  clip !== null && clip.text !== null && clip.text.trim() !== narration.trim();

export function createScene(type: string, overrides: Partial<Omit<Scene, "id" | "type">> = {}): Scene {
  return {
    id: crypto.randomUUID(),
    type,
    narration: "",
    caption: "",
    values: {},
    styles: {},
    layers: [],
    sounds: [],
    objects: [],
    background: null,
    transition: "smooth",
    showPresenter: true,
    feeling: "auto",
    seconds: 5,
    pause: 0,
    chapter: "",
    clip: null,
    ...overrides,
  };
}

export function createProject(
  name: string,
  scenes: Scene[],
  music: Music | null = null,
  formatId: FormatId = DEFAULT_FORMAT_ID,
): Project {
  const now = new Date().toISOString();
  return {
    version: 1,
    id: crypto.randomUUID(),
    name,
    createdAt: now,
    updatedAt: now,
    scenes,
    theme: "fresh",
    music,
    presenter: null,
    formatId,
  };
}
