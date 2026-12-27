"use client";

import { AudioLines, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Dialog, IconButton } from "@/components/ui";
import type { VoiceLanguage } from "@/core/cloned-voice";
import type { Scene } from "@/core/project";
import { ClonedVoiceDialog } from "@/voice/cloned-voice-dialog";
import { clonedVoice } from "@/voice/cloned-voice";
import { useEditor } from "./store";
import { findMissingVoice, scenesToSpeak, stopMakingVoices, useMakeVoices, useVoiceBatch } from "./use-make-voices";

const count = (scenes: Scene[]) => (scenes.length === 1 ? "1 scene" : `${scenes.length} scenes`);

/** One button that makes your cloned voice for the whole video. */
export function CloneAll() {
  const scenes = useEditor((state) => state.project.scenes);
  const { progress, error } = useVoiceBatch();
  const makeVoices = useMakeVoices();
  const [isAsking, setIsAsking] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  /** The language whose sample is missing, and the scenes to go on with after recording it. */
  const [setup, setSetup] = useState<{ language: VoiceLanguage; scenes: Scene[] } | null>(null);

  // Leaving the video stops the work, so it can't write into a video that is open somewhere else.
  useEffect(() => {
    useVoiceBatch.setState({ error: null });
    return stopMakingVoices;
  }, []);

  const written = scenes.filter(({ narration }) => narration.trim());
  const needed = scenesToSpeak(scenes);
  const ownRecordings = written.filter(({ clip }) => clip && clip.provider !== clonedVoice.id);

  async function start(chosen: Scene[]) {
    setIsAsking(false);
    setSetup(null);
    setIsStarting(true);
    try {
      const language = await findMissingVoice(chosen);
      if (language) setSetup({ language, scenes: chosen });
      else void makeVoices(chosen.map(({ id }) => id));
    } catch (cause) {
      useVoiceBatch.setState({ error: cause instanceof Error ? cause.message : "The voice couldn't be made." });
    }
    setIsStarting(false);
  }

  function onClick() {
    if (written.length === 0) {
      useVoiceBatch.setState({ error: "Write what you'll say first. Your cloned voice reads that text." });
    } else if (needed.length === written.length) {
      void start(needed);
    } else {
      setIsAsking(true);
    }
  }

  return (
    <div className="space-y-2">
      {progress ? (
        <div className="flex items-center gap-2 rounded-lg bg-accent-soft p-3">
          <p className="min-w-0 flex-1 text-sm">
            <strong role="status">
              Making voice {progress.number} of {progress.total}…
            </strong>
            <span className="block text-xs text-muted">You can keep working meanwhile.</span>
          </p>
          <IconButton label="Stop making voices" onClick={stopMakingVoices}>
            <X aria-hidden className="size-4" />
          </IconButton>
        </div>
      ) : (
        <Button className="w-full" onClick={onClick} disabled={isStarting}>
          <AudioLines aria-hidden className="size-4" />
          Clone all
        </Button>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {isAsking && (
        <Dialog title="Clone all" onClose={() => setIsAsking(false)} className="max-w-md">
          <p className="text-sm">
            {needed.length > 0
              ? `Your cloned voice is missing or out of date in ${count(needed)}. The others already have a voice.`
              : "Every scene already has a voice. You can make them all again, for a new take."}
          </p>
          {ownRecordings.length > 0 && (
            <p className="mt-2 text-sm text-muted">
              Making all of them again also replaces the voice you recorded or added yourself in {count(ownRecordings)}.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {needed.length > 0 && (
              <Button variant="primary" onClick={() => void start(needed)}>
                Make the missing voices
              </Button>
            )}
            <Button onClick={() => void start(written)}>Make all {written.length} again</Button>
          </div>
        </Dialog>
      )}
      {setup && (
        <ClonedVoiceDialog
          language={setup.language}
          speakLabel="Clone all"
          onClose={() => setSetup(null)}
          onSpeak={() => void start(setup.scenes)}
        />
      )}
    </div>
  );
}
