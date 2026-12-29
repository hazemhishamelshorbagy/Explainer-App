/**
 * Export formats. To support a new platform, add one entry here: the preview,
 * the format picker and the renderer all read this list.
 */
export interface FormatPreset {
  id: string;
  label: string;
  ratio: string;
  platforms: string;
  width: number;
  height: number;
  /** Pixels covered by the platform's own buttons and text. Scenes stay inside. */
  safeArea: { top: number; right: number; bottom: number; left: number };
}

const margin = (px: number) => ({ top: px, right: px, bottom: px, left: px });

export const FORMATS = [
  {
    id: "portrait-4x5",
    label: "Portrait",
    ratio: "4:5",
    platforms: "LinkedIn, Facebook and Instagram feed",
    width: 1080,
    height: 1350,
    safeArea: margin(72),
  },
  {
    id: "reel-9x16",
    label: "Reel",
    ratio: "9:16",
    platforms: "YouTube Shorts, Facebook and Instagram Reels",
    width: 1080,
    height: 1920,
    safeArea: { top: 270, right: 130, bottom: 400, left: 72 },
  },
  {
    id: "square-1x1",
    label: "Square",
    ratio: "1:1",
    platforms: "LinkedIn, Facebook and Instagram feed",
    width: 1080,
    height: 1080,
    safeArea: margin(64),
  },
  {
    id: "landscape-16x9",
    label: "Landscape",
    ratio: "16:9",
    platforms: "YouTube and LinkedIn",
    width: 1920,
    height: 1080,
    safeArea: margin(72),
  },
] as const satisfies readonly FormatPreset[];

export type FormatId = (typeof FORMATS)[number]["id"];

export const FORMAT_IDS = FORMATS.map((format) => format.id) as [FormatId, ...FormatId[]];

export const DEFAULT_FORMAT_ID: FormatId = "portrait-4x5";

export function getFormat(id: FormatId): FormatPreset {
  const format = FORMATS.find((candidate) => candidate.id === id);
  if (!format) throw new Error(`Unknown format: ${id}`);
  return format;
}

/**
 * How many real pixels one design pixel takes. Looks are designed on a frame
 * 1080 wide. Wide videos are watched smaller on a phone, so they draw a bit larger.
 */
export function designUnit({ width, height }: Pick<FormatPreset, "width" | "height">): number {
  return (Math.min(width, height) / 1080) * (width > height ? 1.2 : 1);
}
