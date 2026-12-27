import { useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { flushSync } from "react-dom";
import { useDelayRender } from "remotion";
import type { Presenter } from "@/core/project";
import { CLOSED_MOUTH } from "@/core/speech";
import { RESTING } from "./acting";
import { Character } from "./character";
import { drawPuppet, FRAME } from "./puppet";

type FigureProps = ComponentProps<typeof Character> & {
  /** Address of the presenter's picture, when there is one. */
  pictureUrl: (file: string) => string;
};

/** The presenter: your own cartoon, or the built-in one. */
export function Figure({ pictureUrl, ...props }: FigureProps) {
  const { picture } = props.presenter;
  if (!picture) return <Character {...props} />;
  return <Puppet {...props} picture={picture} url={pictureUrl(picture.file)} />;
}

function Puppet({
  picture,
  url,
  background,
  ring,
  mouth = CLOSED_MOUTH,
  expression = RESTING,
}: Omit<FigureProps, "pictureUrl"> & { picture: NonNullable<Presenter["picture"]>; url: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState<HTMLImageElement | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();

  useLayoutEffect(() => {
    const handle = delayRender("Loading the presenter");
    const image = new Image();
    image.onload = () => {
      flushSync(() => setLoaded(image)); // drawn before the renderer takes its picture
      continueRender(handle);
    };
    image.onerror = () => cancelRender(new Error("The presenter's picture is missing."));
    image.src = url;
    return () => {
      image.onload = image.onerror = null;
      continueRender(handle);
    };
  }, [url, delayRender, continueRender, cancelRender]);

  useLayoutEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context || !loaded) return;
    drawPuppet(context, loaded, picture.rig, { ...expression, ...mouth }, { background, ring });
  }, [loaded, picture.rig, mouth, expression, background, ring]);

  return (
    <canvas
      ref={canvas}
      width={FRAME.width * 3}
      height={FRAME.height * 3}
      aria-hidden
      style={{ display: "block", width: "100%" }}
    />
  );
}
