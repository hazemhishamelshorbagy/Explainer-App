import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/cairo";
import "@fontsource-variable/caveat";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/lora";
import { useEffect, useState } from "react";
import { useDelayRender } from "remotion";
import { fonts } from "@/scene-kit/theme";

/** Fonts come in pieces per alphabet. This text makes the browser fetch the Latin and Arabic ones. */
const SAMPLE = "Aaأب";

/** Holds the renderer until the bundled fonts are ready, so frame 1 never uses a fallback. */
export function useVideoFonts(): void {
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading fonts"));
  useEffect(() => {
    Promise.all(Object.values(fonts).map((font) => document.fonts.load(`800 40px ${font}`, SAMPLE))).then(
      () => continueRender(handle),
      cancelRender,
    );
  }, [handle, continueRender, cancelRender]);
}
