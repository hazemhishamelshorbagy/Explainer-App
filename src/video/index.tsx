import { Composition, registerRoot } from "remotion";
import { DEFAULT_FORMAT_ID, getFormat } from "@/core/formats";
import { FPS, totalFrames } from "@/core/timeline";
import { TEMPLATES } from "@/core/templates";
import { COMPOSITION_ID } from "./composition";
import { ExplainerVideo, type ExplainerVideoProps } from "./explainer-video";

const defaultProps: ExplainerVideoProps = {
  scenes: TEMPLATES[0].createScenes(),
  formatId: DEFAULT_FORMAT_ID,
  audioBaseUrl: "",
  imageBaseUrl: "",
  soundBaseUrl: "",
  theme: "fresh",
  music: null,
  presenter: null,
};

function Root() {
  return (
    <Composition
      id={COMPOSITION_ID}
      component={ExplainerVideo}
      defaultProps={defaultProps}
      fps={FPS}
      width={1080}
      height={1350}
      durationInFrames={1}
      calculateMetadata={({ props }) => {
        const { width, height } = getFormat(props.formatId);
        return { width, height, durationInFrames: totalFrames(props.scenes) };
      }}
    />
  );
}

registerRoot(Root);
