import { z } from "zod";

/** Ids become file names, so the allowed characters are deliberately narrow. */
export const idSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);

export const audioFileSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,64}\.wav$/);

export const voiceClipSchema = z.object({
  file: audioFileSchema,
  durationMs: z.number().positive(),
  /** Which voice provider made this clip, e.g. "microphone". */
  provider: z.string().max(64),
});

/** e.g. "company-logo-1a2b3c4d.png" in the shared image library. */
export const imageFileSchema = z.string().regex(/^[a-z0-9-]{1,80}\.(png|jpg|webp|svg)$/);

/**
 * Changes made by hand on the video. For 2D items x and y are pixels on a
 * 1080-wide frame. For 3D objects ("3d.bank") they are steps on the ground.
 */
export const itemStyleSchema = z.object({
  x: z.number(),
  y: z.number(),
  scale: z.number().min(0.2).max(5),
  color: z.string().regex(/^#[0-9a-f]{6}$/i).nullable(),
  /** When it is visible, as shares of the scene, so it survives a new recording. */
  from: z.number().min(0).max(1).default(0),
  until: z.number().min(0).max(1).default(1),
});

/** Something added on top of a look: extra text, or an image from the library. */
export const layerSchema = z.discriminatedUnion("kind", [
  z.object({ id: idSchema, kind: z.literal("text"), text: z.string().max(500) }),
  z.object({ id: idSchema, kind: z.literal("image"), file: imageFileSchema }),
]);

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
  /** Length used until a voice clip exists. After that, the clip decides. */
  seconds: z.number().min(1).max(120),
  clip: voiceClipSchema.nullable(),
});

export const projectSchema = z.object({
  version: z.literal(1),
  id: idSchema,
  name: z.string().trim().min(1).max(120),
  createdAt: z.string(),
  updatedAt: z.string(),
  scenes: z.array(sceneSchema).min(1).max(100),
});

export type VoiceClip = z.infer<typeof voiceClipSchema>;
export type FieldValue = z.infer<typeof fieldValueSchema>;
export type ItemStyle = z.infer<typeof itemStyleSchema>;
export const DEFAULT_STYLE: ItemStyle = { x: 0, y: 0, scale: 1, color: null, from: 0, until: 1 };
export type Layer = z.infer<typeof layerSchema>;
export type Scene = z.infer<typeof sceneSchema>;
export type Project = z.infer<typeof projectSchema>;

export function createScene(type: string, overrides: Partial<Omit<Scene, "id" | "type">> = {}): Scene {
  return {
    id: crypto.randomUUID(),
    type,
    narration: "",
    caption: "",
    values: {},
    styles: {},
    layers: [],
    seconds: 5,
    clip: null,
    ...overrides,
  };
}
