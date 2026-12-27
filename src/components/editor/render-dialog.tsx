"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { api } from "@/core/api";
import { FORMATS, getFormat, type FormatId } from "@/core/formats";
import { isActive, type RenderJob } from "@/core/render-job";
import { isVoiceOld } from "@/core/project";
import { clonedVoice, speak } from "@/voice/cloned-voice";
import { useEditor } from "./store";
import { useSaveVoice } from "./use-save-voice";

const POLL_MS = 1000;

function JobRow({ job, onCancel }: { job: RenderJob; onCancel: () => void }) {
  const format = getFormat(job.formatId);
  const percent = Math.round(job.progress * 100);
  const text = {
    queued: "Waiting for the one before it",
    preparing: "Getting ready. The first time can take a few minutes.",
    rendering: `Rendering, ${percent}%`,
    done: "Ready",
    failed: `Failed: ${job.error}`,
    cancelled: "Cancelled",
  }[job.status];
  return (
    <li className="space-y-2 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">
            {format.label} {format.ratio}
          </p>
          <p className={job.status === "failed" ? "text-sm break-words text-danger" : "text-sm text-muted"}>{text}</p>
        </div>
        {isActive(job) && <Button onClick={onCancel}>Cancel</Button>}
        {job.status === "done" && (
          <a
            href={api.renderUrl(job)}
            download={job.fileName}
            className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-success px-3 py-1.5 text-sm font-semibold text-white hover:brightness-90"
          >
            <Download aria-hidden className="size-4" />
            Download MP4
          </a>
        )}
      </div>
      {isActive(job) && (
        <progress
          className="h-1.5 w-full accent-accent"
          aria-label={`${format.label} progress`}
          max={1}
          value={job.progress}
        />
      )}
    </li>
  );
}

export function RenderDialog({ onClose }: { onClose: () => void }) {
  const projectId = useEditor((state) => state.project.id);
  const previewFormat = useEditor((state) => state.formatId);
  const flush = useEditor((state) => state.flush);
  const scenes = useEditor((state) => state.project.scenes);
  const saveVoice = useSaveVoice();
  const silentScenes = scenes.filter((scene) => !scene.clip).length;
  const oldScenes = scenes.filter(isVoiceOld);
  const updatable = oldScenes.filter(({ clip, narration }) => clip?.provider === clonedVoice.id && narration.trim());
  /** Which voice is being updated: 1 of 3. */
  const [updating, setUpdating] = useState<{ number: number; total: number } | null>(null);
  const [selected, setSelected] = useState<FormatId[]>([previewFormat]);
  const [jobs, setJobs] = useState<RenderJob[]>([]);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const result = await api.listRenders(projectId);
        if (!stopped) setJobs(result.jobs);
      } catch {
        // Keep the last known progress and try again.
      }
      if (!stopped) timer = setTimeout(poll, POLL_MS);
    };
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [projectId]);

  async function run(action: () => Promise<{ jobs: RenderJob[] }>) {
    setError(null);
    try {
      setJobs((await action()).jobs);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "That didn't work.");
    }
  }

  async function updateVoices() {
    setError(null);
    try {
      for (const [index, { id, narration }] of updatable.entries()) {
        setUpdating({ number: index + 1, total: updatable.length });
        const audio = await speak(id, narration.trim());
        if (!audio) break; // cancelled
        await saveVoice(id, clonedVoice.id, narration, audio);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The voice couldn't be made.");
    }
    setUpdating(null);
  }

  async function start() {
    setStarting(true);
    await run(async () => {
      await flush(); // the server renders what's on disk
      return api.startRenders(projectId, selected);
    });
    setStarting(false);
  }

  return (
    <Dialog title="Render video" onClose={onClose} className="max-w-lg">
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm text-muted">Choose one or more sizes. They render one after another.</legend>
        {FORMATS.map((format) => (
          <label
            key={format.id}
            className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3 has-checked:border-accent has-checked:bg-accent-soft"
          >
            <input
              type="checkbox"
              className="size-4 accent-accent"
              checked={selected.includes(format.id)}
              onChange={(event) =>
                setSelected(event.target.checked ? [...selected, format.id] : selected.filter((id) => id !== format.id))
              }
            />
            <span>
              <span className="block text-sm font-semibold">
                {format.label} {format.ratio}
              </span>
              <span className="block text-sm text-muted">{format.platforms}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {silentScenes > 0 && (
        <p className="mt-4 text-sm text-muted">
          {silentScenes === 1
            ? "1 scene has no voice yet and will be silent."
            : `${silentScenes} scenes have no voice yet and will be silent.`}
        </p>
      )}
      {(oldScenes.length > 0 || updating) && (
        <div role="status" className="mt-4 space-y-2 rounded-lg bg-accent-soft p-3 text-sm">
          <p>
            <strong>
              {oldScenes.length === 1 ? "1 scene still says" : `${oldScenes.length} scenes still say`} the old text:
            </strong>{" "}
            {oldScenes.map((scene) => scenes.indexOf(scene) + 1).join(", ")}. You changed the words after the voice was
            made.
          </p>
          {updatable.length < oldScenes.length && <p>A voice you recorded yourself has to be recorded again.</p>}
          {(updatable.length > 0 || updating) && (
            <Button onClick={() => void updateVoices()} disabled={updating !== null}>
              {updating
                ? `Making voice ${updating.number} of ${updating.total}…`
                : `Update my cloned voice in ${updatable.length === 1 ? "it" : `${updatable.length} scenes`}`}
            </Button>
          )}
        </div>
      )}
      <Button
        variant="primary"
        className="mt-4 w-full"
        onClick={start}
        disabled={starting || updating !== null || selected.length === 0}
      >
        Render {selected.length > 1 ? `${selected.length} videos` : "video"}
      </Button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
      {jobs.length > 0 && (
        <ul aria-label="Renders" className="mt-4 divide-y divide-border border-t border-border">
          {jobs.toReversed().map((job) => (
            <JobRow key={job.id} job={job} onCancel={() => void run(() => api.cancelRender(job))} />
          ))}
        </ul>
      )}
    </Dialog>
  );
}
