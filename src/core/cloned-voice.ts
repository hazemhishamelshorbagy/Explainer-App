import { z } from "zod";

export const voiceLanguageSchema = z.enum(["en", "ar"]);
export type VoiceLanguage = z.infer<typeof voiceLanguageSchema>;

/**
 * What you read to record a sample. The Egyptian model compares the recording with
 * this text, so changing it means recording again, and a longer one makes it slower.
 */
export const VOICE_LANGUAGES: Record<VoiceLanguage, { name: string; passage: string; minSeconds: number }> = {
  en: {
    name: "English",
    passage:
      "Every time you tap a button on your phone, a small message starts a long trip. It crosses the city, knocks on a few doors, asks one simple question, and comes back with the answer. All of that takes less than a second, and most of us never notice it.",
    minSeconds: 8,
  },
  ar: {
    name: "Egyptian Arabic",
    passage:
      "كل مرة بتدوس فيها على زرار في موبايلك، رسالة صغيرة بتبدأ رحلة طويلة. بتعدّي المدينة كلها، وتسأل سؤال واحد بسيط، وترجعلك بالإجابة في أقل من ثانية.",
    minSeconds: 5,
  },
};

export const MAX_SPEECH_CHARACTERS = 3000;

export interface VoiceStatus {
  installed: Record<VoiceLanguage, boolean>;
  samples: Record<VoiceLanguage, boolean>;
}

export interface SpeechJob {
  id: string;
  status: "working" | "done" | "failed" | "cancelled";
  /** Milliseconds since 1970. */
  startedAt: number;
  /** Parts of the text spoken so far. Total is 0 until the engine has started. */
  done: number;
  total: number;
  error: string | null;
}

/** Arabic as soon as there's an Arabic letter, since technical Arabic is full of English words. */
export const detectLanguage = (text: string): VoiceLanguage => (/\p{Script=Arabic}/u.test(text) ? "ar" : "en");
