"use client";

import dynamic from "next/dynamic";

/** The editor needs WebGL, audio and drag and drop, so it only runs in the browser. */
export const EditorLoader = dynamic(() => import("./editor").then((module) => module.Editor), {
  ssr: false,
  loading: () => <p className="grid min-h-dvh place-items-center text-muted">Opening the editor…</p>,
});
