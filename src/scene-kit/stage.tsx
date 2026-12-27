import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { designUnit, type FormatPreset } from "@/core/formats";
import type { Presenter, Scene } from "@/core/project";
import { fonts, usePalette } from "./theme";

export const FormatContext = createContext<FormatPreset | null>(null);

/** The scene being drawn. Lets text and backgrounds apply changes made by hand. */
export const SceneContext = createContext<Scene | null>(null);

/** The person who tells this video, for looks that leave room for them. A scene can still hide them. */
export const PresenterContext = createContext<Presenter | null>(null);

const CAPTION_BAND = 190;

/**
 * Where a scene may draw. Sizes multiplied by `unit` look the same in every
 * format, and `content` already leaves out the platform's buttons and captions.
 */
export function measureStage(format: FormatPreset) {
  const { width, height, safeArea } = format;
  const isWide = width > height;
  const unit = designUnit(format);
  const captionBand = CAPTION_BAND * unit;
  return {
    width,
    height,
    unit,
    isWide,
    captionBand,
    safeArea,
    content: {
      left: safeArea.left,
      top: safeArea.top,
      width: width - safeArea.left - safeArea.right,
      height: height - safeArea.top - safeArea.bottom - captionBand,
    },
  };
}

export type StageInfo = ReturnType<typeof measureStage>;

export function useStage(): StageInfo {
  const format = useContext(FormatContext);
  if (!format) throw new Error("useStage must be used inside a scene");
  return measureStage(format);
}

/** The background picked for this scene, or the look's own. */
export function useBackground(own: string): string {
  return useContext(SceneContext)?.background ?? own;
}

/** Background plus a content box that respects the safe areas. */
export function Stage({
  children,
  background,
  style,
}: {
  children: ReactNode;
  background?: string;
  style?: CSSProperties;
}) {
  const { content } = useStage();
  const palette = usePalette();
  const color = useBackground(background ?? palette.sky);
  return (
    <AbsoluteFill style={{ background: color, color: palette.ink, fontFamily: fonts.display }}>
      <div
        style={{
          position: "absolute",
          ...content,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          ...style,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
}

/** 0 to 1 with a soft landing, starting at `delay` frames. */
export function useEnter(delay = 0): number {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 18, stiffness: 120 } });
}

/** 0 to 1 between two points of the scene, each given as a share of its length. */
export function useProgress(start: number, end: number): number {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return interpolate(frame, [start * durationInFrames, end * durationInFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
}
