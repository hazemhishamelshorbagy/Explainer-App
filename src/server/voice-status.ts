import type { VoiceStatus } from "@/core/cloned-voice";
import { storage } from "./storage";
import { voiceEngine } from "./voice-engine";

export async function getVoiceStatus(): Promise<VoiceStatus> {
  const [installedEn, installedAr, en, ar] = await Promise.all([
    voiceEngine.isInstalled("en"),
    voiceEngine.isInstalled("ar"),
    storage.hasVoiceSample("en"),
    storage.hasVoiceSample("ar"),
  ]);
  return { installed: { en: installedEn, ar: installedAr }, samples: { en, ar } };
}
