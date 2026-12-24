import type { ReactNode } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import type { Scene } from "@/core/project";

export const TRANSITION_FRAMES = 15;

/** Brings a scene in over the last picture of the one before it. */
export function Transition({ kind, children }: { kind: Scene["transition"]; children: ReactNode }) {
  const frame = useCurrentFrame();
  const shown = interpolate(frame, [0, TRANSITION_FRAMES], [0, 1], {
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  if (kind === "cut" || shown === 1) return children;
  const style = {
    fade: { opacity: shown },
    slide: { transform: `translateX(${(1 - shown) * 100}%)` },
    zoom: { opacity: shown, transform: `scale(${0.7 + shown * 0.3})` },
    wipe: { clipPath: `inset(0 ${(1 - shown) * 100}% 0 0)` },
  }[kind];
  return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
}
