import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/jetbrains-mono";
import { useEffect, useState } from "react";
import { useDelayRender } from "remotion";
import { fonts } from "@/scene-kit/theme";

/** Holds the renderer until the bundled fonts are ready, so frame 1 never uses a fallback. */
export function useVideoFonts(): void {
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading fonts"));
  useEffect(() => {
    Promise.all([document.fonts.load(`800 40px ${fonts.display}`), document.fonts.load(`400 40px ${fonts.mono}`)]).then(
      () => continueRender(handle),
      cancelRender,
    );
  }, [handle, continueRender, cancelRender]);
}
