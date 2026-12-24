"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { IconButton, LabeledField } from "@/components/ui";
import { api } from "@/core/api";
import type { Scene } from "@/core/project";
import { voiceProviders } from "@/voice";
import { toWav } from "@/voice/decode";
import { useEditor } from "./store";

type Status = { kind: "idle" } | { kind: "saving" } | { kind: "error"; message: string };

export function VoicePanel({ scene }: { scene: Scene }) {
  const projectId = useEditor((state) => state.project.id);
  const updateScene = useEditor((state) => state.updateScene);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function saveAudio(provider: string, audio: Blob) {
    setStatus({ kind: "saving" });
    let wav: Blob;
    try {
      wav = await toWav(audio);
    } catch {
      setStatus({
        kind: "error",
        message: "That audio couldn't be read. Try recording again, or use an MP3 or WAV file.",
      });
      return;
    }
    try {
      const saved = await api.uploadAudio(projectId, wav);
      updateScene(scene.id, { clip: { ...saved, provider } });
      setStatus({ kind: "idle" });
    } catch (error) {
      setStatus({ kind: "error", message: error instanceof Error ? error.message : "The audio couldn't be saved." });
    }
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold">Voice</h3>
      {scene.clip && (
        <div className="flex items-center gap-2">
          <audio
            key={scene.clip.file}
            controls
            src={`${api.audioBaseUrl(projectId)}/${scene.clip.file}`}
            className="h-9 min-w-0 flex-1"
            aria-label="Voice for this scene"
          />
          <IconButton label="Remove voice" onClick={() => updateScene(scene.id, { clip: null })}>
            <Trash2 aria-hidden className="size-4" />
          </IconButton>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {voiceProviders.map(({ id, Control }) => (
          <Control
            key={id}
            sceneId={scene.id}
            narration={scene.narration}
            disabled={status.kind === "saving"}
            onAudio={(audio) => saveAudio(id, audio)}
            onError={(message) => setStatus({ kind: "error", message })}
          />
        ))}
      </div>
      <p role="status" className={status.kind === "error" ? "text-sm text-danger" : "text-xs text-muted"}>
        {status.kind === "saving" && "Saving the audio…"}
        {status.kind === "error" && status.message}
        {status.kind === "idle" &&
          (scene.clip
            ? `The scene lasts as long as the voice: ${(scene.clip.durationMs / 1000).toFixed(1)}s. Recording again replaces it.`
            : "Once you add a voice, the scene matches its length.")}
      </p>
      {!scene.clip && (
        <LabeledField label="Seconds until there's a voice">
          {(input) => (
            <input
              {...input}
              type="number"
              min={1}
              max={120}
              step={0.5}
              value={scene.seconds}
              onChange={(event) => {
                const seconds = event.target.valueAsNumber;
                if (seconds >= 1 && seconds <= 120) updateScene(scene.id, { seconds });
              }}
            />
          )}
        </LabeledField>
      )}
    </div>
  );
}
