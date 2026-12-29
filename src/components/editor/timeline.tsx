"use client";

import clsx from "clsx";
import { ChevronDown, ChevronUp, Pause, Play, StepForward, Volume2 } from "lucide-react";
import { useRef, useState, useEffect, type PointerEvent, type RefObject } from "react";
import type { PlayerRef } from "@remotion/player";
import { Button, IconButton } from "@/components/ui";
import { DEFAULT_STYLE, type Scene } from "@/core/project";
import { buildTimeline, FPS, formatDuration, sceneFrames, totalFrames, type TimelineEntry } from "@/core/timeline";
import { listItems } from "./items";
import { useEditor } from "./store";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Follows the pointer until it's released. `begin` gets a function that receives
 * the distance so far, as a share of the row's width.
 */
function useBarDrag() {
  const active = useRef<{ x: number; width: number; onDrag: (moved: number) => void } | null>(null);
  const begin = (event: PointerEvent<HTMLElement>, onDrag: (moved: number) => void) => {
    const row = event.currentTarget.closest("[data-row]");
    if (event.button !== 0 || !row) return;
    event.stopPropagation();
    active.current = { x: event.clientX, width: row.getBoundingClientRect().width, onDrag };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const end = () => {
    active.current = null;
  };
  const follow = {
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const drag = active.current;
      if (drag) drag.onDrag((event.clientX - drag.x) / drag.width);
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
  return { begin, follow };
}

function ItemBar({
  scene,
  item,
  label,
  selected,
  onSelect,
}: {
  scene: Scene;
  item: string;
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const styleItem = useEditor((state) => state.styleItem);
  const { from, until } = scene.styles[item] ?? DEFAULT_STYLE;
  const shortest = (0.2 * FPS) / sceneFrames(scene);
  const { begin, follow } = useBarDrag();

  // These keep the values from the moment the drag began.
  const moveStart = (moved: number) => styleItem(scene.id, item, { from: clamp(from + moved, 0, until - shortest) });
  const moveEnd = (moved: number) => styleItem(scene.id, item, { until: clamp(until + moved, from + shortest, 1) });
  const moveBoth = (moved: number) => {
    const shift = clamp(moved, -from, 1 - until);
    if (shift !== 0) styleItem(scene.id, item, { from: from + shift, until: Math.min(1, until + shift) });
  };

  return (
    <div
      className={clsx(
        "absolute inset-y-0.5 flex touch-none items-center rounded-md text-xs font-semibold",
        selected ? "bg-accent text-white" : "bg-accent-soft hover:brightness-95",
      )}
      style={{ left: `${from * 100}%`, width: `${(until - from) * 100}%` }}
    >
      <span
        aria-hidden
        className="h-full w-2 flex-none cursor-ew-resize rounded-l-md bg-accent/40"
        onPointerDown={(event) => begin(event, moveStart)}
        {...follow}
      />
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className="h-full min-w-0 flex-1 truncate px-1.5 text-left"
        onPointerDown={(event) => begin(event, moveBoth)}
        {...follow}
      >
        {label}
      </button>
      <span
        aria-hidden
        className="h-full w-2 flex-none cursor-ew-resize rounded-r-md bg-accent/40"
        onPointerDown={(event) => begin(event, moveEnd)}
        {...follow}
      />
    </div>
  );
}

function SoundMarker({ scene, sound }: { scene: Scene; sound: Scene["sounds"][number] }) {
  const updateScene = useEditor((state) => state.updateScene);
  const length = Math.min(1 - sound.at, (sound.durationMs / 1000) * (FPS / sceneFrames(scene)));
  const place = (at: number) =>
    updateScene(scene.id, {
      sounds: scene.sounds.map((other) => (other.id === sound.id ? { ...other, at: clamp(at, 0, 0.99) } : other)),
    });
  const { begin, follow } = useBarDrag();
  return (
    <button
      type="button"
      aria-label={`${sound.name}. Arrow keys move it.`}
      onPointerDown={(event) => begin(event, (moved) => place(sound.at + moved))}
      {...follow}
      onKeyDown={(event) => {
        const step = { ArrowLeft: -0.01, ArrowRight: 0.01 }[event.key];
        if (step) place(sound.at + step);
      }}
      className="absolute inset-y-0.5 flex min-w-16 touch-none items-center gap-1 truncate rounded-md bg-sound px-1.5 text-xs font-semibold"
      style={{ left: `${sound.at * 100}%`, width: `${length * 100}%` }}
    >
      <Volume2 aria-hidden className="size-3 flex-none" />
      {sound.name}
    </button>
  );
}

/** One row per thing in the scene. Drag a bar to move it in time, or its ends to change how long it stays. */
function SceneTracks({
  entry,
  frame,
  onSeek,
}: {
  entry: TimelineEntry;
  frame: number;
  onSeek: (frame: number) => void;
}) {
  const selectedItem = useEditor((state) => state.selectedItem);
  const selectItem = useEditor((state) => state.selectItem);
  const { scene, from, frames } = entry;
  const share = (frame - from) / frames;

  return (
    <div className="max-h-22 overflow-y-auto [@media(min-height:800px)]:max-h-36 rounded-lg border border-border bg-surface">
      <div
        className="relative"
        onPointerDown={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          onSeek(from + Math.round(clamp((event.clientX - box.left) / box.width, 0, 0.999) * frames));
        }}
      >
        {listItems(scene).map(({ item, details }) => (
          <div key={item} data-row className="relative h-7 border-b border-border/60">
            <ItemBar
              scene={scene}
              item={item}
              label={details.text ?? details.label}
              selected={selectedItem === item}
              onSelect={() => {
                const style = scene.styles[item] ?? DEFAULT_STYLE;
                if (share < style.from || share >= style.until) {
                  onSeek(from + Math.round(((style.from + style.until) / 2) * frames));
                }
                selectItem({ sceneId: scene.id, item });
              }}
            />
          </div>
        ))}
        {scene.sounds.map((sound) => (
          <div key={sound.id} data-row className="relative h-7 border-b border-border/60">
            <SoundMarker scene={scene} sound={sound} />
          </div>
        ))}
        {share >= 0 && share < 1 && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-record"
            style={{ left: `${share * 100}%` }}
          />
        )}
      </div>
    </div>
  );
}

/** Play button, scene strip, scrubber and tracks. Holds the playhead state so a
 * playing video only re-renders this part, not the whole editor. */
export function Timeline({ player }: { player: RefObject<PlayerRef | null> }) {
  const scenes = useEditor((state) => state.project.scenes);
  const selectedId = useEditor((state) => state.selectedId);
  const select = useEditor((state) => state.select);
  const selectItem = useEditor((state) => state.selectItem);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showTracks, setShowTracks] = useState(true);
  const total = totalFrames(scenes);
  const timeline = buildTimeline(scenes);
  // With many scenes the buttons get too narrow for every number.
  const numberEvery = timeline.length > 60 ? 10 : timeline.length > 24 ? 5 : 1;
  const entry = timeline.find(({ scene }) => scene.id === selectedId);

  useEffect(() => {
    const current = player.current;
    if (!current) return;
    // The player reports a frame while React is still finishing it. Updating right then makes a
    // slow computer chain one update to the next without a break, which React takes for an endless loop.
    let request = 0;
    const onFrame = () => {
      cancelAnimationFrame(request);
      request = requestAnimationFrame(() => setFrame(current.getCurrentFrame()));
    };
    const onPlay = () => setPlaying(true);
    const onStop = () => setPlaying(false);
    current.addEventListener("frameupdate", onFrame);
    current.addEventListener("play", onPlay);
    current.addEventListener("pause", onStop);
    current.addEventListener("ended", onStop);
    return () => {
      cancelAnimationFrame(request);
      current.removeEventListener("frameupdate", onFrame);
      current.removeEventListener("play", onPlay);
      current.removeEventListener("pause", onStop);
      current.removeEventListener("ended", onStop);
    };
  }, [player]);

  const Icon = playing ? Pause : Play;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <Button
          variant="primary"
          className="size-11 flex-none rounded-full px-0"
          aria-label={playing ? "Pause" : "Play"}
          onClick={(event) => {
            selectItem(null); // so animations play instead of holding still for editing
            player.current?.toggle(event);
          }}
        >
          <Icon aria-hidden className="size-5 fill-current" />
        </Button>
        <IconButton
          label="Play from this scene"
          onClick={(event) => {
            selectItem(null);
            if (entry) player.current?.seekTo(entry.from);
            player.current?.play(event);
          }}
        >
          <StepForward aria-hidden className="size-5" />
        </IconButton>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex h-7 gap-0.5">
            {timeline.map(({ scene, frames }, index) => (
              <button
                key={scene.id}
                type="button"
                aria-label={`Go to scene ${index + 1}, ${formatDuration(frames)}`}
                aria-current={scene.id === selectedId}
                style={{ flexGrow: frames }}
                onClick={() => select(scene.id)}
                className={clsx(
                  "flex min-w-0 basis-0 items-center justify-center rounded-md text-xs font-semibold",
                  scene.id === selectedId ? "bg-accent text-white" : "bg-border hover:bg-accent-soft",
                )}
              >
                {(scene.id === selectedId || (index + 1) % numberEvery === 0) && (
                  // May be wider than its button, so it is drawn over the next one.
                  <span className="pointer-events-none relative z-10">{index + 1}</span>
                )}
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
        <IconButton
          label={showTracks ? "Hide the timeline" : "Show the timeline"}
          aria-expanded={showTracks}
          onClick={() => setShowTracks(!showTracks)}
        >
          {showTracks ? <ChevronDown aria-hidden className="size-5" /> : <ChevronUp aria-hidden className="size-5" />}
        </IconButton>
      </div>
      {entry && showTracks && (
        <SceneTracks entry={entry} frame={frame} onSeek={(next) => player.current?.seekTo(next)} />
      )}
    </div>
  );
}
