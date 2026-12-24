import { HttpError, route } from "@/server/http";
import { voiceEngine } from "@/server/voice-engine";

type Context = RouteContext<"/api/voice/speech/[jobId]">;

export const GET = route<Context>(async (_request, { params }) => {
  const job = voiceEngine.get((await params).jobId);
  if (!job) throw new HttpError(404, "The app was restarted while the voice was being made. Try again.");
  return Response.json(job);
});

export const DELETE = route<Context>(async (_request, { params }) => {
  const job = voiceEngine.cancel((await params).jobId);
  if (!job) throw new HttpError(404, "This voice no longer exists.");
  return Response.json(job);
});
