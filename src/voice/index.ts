import { audioFile } from "./audio-file";
import { clonedVoice } from "./cloned-voice";
import { microphone } from "./microphone";
import type { VoiceProvider } from "./types";

/** Add a provider here and its control appears in the Voice panel. */
export const voiceProviders: readonly VoiceProvider[] = [microphone, audioFile, clonedVoice];
