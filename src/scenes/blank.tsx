import { AbsoluteFill } from "remotion";
import { defineScene } from "@/scene-kit/define-scene";
import { field } from "@/scene-kit/fields";
import { useBackground } from "@/scene-kit/stage";
import { usePalette } from "@/scene-kit/theme";

type Background = "sky" | "sun" | "ground" | "lilac" | "white";

function Blank({ background }: { background: Background }) {
  const color = usePalette()[background];
  return <AbsoluteFill style={{ background: useBackground(color) }} />;
}

export default defineScene({
  id: "blank",
  name: "Blank canvas",
  description: "Just a background. Add your own text, shapes and images.",
  dimension: "2D",
  fields: {
    background: field.select<Background>({
      label: "Background",
      options: { sky: "Light blue", sun: "Yellow", ground: "Green", lilac: "Purple", white: "White" },
      default: "sky",
    }),
  },
  Component: Blank,
});
