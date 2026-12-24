import { createContext, useContext } from "react";
import type { ItemStyle } from "@/core/project";

/** Colors used inside videos. The editor's own colors live in globals.css. */
const fresh = {
  sky: "#dcebf5",
  ground: "#c9e4d3",
  groundEdge: "#a9cfb8",
  road: "#f3f0fa",
  roadLine: "#cfc6ea",
  /** Text, and dark boxes with `white` text on them. */
  ink: "#1f2a44",
  inkSoft: "#55617d",
  /** Cards with `ink` text on them. */
  white: "#ffffff",
  coral: "#ff7a59",
  coralDark: "#d9532f",
  sun: "#ffc857",
  blue: "#5aa9f0",
  lilac: "#a996ec",
  leaf: "#7cc49a",
  success: "#1f9d6f",
  error: "#d93a45",
};

export type Palette = typeof fresh;

/** The default colors. Inside a look, use `usePalette()` so the video's theme applies. */
export const palette: Readonly<Palette> = fresh;

/** To add a theme, add an entry here. Colors it leaves out come from "Fresh". */
export const THEMES: Record<string, { name: string; colors: Partial<Palette> }> = {
  fresh: { name: "Fresh", colors: {} },
  night: {
    name: "Night",
    colors: {
      sky: "#151b33",
      ground: "#22305a",
      groundEdge: "#1a2548",
      road: "#3a4778",
      roadLine: "#7f8dc4",
      ink: "#f1f4ff",
      inkSoft: "#aab4d8",
      white: "#2b3765",
      coral: "#e0583a",
      sun: "#5b46c9",
      blue: "#3f7fd6",
      lilac: "#3d3380",
      leaf: "#3f8f7a",
      success: "#58dba4",
      error: "#ff8088",
    },
  },
  sunset: {
    name: "Sunset",
    colors: {
      sky: "#ffe3d1",
      ground: "#f6cfa4",
      groundEdge: "#e3ac7a",
      road: "#fff4ea",
      roadLine: "#efc3a6",
      ink: "#47203a",
      inkSoft: "#7d5268",
      coral: "#f2694b",
      sun: "#ffb03b",
      blue: "#e8879c",
      lilac: "#d99bc4",
      leaf: "#c9a24c",
    },
  },
  mint: {
    name: "Mint",
    colors: {
      sky: "#d5f3ea",
      ground: "#aee3cf",
      groundEdge: "#84c9b0",
      road: "#f2fbf8",
      roadLine: "#b4ddd0",
      ink: "#0f3d3e",
      inkSoft: "#3f6b6b",
      sun: "#a5e887",
      blue: "#37b3b8",
      lilac: "#7ccfc0",
      leaf: "#3fa67c",
    },
  },
  mono: {
    name: "Black and white",
    colors: {
      sky: "#ececec",
      ground: "#dadada",
      groundEdge: "#bdbdbd",
      road: "#f7f7f7",
      roadLine: "#c4c4c4",
      ink: "#161616",
      inkSoft: "#5c5c5c",
      sun: "#ffffff",
      blue: "#8f8f8f",
      lilac: "#c9c9c9",
      leaf: "#a3a3a3",
    },
  },
};

export const getPalette = (theme: string): Palette => ({ ...fresh, ...THEMES[theme]?.colors });

export const PaletteContext = createContext<Palette>(fresh);

/** The colors of the video being drawn. */
export const usePalette = () => useContext(PaletteContext);

// Cairo comes second everywhere, so Arabic letters always have a font.
export const fonts = {
  display: "'Bricolage Grotesque Variable', 'Cairo Variable', sans-serif",
  arabic: "'Cairo Variable', sans-serif",
  serif: "'Lora Variable', 'Cairo Variable', serif",
  hand: "'Caveat Variable', 'Cairo Variable', cursive",
  mono: "'JetBrains Mono Variable', 'Cairo Variable', monospace",
} as const satisfies Record<NonNullable<ItemStyle["font"]>, string>;
