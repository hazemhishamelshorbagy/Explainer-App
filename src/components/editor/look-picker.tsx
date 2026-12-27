"use client";

import { Thumbnail } from "@remotion/player";
import clsx from "clsx";
import { Dialog } from "@/components/ui";
import { createScene } from "@/core/project";
import { FPS } from "@/core/timeline";
import { getFormat } from "@/core/formats";
import { sceneDefinitions } from "@/scene-kit/registry";
import { ExplainerVideo, type ExplainerVideoProps } from "@/video/explainer-video";

const THUMBNAIL_SECONDS = 5;
const format = getFormat("square-1x1");
const examples = sceneDefinitions.map((definition) => ({
  definition,
  props: {
    scenes: [createScene(definition.id, { seconds: THUMBNAIL_SECONDS })],
    formatId: "square-1x1",
    audioBaseUrl: "",
    imageBaseUrl: "",
    soundBaseUrl: "",
    theme: "fresh",
    music: null,
    presenter: null,
  } satisfies ExplainerVideoProps,
}));

export function LookPicker({
  current,
  onPick,
  onClose,
}: {
  current: string;
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <Dialog title="Pick a look" onClose={onClose} className="max-w-4xl">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {examples.map(({ definition, props }) => (
          <li key={definition.id}>
            <button
              type="button"
              aria-pressed={definition.id === current}
              onClick={() => onPick(definition.id)}
              className={clsx(
                "flex h-full w-full flex-col overflow-hidden rounded-xl border text-left hover:border-accent",
                definition.id === current ? "border-accent ring-2 ring-accent" : "border-border",
              )}
            >
              <span aria-hidden className="pointer-events-none block w-full">
                <Thumbnail
                  component={ExplainerVideo}
                  inputProps={props}
                  compositionWidth={format.width}
                  compositionHeight={format.height}
                  durationInFrames={FPS * THUMBNAIL_SECONDS}
                  frameToDisplay={Math.floor(FPS * THUMBNAIL_SECONDS * 0.8)}
                  fps={FPS}
                  style={{ width: "100%" }}
                />
              </span>
              <span className="block p-3">
                <span className="block font-semibold">{definition.name}</span>
                <span className="mt-0.5 block text-sm text-muted">{definition.description}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
