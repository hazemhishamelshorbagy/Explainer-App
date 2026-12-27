import type { ReactNode } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import type { Scene } from "@/core/project";
import { textDirection } from "@/scene-kit/direction";

type Motion = Exclude<Scene["transition"], "smooth"> | "push" | "push-back";

/** Looks that show the same place from scene to scene. */
const CONTINUES = ["city", "phone"];

export const transitionFrames = (motion: Motion) => (motion.startsWith("push") ? 22 : 15);

/**
 * "Smooth" depends on the two scenes. In the 3D city, and on the same phone, the picture already continues,
 * so only what is on it changes over. Any other two move together, like one long page, in the direction the text is read.
 */
export function pickMotion(scene: Scene, before: Scene | undefined): Motion {
  if (!before) return "cut";
  if (scene.transition !== "smooth") return scene.transition;
  if (scene.type === before.type && CONTINUES.includes(scene.type)) return "fade";
  return textDirection(scene.narration) === "rtl" ? "push-back" : "push";
}

function useShown(motion: Motion) {
  return interpolate(useCurrentFrame(), [0, transitionFrames(motion)], [0, 1], {
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
}

/** Brings a scene in over the last picture of the one before it. */
export function Entering({ motion, children }: { motion: Motion; children: ReactNode }) {
  const shown = useShown(motion);
  if (motion === "cut" || shown === 1) return children;
  const style = {
    fade: { opacity: shown },
    slide: { transform: `translateX(${(1 - shown) * 100}%)` },
    push: { transform: `translateX(${(1 - shown) * 100}%)` },
    "push-back": { transform: `translateX(${(shown - 1) * 100}%)` },
    zoom: { opacity: shown, transform: `scale(${0.7 + shown * 0.3})` },
    wipe: { clipPath: `inset(0 ${(1 - shown) * 100}% 0 0)` },
  }[motion];
  return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
}

/** The last picture of a scene. When two scenes move together, it is pushed out by the next one. */
export function Leaving({ motion, children }: { motion: Motion; children: ReactNode }) {
  const shown = useShown(motion);
  const way = { push: -100, "push-back": 100 }[motion as string] ?? 0;
  return <AbsoluteFill style={{ transform: `translateX(${way * shown}%)` }}>{children}</AbsoluteFill>;
}
