import type { ComponentType } from "react";

export interface VoiceProviderProps {
  sceneId: string;
  /** What the scene should say. The cloned voice reads this. */
  narration: string;
  /** The scene's voice says older words than `narration`. */
  isOld: boolean;
  disabled: boolean;
  /** Hand over finished audio in any format the browser can play. */
  /** `text` is what the audio says, when it may differ from the script by now. */
  onAudio: (audio: Blob, text?: string) => Promise<void>;
  onError: (message: string) => void;
}

/**
 * One way to get a voice onto a scene. A provider only has to produce audio.
 * Saving it, measuring it and syncing the scene to it happen elsewhere.
 */
export interface VoiceProvider {
  id: string;
  label: string;
  Control: ComponentType<VoiceProviderProps>;
}
