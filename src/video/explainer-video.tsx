import { Fragment, useContext, useMemo } from "react";
import { AbsoluteFill, Freeze, Html5Audio, Sequence, useCurrentFrame } from "remotion";
import { timeCaption } from "@/core/captions";
import { getFormat, type FormatId } from "@/core/formats";
import type { Music, Project, Scene } from "@/core/project";
import { createMusicVolume } from "@/core/sounds";
import type { Mouth } from "@/core/speech";
import { buildTimeline, FPS, totalFrames, type TimelineEntry } from "@/core/timeline";
import { EditingContext } from "@/scene-kit/editing";
import { getSceneDefinition } from "@/scene-kit/registry";
import { EditableText } from "@/scene-kit/editable-text";
import { FormatContext, PresenterContext, SceneContext, Stage, useStage } from "@/scene-kit/stage";
import { fonts, getPalette, PaletteContext, usePalette } from "@/scene-kit/theme";
import { FileQueryContext } from "./file-query";
import { useVideoFonts } from "./fonts";
import { Layers } from "./layers";
import { PresenterOverlay } from "./presenter";
import { Entering, Leaving, pickMotion, transitionFrames } from "./transition";

export interface ExplainerVideoProps extends Record<string, unknown> {
  scenes: Project["scenes"];
  theme: Project["theme"];
  music: Project["music"];
  presenter: Project["presenter"];
  /** Mouth shapes of each recording, by file name. The presenter speaks with them. */
  mouths?: Record<string, Mouth[]>;
  formatId: FormatId;
  /** Where voice clips are served from. Clip file names are appended to it. */
  audioBaseUrl: string;
  /** Where library images are served from. */
  imageBaseUrl: string;
  /** Where music and sound effects are served from. */
  soundBaseUrl: string;
  /** Added to the address of every file. The renderer uses it to show its key. */
  fileQuery?: string;
}

function Caption({ text, frames }: { text: string; frames: number }) {
  const frame = useCurrentFrame();
  const { unit, content, captionBand } = useStage();
  const palette = usePalette();
  const chunk = timeCaption(text, frames).findLast((candidate) => frame >= candidate.from);
  if (!chunk) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: content.left,
        top: content.top + content.height,
        width: content.width,
        height: captionBand,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
      }}
    >
      <EditableText
        item="@caption"
        style={{
          background: palette.ink,
          color: palette.white,
          fontFamily: fonts.display,
          fontSize: 44 * unit,
          fontWeight: 600,
          lineHeight: 1.25,
          textAlign: "center",
          textWrap: "balance",
          padding: `${16 * unit}px ${30 * unit}px`,
          borderRadius: 22 * unit,
        }}
      >
        {chunk.text}
      </EditableText>
    </div>
  );
}

function MissingLook({ type }: { type: string }) {
  const { unit } = useStage();
  return (
    <Stage>
      <div style={{ fontSize: 48 * unit, fontWeight: 700 }}>
        The look “{type}” is no longer in src/scenes. Pick another one for this scene.
      </div>
    </Stage>
  );
}

/** One scene with everything on it, except its sound. */
function ScenePicture({ scene, frames, imageBaseUrl }: { scene: Scene; frames: number; imageBaseUrl: string }) {
  return (
    <SceneContext.Provider value={scene}>
      {getSceneDefinition(scene.type)?.render(scene.values) ?? <MissingLook type={scene.type} />}
      <Layers layers={scene.layers} imageBaseUrl={imageBaseUrl} />
      {scene.caption.trim() && <Caption text={scene.caption} frames={frames} />}
    </SceneContext.Provider>
  );
}

/** The last frame of a scene, held still under the one coming in. */
function LastPicture({ entry, imageBaseUrl }: { entry: TimelineEntry; imageBaseUrl: string }) {
  return (
    <EditingContext.Provider value={null}>
      <Freeze frame={0}>
        <Sequence from={1 - entry.frames} durationInFrames={entry.frames}>
          <ScenePicture scene={entry.scene} frames={entry.frames} imageBaseUrl={imageBaseUrl} />
        </Sequence>
      </Freeze>
    </EditingContext.Provider>
  );
}

function BackgroundMusic({ music, scenes, soundBaseUrl }: { music: Music; scenes: Scene[]; soundBaseUrl: string }) {
  const fileQuery = useContext(FileQueryContext);
  const volume = useMemo(() => createMusicVolume(scenes, music.volume), [scenes, music.volume]);
  const length = Math.max(FPS, Math.floor((music.durationMs / 1000) * FPS));
  const repeats = Math.ceil(totalFrames(scenes) / length);
  return Array.from({ length: repeats }, (_, index) => (
    <Sequence key={index} from={index * length} durationInFrames={length} layout="none">
      <Html5Audio
        src={`${soundBaseUrl}/${music.file}${fileQuery}`}
        volume={(frame) => volume(index * length + frame)}
      />
    </Sequence>
  ));
}

/** The whole video. The live preview and the MP4 render both draw this component. */
export function ExplainerVideo(props: ExplainerVideoProps) {
  const { presenter, mouths = {} } = props;
  const { scenes, formatId, theme, music, audioBaseUrl, imageBaseUrl, soundBaseUrl, fileQuery = "" } = props;
  useVideoFonts();
  const colors = useMemo(() => getPalette(theme), [theme]);
  const timeline = buildTimeline(scenes);
  return (
    <FormatContext.Provider value={getFormat(formatId)}>
      <PaletteContext.Provider value={colors}>
        <PresenterContext.Provider value={presenter}>
          <FileQueryContext.Provider value={fileQuery}>
            <AbsoluteFill style={{ background: colors.sky }}>
              {timeline.map(({ scene, from, frames }, index) => {
                const before = timeline[index - 1];
                const motion = pickMotion(scene, before?.scene);
                return (
                  <Fragment key={scene.id}>
                    {motion !== "cut" && (
                      <Sequence from={from} durationInFrames={Math.min(transitionFrames(motion), frames)}>
                        <Leaving motion={motion}>
                          <LastPicture entry={before} imageBaseUrl={imageBaseUrl} />
                        </Leaving>
                      </Sequence>
                    )}
                    <Sequence from={from} durationInFrames={frames}>
                      <Entering motion={motion}>
                        <ScenePicture scene={scene} frames={frames} imageBaseUrl={imageBaseUrl} />
                      </Entering>
                      {scene.clip && <Html5Audio src={`${audioBaseUrl}/${scene.clip.file}${fileQuery}`} />}
                    </Sequence>
                    {/* Outside the scene's sequence, so a sound may ring on into the next one. */}
                    {scene.sounds.map((sound) => (
                      <Sequence
                        key={sound.id}
                        from={from + Math.min(frames - 1, Math.round(sound.at * frames))}
                        durationInFrames={Math.max(1, Math.ceil((sound.durationMs / 1000) * FPS))}
                        layout="none"
                      >
                        <Html5Audio src={`${soundBaseUrl}/${sound.file}${fileQuery}`} volume={sound.volume} />
                      </Sequence>
                    ))}
                  </Fragment>
                );
              })}
              {presenter && (
                <PresenterOverlay
                  presenter={presenter}
                  timeline={timeline}
                  mouths={mouths}
                  imageBaseUrl={imageBaseUrl}
                />
              )}
              {music && <BackgroundMusic music={music} scenes={scenes} soundBaseUrl={soundBaseUrl} />}
            </AbsoluteFill>
          </FileQueryContext.Provider>
        </PresenterContext.Provider>
      </PaletteContext.Provider>
    </FormatContext.Provider>
  );
}
