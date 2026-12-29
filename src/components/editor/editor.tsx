"use client";

import { ArrowLeft, Clapperboard, ListVideo, Redo2, Undo2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, IconButton } from "@/components/ui";
import type { Project } from "@/core/project";
import { formatDuration, totalFrames } from "@/core/timeline";
import { Inspector } from "./inspector";
import { Preview } from "./preview";
import { RenderDialog } from "./render-dialog";
import { SceneList } from "./scene-list";
import { createEditorStore, EditorContext, useEditor } from "./store";
import { YouTubeDialog } from "./youtube-dialog";

function SaveStatus() {
  const save = useEditor((state) => state.save);
  const flush = useEditor((state) => state.flush);
  if (save.status === "error") {
    return (
      <p role="alert" className="flex flex-wrap items-center gap-2 text-sm text-danger">
        Not saved. {save.message}
        <button type="button" className="font-semibold underline" onClick={() => void flush().catch(() => {})}>
          Try again
        </button>
      </p>
    );
  }
  return (
    <p role="status" className="text-sm text-muted">
      {save.status === "saved" ? "Saved" : "Saving…"}
    </p>
  );
}

function UndoButtons() {
  const undo = useEditor((state) => state.undo);
  const redo = useEditor((state) => state.redo);
  const canUndo = useEditor((state) => state.canUndo);
  const canRedo = useEditor((state) => state.canRedo);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      // Inside a text box, let the browser undo the typing there.
      if (target.isContentEditable || target.closest("input:not([type=range]), textarea")) return;
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      // `code` is the key's position, so this works on an Arabic layout too.
      const isRedo = event.code === "KeyY" || (event.code === "KeyZ" && event.shiftKey);
      if (!isRedo && event.code !== "KeyZ") return;
      event.preventDefault();
      if (isRedo) redo();
      else undo();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo]);

  return (
    <div className="flex">
      <IconButton label="Undo (Ctrl+Z)" disabled={!canUndo} onClick={undo}>
        <Undo2 aria-hidden className="size-5" />
      </IconButton>
      <IconButton label="Redo (Ctrl+Y)" disabled={!canRedo} onClick={redo}>
        <Redo2 aria-hidden className="size-5" />
      </IconButton>
    </div>
  );
}

function Header() {
  const name = useEditor((state) => state.project.name);
  const updateProject = useEditor((state) => state.updateProject);
  const scenes = useEditor((state) => state.project.scenes);
  const saved = useEditor((state) => state.save.status === "saved");
  const flush = useEditor((state) => state.flush);
  const router = useRouter();
  const [rendering, setRendering] = useState(false);
  const [isOnYouTube, setIsOnYouTube] = useState(false);
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-surface px-4 py-3">
      <Link
        href="/"
        onNavigate={(event) => {
          if (saved) return;
          // Stay here if the save fails: the header then says why.
          event.preventDefault();
          void flush().then(
            () => router.push("/"),
            () => {},
          );
        }}
        className="grid size-9 place-items-center rounded-lg text-muted hover:bg-accent-soft"
        aria-label="All videos"
      >
        <ArrowLeft aria-hidden className="size-5" />
      </Link>
      <input
        aria-label="Video name"
        value={name}
        maxLength={120}
        onChange={(event) => updateProject({ name: event.target.value })}
        className="min-w-0 flex-1 basis-48 rounded-lg px-2 py-1 text-lg font-bold hover:bg-background"
      />
      <UndoButtons />
      <SaveStatus />
      <p className="text-sm font-semibold tabular-nums" aria-label="Video length">
        {formatDuration(totalFrames(scenes))}
      </p>
      <Button onClick={() => setIsOnYouTube(true)}>
        <ListVideo aria-hidden className="size-4" />
        YouTube
      </Button>
      <Button variant="primary" onClick={() => setRendering(true)}>
        <Clapperboard aria-hidden className="size-4" />
        Render
      </Button>
      {isOnYouTube && <YouTubeDialog onClose={() => setIsOnYouTube(false)} />}
      {rendering && <RenderDialog onClose={() => setRendering(false)} />}
    </header>
  );
}

export function Editor({ project }: { project: Project }) {
  const [store] = useState(() => createEditorStore(project));

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (store.getState().save.status !== "saved") event.preventDefault();
    };
    // Closing, reloading or switching away: save now instead of after the usual pause.
    const saveNow = () =>
      void store
        .getState()
        .flush()
        .catch(() => {});
    window.addEventListener("beforeunload", warn);
    window.addEventListener("pagehide", saveNow);
    document.addEventListener("visibilitychange", saveNow);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("pagehide", saveNow);
      document.removeEventListener("visibilitychange", saveNow);
      saveNow(); // leaving with the browser's Back button
    };
  }, [store]);

  return (
    <EditorContext.Provider value={store}>
      <main className="flex min-h-dvh flex-col lg:h-dvh">
        <Header />
        <div className="grid flex-1 max-lg:grid-cols-1 lg:min-h-0 lg:grid-cols-[17rem_minmax(0,1fr)_22rem]">
          <SceneList />
          <Preview />
          <Inspector />
        </div>
      </main>
    </EditorContext.Provider>
  );
}
