import type { VoiceClip } from "@/core/project";
import { wavDurationMs } from "@/core/wav";
import { HttpError, route } from "@/server/http";
import { storage } from "@/server/storage";

const MAX_BYTES = 60 * 1024 * 1024; // about 10 minutes

export const POST = route<RouteContext<"/api/projects/[projectId]/audio">>(async (request, { params }) => {
  const { projectId } = await params;
  if (Number(request.headers.get("content-length")) > MAX_BYTES)
    throw new HttpError(413, "This recording is too long.");
  if (!(await storage.getProject(projectId))) throw new HttpError(404, "This video no longer exists.");
  const bytes = await request.arrayBuffer();
  const durationMs = wavDurationMs(bytes);
  if (durationMs === null) throw new HttpError(400, "This isn't a WAV recording.");
  const file = `${crypto.randomUUID()}.wav`;
  await storage.saveAudio(projectId, file, new Uint8Array(bytes));
  return Response.json({ file, durationMs } satisfies Omit<VoiceClip, "provider" | "text">, { status: 201 });
});
