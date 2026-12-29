import { z } from "zod";
import { FORMAT_IDS, type FormatId } from "./formats";

export const renderRequestSchema = z.union([
  z.object({ formatIds: z.array(z.enum(FORMAT_IDS)).min(1) }),
  /** One moment of the video as a picture, for a thumbnail. */
  z.object({ picture: z.object({ formatId: z.enum(FORMAT_IDS), frame: z.number().int().min(0) }) }),
]);

export interface RenderJob {
  id: string;
  projectId: string;
  formatId: FormatId;
  kind: "video" | "picture";
  fileName: string;
  status: "queued" | "preparing" | "rendering" | "done" | "failed" | "cancelled";
  /** 0 to 1 */
  progress: number;
  /** An estimate, once there is enough to go on. */
  secondsLeft: number | null;
  error: string | null;
}

export const isActive = (job: RenderJob) =>
  job.status === "queued" || job.status === "preparing" || job.status === "rendering";

/** Guesses the time left from the time so far. The very start is too jumpy to guess from. */
export const estimateSecondsLeft = (progress: number, secondsSoFar: number): number | null =>
  progress < 0.02 || secondsSoFar < 5 ? null : Math.round((secondsSoFar / progress) * (1 - progress));
