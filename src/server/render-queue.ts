import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { makeCancelSignal, renderMedia, selectComposition } from "@remotion/renderer";
import { getFormat, type FormatId } from "@/core/formats";
import type { Project } from "@/core/project";
import { isActive, type RenderJob } from "@/core/render-job";
import { COMPOSITION_ID } from "@/video/composition";
import type { ExplainerVideoProps } from "@/video/explainer-video";
import { bundleVideo } from "./bundle-video";
import { rendererKey } from "./renderer-key";
import { storage } from "./storage";

interface QueuedJob {
  job: RenderJob;
  props: ExplainerVideoProps;
  cancel: () => void;
  cancelSignal: ReturnType<typeof makeCancelSignal>["cancelSignal"];
}

/**
 * Renders one video at a time, because a render already uses most of the CPU.
 * Jobs live in memory. A hosted version would swap this for a real queue.
 */
class RenderQueue {
  private jobs: QueuedJob[] = [];
  private running = false;

  add(project: Project, formatId: FormatId, origin: string): RenderJob {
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
      fileName: `${slug}-${getFormat(formatId).id}-${stamp}.mp4`,
      status: "queued",
      progress: 0,
      error: null,
    };
    this.jobs.push({
      job,
      // A copy of the scenes as they are now, so later edits don't leak in.
      props: {
        scenes: project.scenes,
        theme: project.theme,
        music: project.music,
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

  private async run({ job, props, cancelSignal }: QueuedJob): Promise<void> {
    const output = storage.renderPath(job.projectId, job.fileName);
    const wasCancelled = () => (job.status as RenderJob["status"]) === "cancelled";
    try {
      job.status = "preparing";
      await mkdir(path.dirname(output), { recursive: true });
      const serveUrl = await bundleVideo(storage.bundleDir());
      if (wasCancelled()) return;

      const shared = {
        serveUrl,
        inputProps: props,
        // Leave unset to let Remotion download its own browser on first use.
        browserExecutable: process.env.REMOTION_BROWSER_EXECUTABLE || null,
        // How the hidden browser draws 3D: the graphics card where there is
        // usually one, otherwise a software renderer that works anywhere.
        chromiumOptions: { gl: process.platform === "linux" ? ("swangle" as const) : ("angle" as const) },
      };
      const composition = await selectComposition({ id: COMPOSITION_ID, ...shared });
      if (wasCancelled()) return;

      job.status = "rendering";
      await renderMedia({
        ...shared,
        composition,
        codec: "h264",
        outputLocation: output,
        cancelSignal,
        onProgress: ({ progress }) => {
          job.progress = progress;
        },
      });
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
