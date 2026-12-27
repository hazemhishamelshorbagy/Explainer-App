"use client";

import { AudioLines, Settings2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { create } from "zustand";
import { Button, IconButton } from "@/components/ui";
import { api } from "@/core/api";
import { detectLanguage, type SpeechJob } from "@/core/cloned-voice";
import { ClonedVoiceDialog } from "./cloned-voice-dialog";
import type { VoiceProvider, VoiceProviderProps } from "./types";

const POLL_MS = 2000;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Work in progress by scene. It lives outside the button, so you can edit other scenes meanwhile. */
export const useSpeech = create<Record<string, SpeechJob | undefined>>(() => ({}));

export const isSpeaking = (sceneId: string) => useSpeech.getState()[sceneId] !== undefined;

export async function cancelSpeech(sceneId: string) {
  const job = useSpeech.getState()[sceneId];
  if (job) await api.cancelSpeech(job.id).catch(() => {}); // it may have just finished
}

export async function speak(sceneId: string, text: string): Promise<Blob | null> {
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

/** Counts the seconds, so a slow computer doesn't look stuck. */
function Progress({ job }: { job: SpeechJob }) {
  const [now, setNow] = useState(job.startedAt);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const elapsed = Math.max(0, Math.round((now - job.startedAt) / 1000));
  return (
    <span className="px-1 text-sm font-semibold tabular-nums">
      <span role="status">
        {job.done === 0 ? "Making your voice…" : `Making your voice… ${job.done} of ${job.total}`}
      </span>{" "}
      {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
      <span className="block text-xs font-normal text-muted">You can work on other scenes meanwhile.</span>
    </span>
  );
}

function ClonedVoiceControl({ sceneId, narration, isOld, disabled, onAudio, onError }: VoiceProviderProps) {
  const job = useSpeech((jobs) => jobs[sceneId]);
  const [isStarting, setIsStarting] = useState(false);
  /** Opened by the main button, the dialog goes on to make the voice. Opened from settings, it doesn't. */
  const [dialog, setDialog] = useState<"speak" | "settings" | null>(null);

  async function generate() {
    const text = narration.trim();
    if (!text) return onError("Write what you'll say first. Your cloned voice reads that text.");
    setIsStarting(true);
    try {
      const { installed, samples } = await api.getVoiceStatus();
      const language = detectLanguage(text);
      if (!installed[language] || !samples[language]) return setDialog("speak");
      const audio = await speak(sceneId, text);
      if (audio) await onAudio(audio, text);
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
          <Progress key={job.id} job={job} />
          <IconButton
            label="Cancel the voice"
            onClick={() => void api.cancelSpeech(job.id).catch((error: Error) => onError(error.message))}
          >
            <X aria-hidden className="size-4" />
          </IconButton>
        </>
      ) : (
        <>
          <Button
            variant={isOld ? "primary" : "secondary"}
            onClick={() => void generate()}
            disabled={disabled || isStarting}
          >
            <AudioLines aria-hidden className="size-4" />
            {isOld ? "Update my cloned voice" : "My cloned voice"}
          </Button>
          <IconButton label="Set up my cloned voice" onClick={() => setDialog("settings")}>
            <Settings2 aria-hidden className="size-4" />
          </IconButton>
        </>
      )}
      {dialog && (
        <ClonedVoiceDialog
          language={detectLanguage(narration)}
          onClose={() => setDialog(null)}
          onSpeak={
            dialog === "speak"
              ? () => {
                  setDialog(null);
                  void generate();
                }
              : undefined
          }
        />
      )}
    </div>
  );
}

export const clonedVoice: VoiceProvider = { id: "cloned-voice", label: "My cloned voice", Control: ClonedVoiceControl };
