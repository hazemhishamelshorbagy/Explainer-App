import { projectSchema } from "@/core/project";
import { HttpError, route } from "@/server/http";
import { storage } from "@/server/storage";

export const PUT = route<RouteContext<"/api/projects/[projectId]">>(async (request, { params }) => {
  const { projectId } = await params;
  const project = projectSchema.parse(await request.json());
  if (project.id !== projectId) throw new HttpError(400, "The project id doesn't match the address.");
  if (!(await storage.getProject(projectId))) throw new HttpError(404, "This video no longer exists.");
  const saved = { ...project, updatedAt: new Date().toISOString() };
  await storage.saveProject(saved);
  return Response.json({ updatedAt: saved.updatedAt });
});
