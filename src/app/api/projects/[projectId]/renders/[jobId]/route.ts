import { fileResponse, HttpError, route } from "@/server/http";
import { renderQueue } from "@/server/render-queue";
import { storage } from "@/server/storage";

type Context = RouteContext<"/api/projects/[projectId]/renders/[jobId]">;

export const GET = route<Context>(async (request, { params }) => {
  const { projectId, jobId } = await params;
  const job = renderQueue.list(projectId).find((candidate) => candidate.id === jobId);
  if (job?.status !== "done") throw new HttpError(404, "This file isn't ready.");
  return fileResponse(request, storage.renderPath(projectId, job.fileName), {
    "Content-Type": job.kind === "picture" ? "image/jpeg" : "video/mp4",
    "Content-Disposition": `attachment; filename="${job.fileName}"`,
  });
});

export const DELETE = route<Context>(async (_request, { params }) => {
  const { projectId, jobId } = await params;
  renderQueue.cancel(projectId, jobId);
  return Response.json({ jobs: renderQueue.list(projectId) });
});
