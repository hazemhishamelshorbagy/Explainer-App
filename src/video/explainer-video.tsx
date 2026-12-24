import { AbsoluteFill, Html5Audio, Sequence, useCurrentFrame } from "remotion";
import { timeCaption } from "@/core/captions";
import { getFormat, type FormatId } from "@/core/formats";
import type { Project } from "@/core/project";
import { buildTimeline } from "@/core/timeline";
import { getSceneDefinition } from "@/scene-kit/registry";
import { EditableText } from "@/scene-kit/editable-text";
import { FormatContext, SceneContext, Stage, useStage } from "@/scene-kit/stage";
import { palette, fonts } from "@/scene-kit/theme";
import { useVideoFonts } from "./fonts";
import { Layers } from "./layers";

export interface ExplainerVideoProps extends Record<string, unknown> {
  scenes: Project["scenes"];
  formatId: FormatId;
  /** Where voice clips are served from. Clip file names are appended to it. */
  audioBaseUrl: string;
  /** Where library images are served from. */
  imageBaseUrl: string;
}

function Caption({ text, frames }: { text: string; frames: number }) {
  const frame = useCurrentFrame();
  const { unit, content, captionBand } = useStage();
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

/** The whole video. The live preview and the MP4 render both draw this component. */
export function ExplainerVideo({ scenes, formatId, audioBaseUrl, imageBaseUrl }: ExplainerVideoProps) {
  useVideoFonts();
  return (
    <FormatContext.Provider value={getFormat(formatId)}>
      <AbsoluteFill style={{ background: palette.sky }}>
        {buildTimeline(scenes).map(({ scene, from, frames }) => (
          <Sequence key={scene.id} from={from} durationInFrames={frames}>
            <SceneContext.Provider value={scene}>
              {getSceneDefinition(scene.type)?.render(scene.values) ?? <MissingLook type={scene.type} />}
              <Layers layers={scene.layers} imageBaseUrl={imageBaseUrl} />
              {scene.caption.trim() && <Caption text={scene.caption} frames={frames} />}
            </SceneContext.Provider>
            {scene.clip && <Html5Audio src={`${audioBaseUrl}/${scene.clip.file}`} />}
          </Sequence>
        ))}
      </AbsoluteFill>
    </FormatContext.Provider>
  );
}
