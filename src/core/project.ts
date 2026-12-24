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

export const fieldValueSchema = z.union([z.string(), z.number(), z.array(z.string())]);

export const sceneSchema = z.object({
  id: idSchema,
  /** Id of a look in src/scenes. */
  type: z.string().max(64),
  narration: z.string().max(5000),
  caption: z.string().max(5000),
  values: z.record(z.string(), fieldValueSchema),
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
export type Scene = z.infer<typeof sceneSchema>;
export type Project = z.infer<typeof projectSchema>;

export function createScene(type: string, overrides: Partial<Omit<Scene, "id" | "type">> = {}): Scene {
  return {
    id: crypto.randomUUID(),
    type,
    narration: "",
    caption: "",
    values: {},
    seconds: 5,
    clip: null,
    ...overrides,
  };
}
