import type { VoiceStatus } from "@/core/cloned-voice";
import { storage } from "./storage";
import { voiceEngine } from "./voice-engine";

export async function getVoiceStatus(): Promise<VoiceStatus> {
  const [installed, en, ar] = await Promise.all([
    voiceEngine.isInstalled(),
    storage.hasVoiceSample("en"),
    storage.hasVoiceSample("ar"),
  ]);
  return { installed, samples: { en, ar } };
}
