import { mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { makeCancelSignal, renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { getFormat, type FormatId } from "@/core/formats";
import type { Project } from "@/core/project";
import { estimateSecondsLeft, isActive, type RenderJob } from "@/core/render-job";
import { COMPOSITION_ID } from "@/video/composition";
import { readMouths } from "@/core/speech";
import type { ExplainerVideoProps } from "@/video/explainer-video";
import { bundleVideo } from "./bundle-video";
import { rendererKey } from "./renderer-key";
import { storage } from "./storage";

interface QueuedJob {
  job: RenderJob;
  props: ExplainerVideoProps;
  /** Which moment to draw. Null draws the whole video. */
  frame: number | null;
  cancel: () => void;
  cancelSignal: ReturnType<typeof makeCancelSignal>["cancelSignal"];
}

/** The render browser may play recordings but not read them, so their mouth shapes are worked out here. */
async function readAllMouths(projectId: string, { scenes, presenter }: ExplainerVideoProps) {
  if (!presenter) return {};
  const files = scenes.flatMap(({ clip }) => (clip ? [clip.file] : []));
  const read = async (file: string) => {
    const bytes = await readFile(storage.audioPath(projectId, file));
    return [file, readMouths(new Uint8Array(bytes).buffer)] as const;
  };
  return Object.fromEntries(await Promise.all(files.map(read)));
}

/**
 * Renders one video at a time, because a render already uses most of the CPU.
 * Jobs live in memory. A hosted version would swap this for a real queue.
 */
class RenderQueue {
  private jobs: QueuedJob[] = [];
  private running = false;

  add(project: Project, formatId: FormatId, origin: string, frame: number | null = null): RenderJob {
    const isPicture = frame !== null;
    const slug =
      project.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60) || "video";
    const stamp = new Date().toISOString().slice(0, 19).replace(/\D/g, "");
    const job: RenderJob = {
      id: crypto.randomUUID(),
      projectId: project.id,
      formatId,
      kind: isPicture ? "picture" : "video",
      fileName: `${slug}-${getFormat(formatId).id}-${stamp}.${isPicture ? "jpg" : "mp4"}`,
      status: "queued",
      progress: 0,
      secondsLeft: null,
      error: null,
    };
    this.jobs.push({
      job,
      frame,
      // A copy of the scenes as they are now, so later edits don't leak in.
      props: {
        // Half a spoken sentence makes no sense on a thumbnail, so it has no caption.
        scenes: isPicture ? project.scenes.map((scene) => ({ ...scene, caption: "" })) : project.scenes,
        theme: project.theme,
        music: project.music,
        presenter: project.presenter,
        formatId,
        audioBaseUrl: `${origin}/api/projects/${project.id}/audio`,
        imageBaseUrl: `${origin}/api/images`,
        soundBaseUrl: `${origin}/api/sounds`,
        fileQuery: `?key=${rendererKey}`,
      },
      ...makeCancelSignal(),
    });
    void this.drain();
    return job;
  }

  list(projectId: string): RenderJob[] {
    return this.jobs.map(({ job }) => job).filter((job) => job.projectId === projectId);
  }

  cancel(projectId: string, jobId?: string): void {
    for (const { job, cancel } of this.jobs) {
      if (job.projectId !== projectId || (jobId && job.id !== jobId) || !isActive(job)) continue;
      job.status = "cancelled";
      cancel();
    }
  }

  private async drain(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      for (let next = this.next(); next; next = this.next()) await this.run(next);
    } finally {
      this.running = false;
    }
  }

  private next() {
    return this.jobs.find(({ job }) => job.status === "queued");
  }

  private async run({ job, props, frame, cancelSignal }: QueuedJob): Promise<void> {
    const output = storage.renderPath(job.projectId, job.fileName);
    const wasCancelled = () => (job.status as RenderJob["status"]) === "cancelled";
    try {
      job.status = "preparing";
      await mkdir(path.dirname(output), { recursive: true });
      const serveUrl = await bundleVideo(storage.bundleDir());
      if (wasCancelled()) return;

      const shared = {
        serveUrl,
        inputProps: { ...props, mouths: await readAllMouths(job.projectId, props) },
        // Leave unset to let Remotion download its own browser on first use.
        browserExecutable: process.env.REMOTION_BROWSER_EXECUTABLE || null,
        // How the hidden browser draws 3D: the graphics card where there is
        // usually one, otherwise a software renderer that works anywhere.
        chromiumOptions: { gl: process.platform === "linux" ? ("swangle" as const) : ("angle" as const) },
      };
      const composition = await selectComposition({ id: COMPOSITION_ID, ...shared });
      if (wasCancelled()) return;

      job.status = "rendering";
      if (frame === null) {
        const startedAt = performance.now();
        await renderMedia({
          ...shared,
          composition,
          codec: "h264",
          outputLocation: output,
          cancelSignal,
          onProgress: ({ progress }) => {
            job.progress = progress;
            job.secondsLeft = estimateSecondsLeft(progress, (performance.now() - startedAt) / 1000);
          },
        });
      } else {
        await renderStill({
          ...shared,
          composition,
          frame: Math.min(frame, composition.durationInFrames - 1),
          imageFormat: "jpeg",
          jpegQuality: 92,
          output,
          cancelSignal,
        });
      }
      if (!wasCancelled()) job.status = "done";
    } catch (error) {
      await rm(output, { force: true });
      if (wasCancelled()) return;
      console.error(`Render ${job.fileName} failed`, error);
      job.status = "failed";
      job.error = error instanceof Error ? error.message.split("\n")[0] : "Unknown error";
    }
  }
}

// Development reloads modules on every edit. Keeping the queue on globalThis
// means a running render survives that.
const holder = globalThis as typeof globalThis & { explainerRenderQueue?: RenderQueue };
export const renderQueue = (holder.explainerRenderQueue ??= new RenderQueue());
