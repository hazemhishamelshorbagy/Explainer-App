"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { IconButton, LabeledField } from "@/components/ui";
import { api } from "@/core/api";
import { isVoiceOld, type Scene } from "@/core/project";
import { voiceProviders } from "@/voice";
import { useEditor } from "./store";
import { useSaveVoice } from "./use-save-voice";

type Status = { kind: "idle" } | { kind: "saving" } | { kind: "error"; message: string };

export function VoicePanel({ scene }: { scene: Scene }) {
  const projectId = useEditor((state) => state.project.id);
  const updateScene = useEditor((state) => state.updateScene);
  const saveVoice = useSaveVoice();
  const isOld = isVoiceOld(scene);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function saveAudio(provider: string, audio: Blob, text = scene.narration) {
    setStatus({ kind: "saving" });
    try {
      await saveVoice(scene.id, provider, text, audio);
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
      {isOld && (
        <p role="status" className="rounded-lg bg-accent-soft p-3 text-sm">
          <strong>The voice still says the old text.</strong> You changed the words after it was made. Make the voice
          again below, so the video says the new ones.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {voiceProviders.map(({ id, Control }) => (
          <Control
            key={id}
            sceneId={scene.id}
            narration={scene.narration}
            disabled={status.kind === "saving"}
            isOld={isOld}
            onAudio={(audio, text) => saveAudio(id, audio, text)}
            onError={(message) => setStatus({ kind: "error", message })}
          />
        ))}
      </div>
      <p role="status" className={status.kind === "error" ? "text-sm text-danger" : "text-xs text-muted"}>
        {status.kind === "saving" && "Saving the audio…"}
        {status.kind === "error" && status.message}
        {status.kind === "idle" &&
          (scene.clip
            ? `The voice lasts ${(scene.clip.durationMs / 1000).toFixed(1)}s, and the scene follows it. Recording again replaces it.`
            : "Once you add a voice, the scene matches its length.")}
      </p>
      {scene.clip && (
        <LabeledField
          label="Stay on screen after the voice"
          hint="Extra seconds without talking, for example so people can read, or for a YouTube end screen."
        >
          {(input) => (
            <input
              {...input}
              type="number"
              min={0}
              max={20}
              step={0.5}
              value={scene.pause}
              onChange={(event) => {
                const pause = event.target.valueAsNumber;
                if (pause >= 0 && pause <= 20) updateScene(scene.id, { pause });
              }}
            />
          )}
        </LabeledField>
      )}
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
