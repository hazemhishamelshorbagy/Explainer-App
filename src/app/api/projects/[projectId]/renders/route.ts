import { renderRequestSchema } from "@/core/render-job";
import { HttpError, route } from "@/server/http";
import { renderQueue } from "@/server/render-queue";
import { storage } from "@/server/storage";

type Context = RouteContext<"/api/projects/[projectId]/renders">;

export const GET = route<Context>(async (_request, { params }) =>
  Response.json({ jobs: renderQueue.list((await params).projectId) }),
);

export const POST = route<Context>(async (request, { params }) => {
  const { projectId } = await params;
  const { formatIds } = renderRequestSchema.parse(await request.json());
  const project = await storage.getProject(projectId);
  if (!project) throw new HttpError(404, "This video no longer exists.");
  const origin = `http://${request.headers.get("host")}`;
  for (const formatId of new Set(formatIds)) renderQueue.add(project, formatId, origin);
  return Response.json({ jobs: renderQueue.list(projectId) }, { status: 202 });
});
