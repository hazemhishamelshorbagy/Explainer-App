import { useContext } from "react";
import { create } from "zustand";
import { api } from "@/core/api";
import { detectLanguage } from "@/core/cloned-voice";
import { isVoiceOld, type Scene } from "@/core/project";
import { cancelSpeech, clonedVoice, isSpeaking, speak } from "@/voice/cloned-voice";
import { EditorContext } from "./store";
import { useSaveVoice } from "./use-save-voice";

interface Batch {
  /** Which voice is being made: 2 of 7. Null when nothing is running. */
  progress: { number: number; total: number } | null;
  error: string | null;
}

/** Outside the components, so closing a window doesn't stop the work. */
export const useVoiceBatch = create<Batch>(() => ({ progress: null, error: null }));

let current: { sceneId: string | null; isStopped: boolean } | null = null;

/** Keeps the voices that are ready and drops the one being made. */
export function stopMakingVoices() {
  if (!current) return;
  current.isStopped = true;
  if (current.sceneId) void cancelSpeech(current.sceneId);
}

/** Scenes that need the cloned voice: silent ones, and ones where it still says the old text. */
export const scenesToSpeak = (scenes: Scene[]) =>
  scenes.filter(
    (scene) => scene.narration.trim() && (!scene.clip || (scene.clip.provider === clonedVoice.id && isVoiceOld(scene))),
  );

/** Speaks the given scenes with the cloned voice, one after another. */
export function useMakeVoices() {
  const store = useContext(EditorContext);
  const saveVoice = useSaveVoice();
  return async (sceneIds: string[]) => {
    if (current || !store) return;
    const batch = { sceneId: null as string | null, isStopped: false };
    current = batch;
    useVoiceBatch.setState({ progress: { number: 1, total: sceneIds.length }, error: null });
    let label = "";
    try {
      for (const [index, sceneId] of sceneIds.entries()) {
        if (batch.isStopped) break;
        // Read it now: the words may have changed, or the scene may be gone, since the start.
        const { scenes } = store.getState().project;
        const scene = scenes.find(({ id }) => id === sceneId);
        if (!scene?.narration.trim() || isSpeaking(sceneId)) continue;
        label = `Scene ${scenes.indexOf(scene) + 1}: `;
        useVoiceBatch.setState({ progress: { number: index + 1, total: sceneIds.length } });
        batch.sceneId = sceneId;
        const audio = await speak(sceneId, scene.narration.trim());
        batch.sceneId = null;
        if (!audio || batch.isStopped) break; // cancelled
        await saveVoice(sceneId, clonedVoice.id, scene.narration, audio);
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "The voice couldn't be made.";
      useVoiceBatch.setState({ error: label + message });
    } finally {
      current = null;
      useVoiceBatch.setState({ progress: null });
    }
  };
}

/** The first language used in these scenes that can't be spoken yet, because the engine or your sample is missing. */
export async function findMissingVoice(scenes: Scene[]) {
  const { installed, samples } = await api.getVoiceStatus();
  return scenes
    .map(({ narration }) => detectLanguage(narration))
    .find((language) => !installed[language] || !samples[language]);
}
