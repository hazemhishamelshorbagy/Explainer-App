"use client";

import { Trash2 } from "lucide-react";
import { Button, IconButton, LabeledField, SliderInput } from "@/components/ui";
import type { Scene } from "@/core/project";
import { FPS, sceneFrames } from "@/core/timeline";
import { getPalette, THEMES } from "@/scene-kit/theme";
import { useEditor } from "./store";
import { Swatches } from "./swatches";

const TRANSITION_NAMES: Record<Scene["transition"], string> = {
  smooth: "Smooth, moves together",
  cut: "Straight cut",
  fade: "Fade",
  slide: "Slide over",
  zoom: "Zoom in",
  wipe: "Wipe",
};
const percent = (value: number) => `${Math.round(value * 100)}%`;

export function SceneStyle({ scene }: { scene: Scene }) {
  const updateScene = useEditor((state) => state.updateScene);
  const setTransitionEverywhere = useEditor((state) => state.setTransitionEverywhere);
  const scenes = useEditor((state) => state.project.scenes);
  const restoreCity = useEditor((state) => state.restoreCity);
  const isFirst = useEditor((state) => state.project.scenes[0].id === scene.id);
  const removed = Object.entries(scene.styles).filter(([item, style]) => item.startsWith("3d.") && style.hidden).length;
  const seconds = sceneFrames(scene) / FPS;
  const changeSound = (id: string, volume: number | null) =>
    updateScene(scene.id, {
      sounds:
        volume === null
          ? scene.sounds.filter((sound) => sound.id !== id)
          : scene.sounds.map((sound) => (sound.id === id ? { ...sound, volume } : sound)),
    });

  return (
    <div className="space-y-4 border-t border-border pt-5">
      {scene.type === "city" && removed > 0 && (
        <Button onClick={restoreCity}>
          Bring back {removed} deleted 3D {removed === 1 ? "object" : "objects"}
        </Button>
      )}
      <Swatches
        label="Background"
        value={scene.background}
        resetLabel="Original"
        onChange={(background) => updateScene(scene.id, { background })}
      />
      {!isFirst && (
        <div className="space-y-2">
          <LabeledField label="How this scene comes in">
            {(input) => (
              <select
                {...input}
                value={scene.transition}
                onChange={(event) => updateScene(scene.id, { transition: event.target.value as Scene["transition"] })}
              >
                {Object.entries(TRANSITION_NAMES).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            )}
          </LabeledField>
          {scenes.slice(1).some(({ transition }) => transition !== scene.transition) && (
            <Button onClick={() => setTransitionEverywhere(scene.transition)}>Use it for every scene</Button>
          )}
        </div>
      )}
      {scene.sounds.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Sound effects</h3>
          {scene.sounds.map((sound) => (
            <div key={sound.id} className="flex items-center gap-2">
              <span className="w-24 truncate text-sm">
                {sound.name} <span className="text-muted">{(sound.at * seconds).toFixed(1)}s</span>
              </span>
              <div className="min-w-0 flex-1">
                <SliderInput
                  label={`${sound.name} volume`}
                  min={0}
                  max={1}
                  step={0.05}
                  value={sound.volume}
                  format={percent}
                  onChange={(volume) => changeSound(sound.id, volume)}
                />
              </div>
              <IconButton label={`Delete ${sound.name}`} onClick={() => changeSound(sound.id, null)}>
                <Trash2 aria-hidden className="size-4" />
              </IconButton>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function VideoStyle() {
  const theme = useEditor((state) => state.project.theme);
  const music = useEditor((state) => state.project.music);
  const updateProject = useEditor((state) => state.updateProject);
  return (
    <div className="space-y-4 border-t border-border pt-5">
      <h3 className="font-bold">Whole video</h3>
      <div role="group" aria-label="Color theme" className="grid grid-cols-2 gap-2">
        {Object.entries(THEMES).map(([id, { name }]) => {
          const { sky, sun, coral, lilac, ink } = getPalette(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={theme === id}
              onClick={() => updateProject({ theme: id })}
              className="rounded-lg border border-border p-2 text-left text-xs font-semibold hover:border-accent aria-pressed:border-accent aria-pressed:ring-2 aria-pressed:ring-accent"
            >
              <span aria-hidden className="mb-1.5 flex h-6 overflow-hidden rounded">
                {[sky, sun, coral, lilac, ink].map((color, index) => (
                  <span key={index} className="flex-1" style={{ background: color }} />
                ))}
              </span>
              {name}
            </button>
          );
        })}
      </div>
      {music ? (
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <p className="min-w-0 flex-1 truncate text-sm font-semibold">Music: {music.name}</p>
            <IconButton label="Remove music" onClick={() => updateProject({ music: null })}>
              <Trash2 aria-hidden className="size-4" />
            </IconButton>
          </div>
          <SliderInput
            label="Music volume"
            min={0}
            max={1}
            step={0.05}
            value={music.volume}
            format={percent}
            onChange={(volume) => updateProject({ music: { ...music, volume } })}
          />
          <p className="text-xs text-muted">It repeats if it&apos;s short, and gets quieter while you talk.</p>
        </div>
      ) : (
        <p className="text-xs text-muted">No music yet. Add some with the Sound button above the video.</p>
      )}
    </div>
  );
}
