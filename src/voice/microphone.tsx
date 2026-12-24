"use client";

import { RecordButton } from "./record-button";
import type { VoiceProvider, VoiceProviderProps } from "./types";

function MicrophoneControl({ disabled, onAudio, onError }: VoiceProviderProps) {
  return (
    <RecordButton label="Record voice" disabled={disabled} onAudio={(audio) => void onAudio(audio)} onError={onError} />
  );
}

export const microphone: VoiceProvider = { id: "microphone", label: "Microphone", Control: MicrophoneControl };
