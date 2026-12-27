import { useContext, useMemo } from "react";
import { spring, useCurrentFrame } from "remotion";
import { findStresses, timeFeelings } from "@/core/feelings";
import type { Presenter } from "@/core/project";
import { CLOSED_MOUTH, type Mouth } from "@/core/speech";
import { FPS, type TimelineEntry } from "@/core/timeline";
import { useStage } from "@/scene-kit/stage";
import { usePalette } from "@/scene-kit/theme";
import { act } from "./acting";
import { FileQueryContext } from "./file-query";
import { Figure } from "./figure";

const SIZE = 260;
const NO_VOICE: Mouth[] = [];
/** Your cartoon, in one corner for the whole video, so it doesn't slide away with the scenes. */
export function PresenterOverlay({
  presenter,
  timeline,
  mouths,
  imageBaseUrl,
}: {
  presenter: Presenter;
  timeline: TimelineEntry[];
  mouths: Record<string, Mouth[]>;
  imageBaseUrl: string;
}) {
  const frame = useCurrentFrame();
  const { unit, content } = useStage();
  const palette = usePalette();
  const fileQuery = useContext(FileQueryContext);
  const index = timeline.findLastIndex(({ from }) => from <= frame);
  const { scene, from, frames } = timeline[index];
  const spoken = (scene.clip && mouths[scene.clip.file]) || NO_VOICE;
  const beats = useMemo(
    () => timeFeelings(scene.narration, spoken.length || frames, scene.feeling),
    [scene.narration, spoken, frames, scene.feeling],
  );
  const stresses = useMemo(() => findStresses(spoken.map(({ open }) => open)), [spoken]);
  if (!scene.showPresenter) return null;

  const at = frame - from;
  const mouth = spoken[at] ?? CLOSED_MOUTH;
  const nearby = spoken.slice(Math.max(0, at - 8), at + 9);
  const energy = nearby.reduce((sum, { open }) => sum + open, 0) / 17;

  const hiddenBefore = timeline.slice(0, index).findLastIndex(({ scene }) => !scene.showPresenter);
  const enter = spring({ frame: frame - timeline[hiddenBefore + 1].from, fps: FPS, config: { damping: 14 } });
  const width = SIZE * unit * presenter.size;
  const height = (width * 270) / 240;
  const [vertical, horizontal] = presenter.corner.split("-");
  return (
    <div
      style={{
        position: "absolute",
        left: horizontal === "left" ? content.left : content.left + content.width - width,
        // The caption sits right below `content`, so the two never overlap.
        top: vertical === "top" ? content.top : content.top + content.height - height,
        width,
        height,
        transform: `scale(${enter})`,
        transformOrigin: `${horizontal} ${vertical}`,
        pointerEvents: "none",
      }}
    >
      <Figure
        pictureUrl={(file) => `${imageBaseUrl}/${file}${fileQuery}`}
        presenter={presenter}
        background={palette.sun}
        ring={palette.ink}
        mouth={mouth}
        expression={act({ frame, at, beats, stresses, energy })}
      />
    </div>
  );
}
