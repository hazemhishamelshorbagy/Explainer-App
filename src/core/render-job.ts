import { z } from "zod";
import { FORMAT_IDS, type FormatId } from "./formats";

export const renderRequestSchema = z.object({
  formatIds: z.array(z.enum(FORMAT_IDS)).min(1),
});

export interface RenderJob {
  id: string;
  projectId: string;
  formatId: FormatId;
  fileName: string;
  status: "queued" | "preparing" | "rendering" | "done" | "failed" | "cancelled";
  /** 0 to 1 */
  progress: number;
  error: string | null;
}

export const isActive = (job: RenderJob) =>
  job.status === "queued" || job.status === "preparing" || job.status === "rendering";
