"use client";

import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Dialog, IconButton } from "@/components/ui";
import { api } from "@/core/api";
import { VOICE_LANGUAGES, type VoiceLanguage, type VoiceStatus } from "@/core/cloned-voice";
import { toWav } from "./decode";
import { RecordButton } from "./record-button";

/** Installs the engine and records the samples. Samples are only recorded here, never uploaded. */
export function ClonedVoiceDialog({
  language,
  onClose,
  onSpeak,
  speakLabel = "Make this scene's voice",
}: {
  language: VoiceLanguage;
  onClose: () => void;
  /** Makes the scene's voice, once there's a sample in its language. */
  onSpeak?: () => void;
  speakLabel?: string;
}) {
  const [status, setStatus] = useState<VoiceStatus | null>(null);
  const [selected, setSelected] = useState(language);
  const [take, setTake] = useState(0); // a new address makes the player load the new recording
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    api.getVoiceStatus().then(
      (loaded) => {
        setStatus(loaded);
        setError(null);
      },
      (cause: Error) => setError(cause.message),
    );
  useEffect(() => void load(), []);

  async function change(action: () => Promise<VoiceStatus>) {
    setIsBusy(true);
    setError(null);
    try {
      setStatus(await action());
      setTake((current) => current + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The recording couldn't be saved.");
    }
    setIsBusy(false);
  }

  return (
    <Dialog title="My cloned voice" onClose={onClose} className="max-w-xl">
      {status && (
        <div role="group" aria-label="Language" className="mb-4 flex gap-2">
          {(Object.keys(VOICE_LANGUAGES) as VoiceLanguage[]).map((id) => (
            <Button
              key={id}
              variant={id === selected ? "primary" : "secondary"}
              aria-pressed={id === selected}
              onClick={() => setSelected(id)}
            >
              {VOICE_LANGUAGES[id].name}
            </Button>
          ))}
        </div>
      )}
      {status && !status.installed[selected] && (
        <div className="space-y-3 text-sm">
          <p>
            Your voice is copied on this computer, for free. Nothing you record is uploaded. Install the engine once, in
            a second terminal in the project folder:
          </p>
          <pre className="overflow-x-auto rounded-lg bg-foreground px-4 py-3 text-white">npm run voice:setup</pre>
          <p className="text-muted">
            It downloads several GB, so use a good connection. If you ran it before, run it again: it only adds what is
            missing. Come back here when it says Done.
          </p>
          <Button variant="primary" onClick={() => void load()}>
            Check again
          </Button>
        </div>
      )}
      {status?.installed[selected] && (
        <div className="space-y-4">
          <p className="text-sm">
            {status.samples[selected]
              ? "This is the recording your voice is copied from. Recording again replaces it."
              : "Read this aloud, the way you talk in your videos. Pick a quiet room. Record only your own voice."}
          </p>
          <blockquote dir="auto" className="rounded-lg bg-accent-soft p-4 leading-relaxed">
            {VOICE_LANGUAGES[selected].passage}
          </blockquote>
          {status.samples[selected] && (
            <div className="flex items-center gap-2">
              <audio
                key={`${selected}-${take}`}
                controls
                src={`${api.voiceSampleUrl(selected)}?take=${take}`}
                aria-label="Your voice sample"
                className="h-9 min-w-0 flex-1"
              />
              <IconButton
                label="Delete this sample"
                disabled={isBusy}
                onClick={() => void change(() => api.deleteVoiceSample(selected))}
              >
                <Trash2 aria-hidden className="size-4" />
              </IconButton>
            </div>
          )}
          <div className="flex items-center gap-3">
            <RecordButton
              key={selected}
              label={status.samples[selected] ? "Record again" : "Record my voice"}
              disabled={isBusy}
              onAudio={(audio) => void change(async () => api.saveVoiceSample(selected, await toWav(audio)))}
              onError={setError}
            />
            {status.samples[selected] &&
              (onSpeak && selected === language ? (
                <Button variant="primary" disabled={isBusy} onClick={onSpeak}>
                  {speakLabel}
                </Button>
              ) : (
                <Button onClick={onClose}>Done</Button>
              ))}
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </Dialog>
  );
}
