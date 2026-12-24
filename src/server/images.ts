type ImageExtension = "png" | "jpg" | "webp" | "svg";

export const IMAGE_TYPES: Record<ImageExtension, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
};

/** Looks at the bytes, because a file's name can claim to be anything. */
export function detectImage(bytes: Uint8Array): ImageExtension | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  const text = new TextDecoder().decode(bytes.subarray(0, 2000)).replace(/^\uFEFF/, "").trimStart();
  if (/^(<\?xml|<!--|<!DOCTYPE svg|<svg)/i.test(text) && /<svg[\s>]/i.test(text)) return "svg";
  return null;
}

/** "Company Logo.PNG" becomes "company-logo-1a2b3c4d.png". */
export function libraryFileName(original: string, extension: string, fallback: string): string {
  const slug = original.replace(/\.[^.]*$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  return `${slug || fallback}-${crypto.randomUUID().slice(0, 8)}.${extension}`;
}
