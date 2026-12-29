"use client";

import { Player, type PlayerRef } from "@remotion/player";
import clsx from "clsx";
import { Boxes, ImagePlus, Shapes, Smile, Type, Volume2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { api } from "@/core/api";
import { FORMATS, getFormat } from "@/core/formats";
import type { Layer, SceneSound } from "@/core/project";
import { buildTimeline, FPS, totalFrames } from "@/core/timeline";
import { ExplainerVideo, type ExplainerVideoProps } from "@/video/explainer-video";
import { PLACES, type PlaceId } from "@/video/city/map";
import { CityObjectPicker, ShapePicker } from "./add-dialogs";
import { ImagePicker } from "./image-picker";
import { PresenterDialog } from "./presenter-dialog";
import { SoundDialog } from "./sound-dialog";
import { useEditor } from "./store";
import { useMouths } from "./use-mouths";
import { ThumbnailButton } from "./thumbnail-button";
import { Timeline } from "./timeline";
import { VideoCanvas } from "./video-canvas";

const toolClass = "lg:flex-col lg:gap-1 lg:px-1 lg:py-2 lg:text-xs";

export function Preview() {
  const player = useRef<PlayerRef>(null);
  const projectId = useEditor((state) => state.project.id);
  const scenes = useEditor((state) => state.project.scenes);
  const selectedId = useEditor((state) => state.selectedId);
  const formatId = useEditor((state) => state.formatId);
  const setFormat = useEditor((state) => state.setFormat);
  const addLayer = useEditor((state) => state.addLayer);
  const addCityObject = useEditor((state) => state.addCityObject);
  const updateScene = useEditor((state) => state.updateScene);
  const updateProject = useEditor((state) => state.updateProject);
  const theme = useEditor((state) => state.project.theme);
  const music = useEditor((state) => state.project.music);
  const presenter = useEditor((state) => state.project.presenter);
  const mouths = useMouths(projectId, scenes, presenter !== null);
  const [adding, setAdding] = useState<"image" | "shape" | "sound" | "object" | "presenter" | null>(null);
  const scene = scenes.find(({ id }) => id === selectedId);
  const format = getFormat(formatId);
  const total = totalFrames(scenes);

  const inputProps = useMemo<ExplainerVideoProps>(
    () => ({
      scenes,
      formatId,
      theme,
      music,
      presenter,
      mouths,
      audioBaseUrl: api.audioBaseUrl(projectId),
      imageBaseUrl: api.imageBaseUrl,
      soundBaseUrl: api.soundBaseUrl,
    }),
    [scenes, formatId, theme, music, presenter, mouths, projectId],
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

  /** Makes sure the selected scene is on screen, past its entrance animations. */
  function showScene() {
    player.current?.pause();
    const entry = buildTimeline(scenes).find(({ scene }) => scene.id === selectedId);
    const frame = player.current?.getCurrentFrame() ?? 0;
    if (entry && (frame < entry.from + FPS || frame >= entry.from + entry.frames)) {
      player.current?.seekTo(entry.from + Math.floor(entry.frames * 0.75));
    }
  }

  function add(layer: Layer) {
    setAdding(null);
    showScene();
    addLayer(selectedId, layer);
  }

  function addEffect(sound: Omit<SceneSound, "id" | "at" | "volume">) {
    setAdding(null);
    const entry = buildTimeline(scenes).find(({ scene }) => scene.id === selectedId);
    if (!entry) return;
    const at = ((player.current?.getCurrentFrame() ?? 0) - entry.from) / entry.frames;
    const placed = { ...sound, id: crypto.randomUUID(), volume: 0.7, at: at >= 0 && at < 1 ? at : 0 };
    updateScene(selectedId, { sounds: [...entry.scene.sounds, placed] });
  }

  function addObject(model: string) {
    setAdding(null);
    showScene();
    if (!scene) return;
    const [x, z] = PLACES[(scene.values.to as PlaceId | undefined) ?? "gateway"].stop;
    addCityObject({ id: crypto.randomUUID(), model, x: x + 3.5, z: z + 3.5 });
  }

  return (
    <section aria-label="Preview" className="flex min-w-0 flex-col gap-3 p-3 lg:min-h-0">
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
        <ThumbnailButton player={player} />
      </div>
      {/* Tools stand beside the video, because height is what a laptop screen lacks. */}
      <div className="flex min-h-0 gap-3 max-lg:flex-col lg:flex-1">
        <div
          role="group"
          aria-label="Add to the scene"
          className="flex flex-none flex-wrap content-center gap-2 lg:w-24 lg:flex-col lg:justify-center"
        >
          <Button
            className={toolClass}
            onClick={() => add({ id: crypto.randomUUID(), kind: "text", text: "Your text" })}
          >
            <Type aria-hidden className="size-4 lg:size-5" />
            Add text
          </Button>
          <Button className={toolClass} onClick={() => setAdding("image")}>
            <ImagePlus aria-hidden className="size-4 lg:size-5" />
            Add image
          </Button>
          <Button className={toolClass} onClick={() => setAdding("shape")}>
            <Shapes aria-hidden className="size-4 lg:size-5" />
            Shape or icon
          </Button>
          <Button className={toolClass} onClick={() => setAdding("sound")}>
            <Volume2 aria-hidden className="size-4 lg:size-5" />
            Sound
          </Button>
          <Button className={toolClass} onClick={() => setAdding("presenter")}>
            <Smile aria-hidden className="size-4 lg:size-5" />
            Presenter
          </Button>
          {scene?.type === "city" && (
            <Button className={toolClass} onClick={() => setAdding("object")}>
              <Boxes aria-hidden className="size-4 lg:size-5" />
              3D object
            </Button>
          )}
        </div>
        <div className="@container-size flex h-[70vh] min-h-0 min-w-0 items-center justify-center lg:h-auto lg:flex-1">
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
              numberOfSharedAudioTags={24}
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
      </div>
      {adding === "image" && (
        <ImagePicker
          onClose={() => setAdding(null)}
          onPick={(file) => add({ id: crypto.randomUUID(), kind: "image", file })}
        />
      )}
      {adding === "shape" && <ShapePicker onClose={() => setAdding(null)} onPick={add} />}
      {adding === "object" && <CityObjectPicker onClose={() => setAdding(null)} onPick={addObject} />}
      {adding === "presenter" && <PresenterDialog video={inputProps} onClose={() => setAdding(null)} />}
      {adding === "sound" && (
        <SoundDialog
          onClose={() => setAdding(null)}
          onAddEffect={addEffect}
          onUseAsMusic={(sound) => {
            setAdding(null);
            updateProject({ music: { ...sound, volume: 0.25 } });
          }}
        />
      )}
      <Timeline player={player} />
    </section>
  );
}
