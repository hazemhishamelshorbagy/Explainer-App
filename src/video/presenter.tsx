import { useContext, useMemo } from "react";
import { Easing, interpolate, spring, useCurrentFrame } from "remotion";
import { findStresses, timeFeelings } from "@/core/feelings";
import type { Presenter } from "@/core/project";
import { CLOSED_MOUTH, type Mouth } from "@/core/speech";
import { FPS, type TimelineEntry } from "@/core/timeline";
import { useStage } from "@/scene-kit/stage";
import { usePalette } from "@/scene-kit/theme";
import { act } from "./acting";
import { FileQueryContext } from "./file-query";
import { Figure } from "./figure";
import { placePresenter, PRESENTER_ITEM } from "./presenter-place";

const GLIDE_FRAMES = 18;
const NO_VOICE: Mouth[] = [];
/** Your cartoon, on top of the scenes, so it doesn't slide away with them. It glides to its place in each one. */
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
  const stage = useStage();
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
  const place = placePresenter(stage, presenter, scene.styles[PRESENTER_ITEM]);
  const before = timeline[index - 1]?.scene;
  const last = before?.showPresenter ? placePresenter(stage, presenter, before.styles[PRESENTER_ITEM]) : place;
  const glide = interpolate(at, [0, GLIDE_FRAMES], [0, 1], {
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const between = (side: "left" | "top" | "width" | "height") => last[side] + (place[side] - last[side]) * glide;
  return (
    <div
      data-item={PRESENTER_ITEM}
      data-scene={scene.id}
      // For the editor: what dragging it one design pixel changes, and from where.
      data-place={JSON.stringify({
        x: place.x,
        y: place.y,
        travelX: place.travel.x / stage.unit,
        travelY: place.travel.y / stage.unit,
      })}
      style={{
        position: "absolute",
        left: between("left"),
        top: between("top"),
        width: between("width"),
        height: between("height"),
        transform: `scale(${enter})`,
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
