import { z } from "zod";

export const MIN_PASSWORD_LENGTH = 8;

/** Hashes only. Neither the password nor a session can be read back from the file. */
export const accountSchema = z.object({
  version: z.literal(1),
  salt: z.string(),
  passwordHash: z.string(),
  sessions: z.array(z.object({ tokenHash: z.string(), expiresAt: z.number() })),
});
export type Account = z.infer<typeof accountSchema>;
