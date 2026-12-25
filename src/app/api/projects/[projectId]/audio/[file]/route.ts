import { fileResponse, route } from "@/server/http";
import { storage } from "@/server/storage";

export const GET = route<RouteContext<"/api/projects/[projectId]/audio/[file]">>(
  async (request, { params }) => {
    const { projectId, file } = await params;
    return fileResponse(request, storage.audioPath(projectId, file), { "Content-Type": "audio/wav" });
  },
  { forRenderer: true },
);
