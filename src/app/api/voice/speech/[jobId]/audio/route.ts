import { HttpError, route } from "@/server/http";
import { voiceEngine } from "@/server/voice-engine";

export const GET = route<RouteContext<"/api/voice/speech/[jobId]/audio">>(async (_request, { params }) => {
  const audio = voiceEngine.audio((await params).jobId);
  if (!audio) throw new HttpError(404, "This voice isn't ready.");
  return new Response(audio, { headers: { "Content-Type": "audio/wav" } });
});
