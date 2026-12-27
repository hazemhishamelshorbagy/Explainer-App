"use client";

import { Thumbnail } from "@remotion/player";
import { ImagePlus } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Dialog, LabeledField, SliderInput } from "@/components/ui";
import { api } from "@/core/api";
import { timeFeelings } from "@/core/feelings";
import { getFormat } from "@/core/formats";
import { DEFAULT_PRESENTER, presenterSchema, type Presenter, type Scene } from "@/core/project";
import { buildTimeline, FPS, totalFrames } from "@/core/timeline";
import { getPalette } from "@/scene-kit/theme";
import { act } from "@/video/acting";
import { Figure } from "@/video/figure";
import { guessRig } from "@/video/puppet";
import { ExplainerVideo, type ExplainerVideoProps } from "@/video/explainer-video";
import { ImagePicker } from "./image-picker";
import { PuppetSetup } from "./puppet-setup";
import { useEditor } from "./store";

const FACE: Record<Presenter["face"], string> = { oval: "Oval", full: "Full" };
const BROWS: Record<Presenter["brows"], string> = { thin: "Thin", thick: "Thick" };
const NOSE: Record<Presenter["nose"], string> = { small: "Small", broad: "Broad" };
const OUTFIT: Record<Presenter["outfit"], string> = { tshirt: "T-shirt", blazer: "Blazer and shirt", hoodie: "Hoodie" };
const SKINS = ["#f7d9c0", "#efc09a", "#dba47a", "#cf9b76", "#93603d", "#5f3c28"];
const HAIR_COLORS = ["#1d1a1f", "#3f2a20", "#75492b", "#c08a4a", "#8d8f98", "#a9443a"];
const JACKETS = ["#c9b899", "#1f2a44", "#55617d", "#7c2036", "#34504a", "#1d1a1f"];
const SHIRTS = ["#b5d8ee", "#ff7a59", "#5aa9f0", "#1f9d6f", "#a996ec", "#ffffff", "#1f2a44"];
const CORNERS: Record<Presenter["corner"], string> = {
  "bottom-right": "Bottom right",
  "bottom-left": "Bottom left",
  "top-right": "Top right",
  "top-left": "Top left",
};
const HAIR: Record<Presenter["hair"], string> = {
  short: "Short",
  waves: "Short and wavy",
  side: "Side part",
  curly: "Curly",
  long: "Long",
  scarf: "Headscarf",
  bald: "None",
};
const FACIAL_HAIR: Record<Presenter["facialHair"], string> = {
  none: "None",
  shadow: "Shaved, with a shadow",
  stubble: "Light beard",
  beard: "Full beard",
  mustache: "Mustache",
};

const FEELING: Record<Scene["feeling"], string> = {
  auto: "Automatic, from your words",
  calm: "Calm",
  happy: "Happy",
  excited: "Excited",
  surprised: "Surprised",
  curious: "Curious",
  serious: "Serious",
  worried: "Worried",
};

const LAST_LOOK = "explainer-presenter";

/** The presenter made last in this browser, so a new video starts with the same person. */
function readLastLook(): Presenter {
  try {
    return presenterSchema.parse(JSON.parse(localStorage.getItem(LAST_LOOK) ?? ""));
  } catch {
    return DEFAULT_PRESENTER; // none yet, or storage is turned off
  }
}

function rememberLook(presenter: Presenter): void {
  try {
    localStorage.setItem(LAST_LOOK, JSON.stringify(presenter));
  } catch {
    // Storage is turned off. The video itself is still saved.
  }
}

function Select<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <LabeledField label={label}>
      {(field) => (
        <select {...field} value={value} onChange={(event) => onChange(event.target.value as T)}>
          {Object.entries<string>(options).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      )}
    </LabeledField>
  );
}

function Colors({
  label,
  colors,
  value,
  onChange,
}: {
  label: string;
  colors: string[];
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="space-y-1.5">
      <p className="text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap items-center gap-2">
        {colors.map((color) => (
          <button
            key={color}
            type="button"
            aria-label={`${label} ${color}`}
            aria-pressed={value === color}
            onClick={() => onChange(color)}
            className="size-7 rounded-full border border-border aria-pressed:ring-2 aria-pressed:ring-accent"
            style={{ background: color }}
          />
        ))}
        <input
          type="color"
          aria-label={`${label}, any color`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-8 w-10 rounded border border-border bg-surface"
        />
      </div>
    </div>
  );
}

/** The presenter pretending to talk, to check how the face moves. */
function Talking({ presenter, theme, scene }: { presenter: Presenter; theme: string; scene?: Scene }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setFrame((current) => current + 1), 1000 / FPS);
    return () => clearInterval(timer);
  }, []);
  const colors = getPalette(theme);
  const open = Math.max(0, Math.sin(frame / 3.4) * Math.sin(frame / 23));
  const length = Math.max(150, (scene?.narration.length ?? 0) * 2); // about the speed of speech
  const beats = timeFeelings(scene?.narration ?? "", length, scene?.feeling ?? "happy");
  return (
    <Figure
      presenter={presenter}
      pictureUrl={(file) => `${api.imageBaseUrl}/${file}`}
      background={colors.sun}
      ring={colors.ink}
      mouth={{ open, wide: 0.5 }}
      expression={act({ frame, at: frame % length, beats, stresses: [30, 75, 125], energy: open * 0.5 })}
    />
  );
}

/** Makes the cartoon look like you. Every change is saved right away, like the rest of the editor. */
export function PresenterDialog({ video, onClose }: { video: ExplainerVideoProps; onClose: () => void }) {
  const updateProject = useEditor((state) => state.updateProject);
  const updateScene = useEditor((state) => state.updateScene);
  const setCorner = useEditor((state) => state.setPresenterCorner);
  const selectedId = useEditor((state) => state.selectedId);
  const { presenter } = video;
  const entry = buildTimeline(video.scenes).find(({ scene }) => scene.id === selectedId);
  const format = getFormat(video.formatId);
  const [picking, setPicking] = useState(false);

  if (!presenter || !entry) {
    const lastLook = readLastLook();
    return (
      <Dialog title="Cartoon presenter" onClose={onClose}>
        <div className="mx-auto w-44">
          <Talking presenter={lastLook} theme={video.theme} />
        </div>
        <p className="mt-4 text-sm text-muted">
          A cartoon of you that you can put anywhere on the video. Its mouth moves with your voice, in any language.
        </p>
        <Button variant="primary" className="mt-4" onClick={() => updateProject({ presenter: lastLook })}>
          Add the presenter
        </Button>
      </Dialog>
    );
  }

  const change = (part: Partial<Presenter>) => {
    const changed = { ...presenter, ...part };
    rememberLook(changed);
    updateProject({ presenter: changed });
  };
  async function applyPicture(file: string) {
    setPicking(false);
    const image = new Image();
    image.src = `${api.imageBaseUrl}/${file}`;
    await image.decode();
    change({ picture: { file, rig: guessRig(image.naturalWidth, image.naturalHeight) } });
  }

  if (picking) return <ImagePicker onClose={() => setPicking(false)} onPick={(file) => void applyPicture(file)} />;
  return (
    <Dialog title="Cartoon presenter" onClose={onClose} className="max-w-3xl">
      <div className="grid gap-6 sm:grid-cols-[14rem_1fr]">
        <div className="space-y-4">
          <Talking presenter={presenter} theme={video.theme} scene={entry.scene} />
          <Thumbnail
            component={ExplainerVideo}
            inputProps={video}
            compositionWidth={format.width}
            compositionHeight={format.height}
            durationInFrames={totalFrames(video.scenes)}
            frameToDisplay={entry.from + Math.floor(entry.frames * 0.75)}
            fps={FPS}
            style={{ width: "100%", borderRadius: 8, overflow: "hidden" }}
          />
        </div>
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setPicking(true)}>
              <ImagePlus aria-hidden className="size-4" />
              {presenter.picture ? "Change my picture" : "Use my own cartoon picture"}
            </Button>
            {presenter.picture && <Button onClick={() => change({ picture: null })}>Build one here instead</Button>}
          </div>
          {presenter.picture ? (
            <PuppetSetup picture={presenter.picture} onChange={(picture) => change({ picture })} />
          ) : (
            <>
              <Colors label="Skin" colors={SKINS} value={presenter.skin} onChange={(skin) => change({ skin })} />
              <div className="grid grid-cols-3 gap-4">
                <Select label="Face" options={FACE} value={presenter.face} onChange={(face) => change({ face })} />
                <Select
                  label="Eyebrows"
                  options={BROWS}
                  value={presenter.brows}
                  onChange={(brows) => change({ brows })}
                />
                <Select label="Nose" options={NOSE} value={presenter.nose} onChange={(nose) => change({ nose })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Select label="Hair" options={HAIR} value={presenter.hair} onChange={(hair) => change({ hair })} />
                <Select
                  label="Beard"
                  options={FACIAL_HAIR}
                  value={presenter.facialHair}
                  onChange={(facialHair) => change({ facialHair })}
                />
              </div>
              <Colors
                label={presenter.hair === "scarf" ? "Headscarf color" : "Hair color"}
                colors={HAIR_COLORS}
                value={presenter.hairColor}
                onChange={(hairColor) => change({ hairColor })}
              />
              <Select
                label="Clothes"
                options={OUTFIT}
                value={presenter.outfit}
                onChange={(outfit) => change({ outfit })}
              />
              <Colors label="Shirt" colors={SHIRTS} value={presenter.shirt} onChange={(shirt) => change({ shirt })} />
              {presenter.outfit !== "tshirt" && (
                <Colors
                  label={presenter.outfit === "blazer" ? "Blazer color" : "Hoodie color"}
                  colors={JACKETS}
                  value={presenter.jacket}
                  onChange={(jacket) => change({ jacket })}
                />
              )}
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={presenter.glasses}
                  onChange={(event) => change({ glasses: event.target.checked })}
                />
                Glasses
              </label>
            </>
          )}
          <div className="grid grid-cols-2 gap-4 border-t border-border pt-4">
            <Select
              label="Corner, in every scene"
              options={CORNERS}
              value={presenter.corner}
              onChange={(corner) => {
                rememberLook({ ...presenter, corner });
                setCorner(corner);
              }}
            />
            <LabeledField label="Size">
              {({ id }) => (
                <SliderInput
                  id={id}
                  min={0.6}
                  max={2}
                  step={0.05}
                  value={presenter.size}
                  format={(value) => `${Math.round(value * 100)}%`}
                  onChange={(size) => change({ size })}
                />
              )}
            </LabeledField>
          </div>
          <p className="text-xs text-muted">
            Want it somewhere else? Close this window and drag the presenter on the video.
          </p>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={entry.scene.showPresenter}
              onChange={(event) => updateScene(selectedId, { showPresenter: event.target.checked })}
            />
            Show in the selected scene
          </label>
          <Select
            label="Feeling in the selected scene"
            options={FEELING}
            value={entry.scene.feeling}
            onChange={(feeling) => updateScene(selectedId, { feeling })}
          />
          <p className="text-xs text-muted">
            The mouth moves in scenes that have a voice. Automatic looks at each sentence: a question looks curious, a
            &ldquo;!&rdquo; looks excited.
          </p>
          <div className="flex justify-between gap-2 border-t border-border pt-4">
            <Button onClick={() => updateProject({ presenter: null })}>Remove from the video</Button>
            <Button variant="primary" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
