import { randomBytes, timingSafeEqual } from "node:crypto";

/**
 * The hidden browser that renders videos isn't signed in. It shows this key
 * instead, which only opens recordings, images and sounds, and changes every
 * time the app starts.
 */
const holder = globalThis as typeof globalThis & { explainerRendererKey?: string };
export const rendererKey = (holder.explainerRendererKey ??= randomBytes(32).toString("base64url"));

export function hasRendererKey(request: Request): boolean {
  const key = Buffer.from(new URL(request.url).searchParams.get("key") ?? "");
  const expected = Buffer.from(rendererKey);
  return key.length === expected.length && timingSafeEqual(key, expected);
}
