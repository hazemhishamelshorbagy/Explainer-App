import { useContext } from "react";
import { random, spring, useCurrentFrame } from "remotion";
import type { Presenter } from "@/core/project";
import { CLOSED_MOUTH, type Mouth } from "@/core/speech";
import { FPS, type TimelineEntry } from "@/core/timeline";
import { useStage } from "@/scene-kit/stage";
import { usePalette } from "@/scene-kit/theme";
import { FileQueryContext } from "./file-query";
import { Figure } from "./figure";

const SIZE = 260;
const BLINK_EVERY = 100;

/** 1 when the eyes are closed. Blinks come at uneven times, but the same ones in every render. */
function blinkAt(frame: number): number {
  const turn = Math.floor(frame / BLINK_EVERY);
  const start = turn * BLINK_EVERY + random(`blink-${turn}`) * (BLINK_EVERY - 10);
  return Math.max(0, 1 - Math.abs(frame - start - 3) / 3);
}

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
  if (!timeline[index]?.scene.showPresenter) return null;

  const { scene, from } = timeline[index];
  const spoken = (scene.clip && mouths[scene.clip.file]) || [];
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
        blink={blinkAt(frame)}
        tilt={Math.sin(frame / 23) * (0.8 + energy * 5)}
        lift={Math.sin(frame / 17) * 1.2 + energy * 7}
        brows={Math.min(1, energy * 2)}
      />
    </div>
  );
}
