export interface CaptionChunk {
  text: string;
  from: number;
  frames: number;
}

const MAX_WORDS = 7;

/** Breaks a caption into short phrases, preferring to break after punctuation. */
export function splitCaption(caption: string): string[] {
  const chunks: string[] = [];
  let current: string[] = [];
  for (const word of caption.trim().split(/\s+/).filter(Boolean)) {
    current.push(word);
    const endsPhrase = /[.!?…:;؟؛]$/.test(word) || (/[,،]$/.test(word) && current.length >= 3);
    if (endsPhrase || current.length >= MAX_WORDS) {
      chunks.push(current.join(" "));
      current = [];
    }
  }
  if (current.length > 0) chunks.push(current.join(" "));
  return chunks;
}

/**
 * Shares the scene's frames between phrases by their length. This estimates
 * when each phrase is spoken; word-accurate timing would need speech recognition.
 */
export function timeCaption(caption: string, sceneFrames: number): CaptionChunk[] {
  const texts = splitCaption(caption);
  const totalChars = texts.reduce((sum, text) => sum + text.length, 0);
  let charsBefore = 0;
  return texts.map((text) => {
    const from = Math.round((charsBefore / totalChars) * sceneFrames);
    charsBefore += text.length;
    const end = Math.round((charsBefore / totalChars) * sceneFrames);
    return { text, from, frames: Math.max(1, end - from) };
  });
}
