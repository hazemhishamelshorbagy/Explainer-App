"use client";

import { Player, type PlayerRef } from "@remotion/player";
import clsx from "clsx";
import { ImagePlus, Pause, Play, Type } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui";
import { api } from "@/core/api";
import { FORMATS, getFormat } from "@/core/formats";
import type { Layer } from "@/core/project";
import { buildTimeline, FPS, formatDuration, totalFrames } from "@/core/timeline";
import { ExplainerVideo, type ExplainerVideoProps } from "@/video/explainer-video";
import { ImagePicker } from "./image-picker";
import { useEditor } from "./store";
import { VideoCanvas } from "./video-canvas";

/** Play button, scene strip and scrubber. Holds the playhead state so a playing
 * video only re-renders this bar, not the whole editor. */
function Transport({ player }: { player: RefObject<PlayerRef | null> }) {
  const scenes = useEditor((state) => state.project.scenes);
  const selectedId = useEditor((state) => state.selectedId);
  const select = useEditor((state) => state.select);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const total = totalFrames(scenes);

  useEffect(() => {
    const current = player.current;
    if (!current) return;
    const onFrame = () => setFrame(current.getCurrentFrame());
    const onPlay = () => setPlaying(true);
    const onStop = () => setPlaying(false);
    current.addEventListener("frameupdate", onFrame);
    current.addEventListener("play", onPlay);
    current.addEventListener("pause", onStop);
    current.addEventListener("ended", onStop);
    return () => {
      current.removeEventListener("frameupdate", onFrame);
      current.removeEventListener("play", onPlay);
      current.removeEventListener("pause", onStop);
      current.removeEventListener("ended", onStop);
    };
  }, [player]);

  const Icon = playing ? Pause : Play;
  return (
    <div className="flex items-center gap-3">
      <Button
        variant="primary"
        className="size-11 flex-none rounded-full px-0"
        aria-label={playing ? "Pause" : "Play"}
        onClick={(event) => player.current?.toggle(event)}
      >
        <Icon aria-hidden className="size-5 fill-current" />
      </Button>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex h-7 gap-0.5">
          {buildTimeline(scenes).map(({ scene, frames }, index) => (
            <button
              key={scene.id}
              type="button"
              aria-label={`Go to scene ${index + 1}, ${formatDuration(frames)}`}
              aria-current={scene.id === selectedId}
              style={{ flexGrow: frames }}
              onClick={() => select(scene.id)}
              className={clsx(
                "min-w-0 basis-0 rounded-md text-xs font-semibold",
                scene.id === selectedId ? "bg-accent text-white" : "bg-border hover:bg-accent-soft",
              )}
            >
              {index + 1}
            </button>
          ))}
        </div>
        <input
          type="range"
          aria-label="Position in the video"
          aria-valuetext={formatDuration(frame)}
          min={0}
          max={total - 1}
          value={Math.min(frame, total - 1)}
          onChange={(event) => player.current?.seekTo(event.target.valueAsNumber)}
          className="block h-4 w-full accent-record"
        />
      </div>
      <p className="flex-none text-sm text-muted tabular-nums">
        {formatDuration(frame)} / {formatDuration(total)}
      </p>
    </div>
  );
}

export function Preview() {
  const player = useRef<PlayerRef>(null);
  const projectId = useEditor((state) => state.project.id);
  const scenes = useEditor((state) => state.project.scenes);
  const selectedId = useEditor((state) => state.selectedId);
  const formatId = useEditor((state) => state.formatId);
  const setFormat = useEditor((state) => state.setFormat);
  const addLayer = useEditor((state) => state.addLayer);
  const selectItem = useEditor((state) => state.selectItem);
  const [pickingImage, setPickingImage] = useState(false);
  const format = getFormat(formatId);
  const total = totalFrames(scenes);

  const inputProps = useMemo<ExplainerVideoProps>(
    () => ({ scenes, formatId, audioBaseUrl: api.audioBaseUrl(projectId), imageBaseUrl: api.imageBaseUrl }),
    [scenes, formatId, projectId],
  );

  const latestScenes = useRef(scenes);
  useEffect(() => {
    latestScenes.current = scenes;
  }, [scenes]);

  // Selecting a scene shows it with its animations finished, so there is
  // something to look at while editing. Edits alone never move the playhead.
  useEffect(() => {
    const entry = buildTimeline(latestScenes.current).find(({ scene }) => scene.id === selectedId);
    const current = player.current;
    if (!entry || !current) return;
    // Clicking text on the video also selects its scene. Don't jump away from it.
    const frame = current.getCurrentFrame();
    const isShowing = frame > 0 && frame >= entry.from && frame < entry.from + entry.frames;
    if (!isShowing) current.seekTo(entry.from + Math.floor(entry.frames * 0.75));
  }, [selectedId]);

  function add(layer: Layer) {
    player.current?.pause();
    addLayer(selectedId, layer);
    selectItem({ sceneId: selectedId, item: `layer.${layer.id}` });
    // Make sure the scene is on screen, past its entrance animation.
    const entry = buildTimeline(scenes).find(({ scene }) => scene.id === selectedId);
    const frame = player.current?.getCurrentFrame() ?? 0;
    if (entry && (frame < entry.from + FPS || frame >= entry.from + entry.frames)) {
      player.current?.seekTo(entry.from + Math.floor(entry.frames * 0.75));
    }
  }

  return (
    <section aria-label="Preview" className="flex min-w-0 flex-col gap-4 p-4 lg:min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Preview format" className="flex rounded-lg border border-border bg-surface p-0.5">
          {FORMATS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={option.id === formatId}
              title={option.platforms}
              onClick={() => setFormat(option.id)}
              className={clsx(
                "rounded-md px-3 py-1.5 text-sm font-semibold",
                option.id === formatId ? "bg-foreground text-white" : "hover:bg-accent-soft",
              )}
            >
              {option.label} {option.ratio}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => add({ id: crypto.randomUUID(), kind: "text", text: "Your text" })}>
            <Type aria-hidden className="size-4" />
            Add text
          </Button>
          <Button onClick={() => setPickingImage(true)}>
            <ImagePlus aria-hidden className="size-4" />
            Add image
          </Button>
          <Button
            onClick={(event) => {
              selectItem(null);
              const entry = buildTimeline(scenes).find(({ scene }) => scene.id === selectedId);
              if (entry) player.current?.seekTo(entry.from);
              player.current?.play(event);
            }}
          >
            <Play aria-hidden className="size-4" />
            Play from this scene
          </Button>
        </div>
      </div>
      <div className="@container-size flex h-[70vh] min-h-0 items-center justify-center lg:h-auto lg:flex-1">
        <VideoCanvas player={player} width={`min(100cqw, calc(100cqh * ${format.width / format.height}))`}>
          <Player
            ref={player}
            component={ExplainerVideo}
            inputProps={inputProps}
            durationInFrames={total}
            fps={FPS}
            compositionWidth={format.width}
            compositionHeight={format.height}
            clickToPlay={false}
            acknowledgeRemotionLicense
            style={{
              width: "100%",
              aspectRatio: `${format.width} / ${format.height}`,
              borderRadius: 12,
              overflow: "hidden",
            }}
          />
        </VideoCanvas>
      </div>
      {pickingImage && (
        <ImagePicker
          onClose={() => setPickingImage(false)}
          onPick={(file) => {
            setPickingImage(false);
            add({ id: crypto.randomUUID(), kind: "image", file });
          }}
        />
      )}
      <Transport player={player} />
    </section>
  );
}
