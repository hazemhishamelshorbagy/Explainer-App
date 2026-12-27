import { api } from "@/core/api";
import { toWav } from "@/voice/decode";
import { useEditor } from "./store";

/** Puts finished audio on a scene, together with the words it says. */
export function useSaveVoice() {
  const projectId = useEditor((state) => state.project.id);
  const updateScene = useEditor((state) => state.updateScene);
  return async (sceneId: string, provider: string, text: string, audio: Blob) => {
    let wav: Blob;
    try {
      wav = await toWav(audio);
    } catch {
      throw new Error("That audio couldn't be read. Try recording again, or use an MP3 or WAV file.");
    }
    const saved = await api.uploadAudio(projectId, wav);
    updateScene(sceneId, { clip: { ...saved, provider, text } });
  };
}
