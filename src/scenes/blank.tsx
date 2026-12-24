import { AbsoluteFill } from "remotion";
import { defineScene } from "@/scene-kit/define-scene";
import { field } from "@/scene-kit/fields";
import { palette } from "@/scene-kit/theme";

const BACKGROUNDS = {
  sky: palette.sky,
  sun: palette.sun,
  ground: palette.ground,
  lilac: palette.lilac,
  white: palette.white,
};

export default defineScene({
  id: "blank",
  name: "Blank canvas",
  description: "Just a background. Add your own text and images.",
  dimension: "2D",
  fields: {
    background: field.select({
      label: "Background",
      options: { sky: "Light blue", sun: "Yellow", ground: "Green", lilac: "Purple", white: "White" },
      default: "sky",
    }),
  },
  Component: ({ background }) => <AbsoluteFill style={{ background: BACKGROUNDS[background] }} />,
});
