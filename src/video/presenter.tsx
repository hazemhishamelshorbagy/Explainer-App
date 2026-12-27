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
const LEAVE_FRAMES = 10;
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
  const at = frame - from;
  const before = timeline[index - 1]?.scene;
  // Shrinks away at the start of a scene without the presenter, instead of vanishing.
  const isLeaving = !scene.showPresenter && at < LEAVE_FRAMES && before?.showPresenter;
  if (!scene.showPresenter && !isLeaving) return null;

  const mouth = spoken[at] ?? CLOSED_MOUTH;
  const nearby = spoken.slice(Math.max(0, at - 8), at + 9);
  const energy = nearby.reduce((sum, { open }) => sum + open, 0) / 17;

  const hiddenBefore = timeline.slice(0, index).findLastIndex(({ scene }) => !scene.showPresenter);
  // Waits for the scene change to be nearly over.
  const arrives = timeline[hiddenBefore + 1].from + (hiddenBefore < 0 ? 0 : LEAVE_FRAMES);
  const size = isLeaving
    ? interpolate(at, [0, LEAVE_FRAMES], [1, 0], { easing: Easing.in(Easing.cubic) })
    : spring({ frame: frame - arrives, fps: FPS, config: { damping: 14 } });
  const place = placePresenter(stage, presenter, (isLeaving ? before : scene).styles[PRESENTER_ITEM]);
  const last = before?.showPresenter ? placePresenter(stage, presenter, before.styles[PRESENTER_ITEM]) : place;
  const glide = interpolate(at, [0, GLIDE_FRAMES], [0, 1], {
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const between = (side: "left" | "top" | "width" | "height") => last[side] + (place[side] - last[side]) * glide;
  return (
    <div
      {...(!isLeaving && { "data-item": PRESENTER_ITEM, "data-scene": scene.id })}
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
        transform: `scale(${size})`,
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
