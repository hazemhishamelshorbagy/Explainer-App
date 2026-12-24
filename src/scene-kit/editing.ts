import { createContext } from "react";

export interface Editing {
  /** What is selected on the video, if anything. */
  target: { sceneId: string; item: string } | null;
  /** The full text being typed, or null when the selected item has no text. */
  text: string | null;
  multiline: boolean;
  onText: (text: string) => void;
  onDone: () => void;
}

/** Only the editor's preview provides this. In renders it is null, so nothing editable is drawn. */
export const EditingContext = createContext<Editing | null>(null);
