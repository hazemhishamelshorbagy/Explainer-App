import { projectSchema } from "@/core/project";
import { HttpError, route } from "@/server/http";
import { storage } from "@/server/storage";

export const GET = route<RouteContext<"/api/projects/[projectId]">>(async (_request, { params }) => {
  const project = await storage.getProject((await params).projectId);
  if (!project) throw new HttpError(404, "This video no longer exists.");
  return Response.json(project, { headers: { "Cache-Control": "no-store" } });
});

export const PUT = route<RouteContext<"/api/projects/[projectId]">>(async (request, { params }) => {
  const { projectId } = await params;
  const project = projectSchema.parse(await request.json());
  if (project.id !== projectId) throw new HttpError(400, "The project id doesn't match the address.");
  if (!(await storage.getProject(projectId))) throw new HttpError(404, "This video no longer exists.");
  const saved = { ...project, updatedAt: new Date().toISOString() };
  await storage.saveProject(saved);
  return Response.json({ updatedAt: saved.updatedAt });
});
