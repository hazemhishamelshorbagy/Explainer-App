import { z } from "zod";
import { MAX_SPEECH_CHARACTERS, voiceLanguageSchema } from "@/core/cloned-voice";
import { toSpokenArabic } from "@/core/spoken-arabic";
import { HttpError, route } from "@/server/http";
import { voiceEngine } from "@/server/voice-engine";
import { getVoiceStatus } from "@/server/voice-status";

const bodySchema = z.object({ text: z.string().trim().min(1), language: voiceLanguageSchema });

export const POST = route(async (request) => {
  const { text, language } = bodySchema.parse(await request.json());
  if (text.length > MAX_SPEECH_CHARACTERS)
    throw new HttpError(400, "This text is too long for one scene. Split it into more scenes.");
  const { installed, samples } = await getVoiceStatus();
  if (!installed[language]) throw new HttpError(409, "The voice engine isn't installed yet. Run npm run voice:setup.");
  if (!samples[language]) throw new HttpError(409, "Record a sample of your voice first.");
  return Response.json(voiceEngine.speak(language === "ar" ? toSpokenArabic(text) : text, language), { status: 202 });
});
