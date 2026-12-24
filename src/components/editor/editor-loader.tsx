"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { waitForSaves } from "@/components/pending-saves";
import { api } from "@/core/api";
import type { Project } from "@/core/project";

const Opening = () => <p className="grid min-h-dvh place-items-center text-muted">Opening the editor…</p>;

/** The editor needs WebGL, audio and drag and drop, so it only runs in the browser. */
const Editor = dynamic(() => import("./editor").then((module) => module.Editor), { ssr: false, loading: Opening });

type State = { status: "loading" } | { status: "ready"; project: Project } | { status: "error"; message: string };

/**
 * Reads the project itself instead of getting it from the page. The browser
 * remembers pages for its Back button, and an editor opened from a remembered
 * copy would show old scenes and then save them over the new ones.
 */
export function EditorLoader({ projectId }: { projectId: string }) {
  const [state, setState] = useState<State>({ status: "loading" });
  useEffect(() => {
    let left = false;
    waitForSaves()
      .then(() => api.getProject(projectId))
      .then(
        (project) => !left && setState({ status: "ready", project }),
        (error: Error) => !left && setState({ status: "error", message: error.message }),
      );
    return () => {
      left = true;
    };
  }, [projectId]);

  if (state.status === "loading") return <Opening />;
  if (state.status === "error") {
    return (
      <main className="mx-auto max-w-md px-6 py-24">
        <p role="alert">{state.message}</p>
        <Link href="/" className="mt-4 inline-block font-semibold text-accent underline">
          See all videos
        </Link>
      </main>
    );
  }
  return <Editor project={state.project} />;
}
