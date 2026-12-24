import { VOICE_LANGUAGES, voiceLanguageSchema } from "@/core/cloned-voice";
import { wavDurationMs } from "@/core/wav";
import { fileResponse, HttpError, route } from "@/server/http";
import { storage } from "@/server/storage";
import { getVoiceStatus } from "@/server/voice-status";

const MAX_BYTES = 20 * 1024 * 1024; // over 3 minutes

type Context = RouteContext<"/api/voice/samples/[language]">;
const languageOf = async ({ params }: Context) => voiceLanguageSchema.parse((await params).language);

export const GET = route<Context>(async (request, context) =>
  fileResponse(request, storage.voiceSamplePath(await languageOf(context)), { "Content-Type": "audio/wav" }),
);

export const PUT = route<Context>(async (request, context) => {
  const language = await languageOf(context);
  if (Number(request.headers.get("content-length")) > MAX_BYTES)
    throw new HttpError(413, "This recording is too long.");
  const bytes = await request.arrayBuffer();
  const durationMs = wavDurationMs(bytes);
  if (durationMs === null) throw new HttpError(400, "This isn't a WAV recording.");
  const { minSeconds } = VOICE_LANGUAGES[language];
  if (durationMs < minSeconds * 1000)
    throw new HttpError(400, `That was too short. Read the whole text, at least ${minSeconds} seconds.`);
  await storage.saveVoiceSample(language, new Uint8Array(bytes));
  return Response.json(await getVoiceStatus());
});

export const DELETE = route<Context>(async (_request, context) => {
  await storage.deleteVoiceSample(await languageOf(context));
  return Response.json(await getVoiceStatus());
});
