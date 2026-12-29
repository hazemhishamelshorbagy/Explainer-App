"use client";

import type { PlayerRef } from "@remotion/player";
import { Image as ImageIcon, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui";
import { api } from "@/core/api";
import { isActive, type RenderJob } from "@/core/render-job";
import { useEditor } from "./store";

const POLL_MS = 1000;

function download(job: RenderJob) {
  const link = document.createElement("a");
  link.href = api.renderUrl(job);
  link.download = job.fileName;
  link.click();
}

/** Saves the moment on screen as a picture, for a video's thumbnail. */
export function ThumbnailButton({ player }: { player: RefObject<PlayerRef | null> }) {
  const projectId = useEditor((state) => state.project.id);
  const formatId = useEditor((state) => state.formatId);
  const flush = useEditor((state) => state.flush);
  const [state, setState] = useState<{ kind: "idle" | "busy" | "waiting" } | { kind: "error"; message: string }>({
    kind: "idle",
  });
  const isGone = useRef(false);
  useEffect(() => {
    isGone.current = false;
    return () => {
      isGone.current = true;
    };
  }, []);

  async function save() {
    player.current?.pause();
    const frame = player.current?.getCurrentFrame() ?? 0;
    setState({ kind: "busy" });
    try {
      await flush(); // the server draws what's on disk
      let job = (await api.startPicture(projectId, formatId, frame)).jobs.at(-1);
      while (job && isActive(job)) {
        await new Promise((resolve) => setTimeout(resolve, POLL_MS));
        if (isGone.current) return;
        const { jobs } = await api.listRenders(projectId);
        job = jobs.find(({ id }) => id === job?.id);
        const isWaiting = job?.status === "queued";
        setState({ kind: isWaiting ? "waiting" : "busy" });
      }
      if (job?.status !== "done") throw new Error(job?.error ?? "The picture couldn't be made.");
      download(job);
      setState({ kind: "idle" });
    } catch (cause) {
      setState({ kind: "error", message: cause instanceof Error ? cause.message : "The picture couldn't be made." });
    }
  }

  const isBusy = state.kind === "busy" || state.kind === "waiting";
  return (
    <div className="flex min-w-0 items-center gap-3">
      <p role="status" className={state.kind === "error" ? "text-sm text-danger" : "text-sm text-muted"}>
        {state.kind === "waiting" && "Waiting for the render before it…"}
        {state.kind === "error" && state.message}
      </p>
      <Button
        onClick={() => void save()}
        disabled={isBusy}
        title="Saves the picture on screen as a JPG, without the caption"
      >
        {isBusy ? (
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
        ) : (
          <ImageIcon aria-hidden className="size-4" />
        )}
        {isBusy ? "Making thumbnail…" : "Save thumbnail"}
      </Button>
    </div>
  );
}
