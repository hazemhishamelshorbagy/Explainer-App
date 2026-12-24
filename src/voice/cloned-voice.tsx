"use client";

import { AudioLines, Settings2, X } from "lucide-react";
import { useState } from "react";
import { create } from "zustand";
import { Button, IconButton } from "@/components/ui";
import { api } from "@/core/api";
import { detectLanguage, type SpeechJob } from "@/core/cloned-voice";
import { ClonedVoiceDialog } from "./cloned-voice-dialog";
import type { VoiceProvider, VoiceProviderProps } from "./types";

const POLL_MS = 700;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Work in progress by scene. It lives outside the button, so you can edit other scenes meanwhile. */
const useSpeech = create<Record<string, SpeechJob | undefined>>(() => ({}));

async function speak(sceneId: string, text: string): Promise<Blob | null> {
  try {
    let job = await api.startSpeech(text, detectLanguage(text));
    while (job.status === "working") {
      useSpeech.setState({ [sceneId]: job });
      await wait(POLL_MS);
      job = await api.getSpeech(job.id);
    }
    if (job.status === "cancelled") return null;
    const response = job.status === "done" ? await fetch(api.speechAudioUrl(job.id)) : null;
    if (!response?.ok) throw new Error(job.error ?? "The finished voice couldn't be loaded.");
    return await response.blob();
  } finally {
    useSpeech.setState({ [sceneId]: undefined });
  }
}

function ClonedVoiceControl({ sceneId, narration, disabled, onAudio, onError }: VoiceProviderProps) {
  const job = useSpeech((jobs) => jobs[sceneId]);
  const [isStarting, setIsStarting] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  async function generate() {
    const text = narration.trim();
    if (!text) return onError("Write what you'll say first. Your cloned voice reads that text.");
    setIsStarting(true);
    try {
      const { installed, samples } = await api.getVoiceStatus();
      if (!installed || !samples[detectLanguage(text)]) return setIsOpen(true);
      const audio = await speak(sceneId, text);
      if (audio) await onAudio(audio);
    } catch (error) {
      onError(error instanceof Error ? error.message : "The voice couldn't be made.");
    } finally {
      setIsStarting(false);
    }
  }

  return (
    <div className="flex items-center gap-1">
      {job ? (
        <>
          <span role="status" className="px-1 text-sm font-semibold tabular-nums">
            {job.done === 0 ? "Making your voice…" : `Making your voice… ${job.done} of ${job.total}`}
          </span>
          <IconButton
            label="Cancel the voice"
            onClick={() => void api.cancelSpeech(job.id).catch((error: Error) => onError(error.message))}
          >
            <X aria-hidden className="size-4" />
          </IconButton>
        </>
      ) : (
        <>
          <Button onClick={() => void generate()} disabled={disabled || isStarting}>
            <AudioLines aria-hidden className="size-4" />
            My cloned voice
          </Button>
          <IconButton label="Set up my cloned voice" onClick={() => setIsOpen(true)}>
            <Settings2 aria-hidden className="size-4" />
          </IconButton>
        </>
      )}
      {isOpen && <ClonedVoiceDialog language={detectLanguage(narration)} onClose={() => setIsOpen(false)} />}
    </div>
  );
}

export const clonedVoice: VoiceProvider = { id: "cloned-voice", label: "My cloned voice", Control: ClonedVoiceControl };
