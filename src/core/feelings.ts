import { FPS } from "./timeline";

export const FEELINGS = ["calm", "happy", "excited", "surprised", "curious", "serious", "worried"] as const;
export type Feeling = (typeof FEELINGS)[number];

/** Checked in this order. English words match whole, Arabic ones also inside a longer word. */
const CLUES: [Feeling, RegExp][] = [
  ["curious", /[?؟]\s*$/],
  [
    "worried",
    /\b(thief|thieves|steals?|stolen|fraud|hack(ed|er|ers)?|danger(ous)?|wrong|fail(s|ed|ure)?|errors?|crash(es|ed)?|lost|loses?|freezes|frozen|broken|attack(s|ed)?|problem)\b|حرامي|سرق|خطر|غلط|فشل|مشكلة|ضاع/i,
  ],
  ["surprised", /\b(surprise|secret|suddenly|believe it|wow|imagine)\b|فجأة|مفاجأة|تخيل/i],
  ["excited", /!\s*$/],
  [
    "happy",
    /\b(yes|paid|success(ful)?|done|safe(ly)?|great|good news|trusted|easy|love|thanks?|welcome)\b|تمام|نجح|مبروك|شكرا|أهلا|ممتاز/i,
  ],
  ["serious", /\b(never|always|must|important|remember|careful)\b|لازم|مهم|خلي بالك|أبدا/i],
];

/** Guesses the feeling of one sentence from its punctuation and a few words. */
export function readFeeling(sentence: string): Feeling {
  return CLUES.find(([, clue]) => clue.test(sentence))?.[0] ?? "calm";
}

export interface Beat {
  from: number;
  feeling: Feeling;
}

/**
 * One feeling per sentence. Sentences share the voice's time by their length, like captions do.
 * `chosen` is missing in an editor that was open while the app was updated.
 */
export function timeFeelings(narration: string, frames: number, chosen: Feeling | "auto" = "auto"): Beat[] {
  const sentences = narration.match(/[^.!?؟…]+[.!?؟…]*\s*/g) ?? [];
  if (sentences.length === 0) return [{ from: 0, feeling: chosen === "auto" ? "calm" : chosen }];
  const letters = sentences.reduce((sum, sentence) => sum + sentence.length, 0);
  let before = 0;
  return sentences.map((sentence) => {
    const from = Math.round((before / letters) * frames);
    before += sentence.length;
    return { from, feeling: chosen === "auto" ? readFeeling(sentence) : chosen };
  });
}

/** Frames where the voice is strongest. People raise their eyebrows or nod on these words. */
export function findStresses(open: number[]): number[] {
  const smooth = open.map((_, i) => {
    const part = open.slice(Math.max(0, i - 3), i + 4);
    return part.reduce((sum, value) => sum + value, 0) / part.length;
  });
  const strongestFirst = smooth
    .map((value, frame) => ({ value, frame }))
    .filter(({ value }) => value > 0.35)
    .sort((a, b) => b.value - a.value);
  const stresses: number[] = [];
  for (const { frame } of strongestFirst)
    if (stresses.every((other) => Math.abs(other - frame) > FPS * 0.8)) stresses.push(frame);
  return stresses.sort((a, b) => a - b);
}
