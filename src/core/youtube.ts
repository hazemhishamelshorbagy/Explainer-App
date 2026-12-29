import { timeCaption } from "./captions";
import type { Scene } from "./project";
import { buildTimeline, FPS, spokenFrames, totalFrames } from "./timeline";

/** YouTube's own rules. Without them the chapters don't appear under the video. */
export const MIN_CHAPTERS = 3;
export const MIN_CHAPTER_SECONDS = 10;
/** YouTube allows an end screen in the last 5 to 20 seconds of videos that last at least 25. */
export const END_SCREEN = { min: 5, max: 20, video: 25 } as const;
/** Tall and square videos up to this long become Shorts. */
export const MAX_SHORT_SECONDS = 180;

export interface Chapter {
  /** Whole seconds from the start of the video. */
  start: number;
  title: string;
}

const isArabic = (scenes: Scene[]) => /\p{Script=Arabic}/u.test(scenes.map(({ narration }) => narration).join(""));

/** A chapter starts at every scene that names one. YouTube needs the first to start at 0:00. */
export function buildChapters(scenes: Scene[]): Chapter[] {
  const named = buildTimeline(scenes).flatMap(({ scene, from }) => {
    const title = scene.chapter.trim();
    return title ? [{ start: Math.floor(from / FPS), title }] : [];
  });
  if (named.length === 0 || named[0].start === 0) return named;
  return [{ start: 0, title: isArabic(scenes) ? "المقدمة" : "Intro" }, ...named];
}

/** What stops YouTube from showing these chapters, in plain words. */
export function chapterProblems(chapters: Chapter[], scenes: Scene[]): string[] {
  if (chapters.length === 0) return [];
  const problems: string[] = [];
  if (chapters.length < MIN_CHAPTERS) problems.push(`YouTube needs at least ${MIN_CHAPTERS} chapters.`);
  const end = Math.floor(totalFrames(scenes) / FPS);
  chapters.forEach(({ start, title }, index) => {
    const seconds = (chapters[index + 1]?.start ?? end) - start;
    if (seconds < MIN_CHAPTER_SECONDS)
      problems.push(`“${title}” lasts ${seconds} seconds. YouTube needs at least ${MIN_CHAPTER_SECONDS}.`);
  });
  return problems;
}

const two = (value: number) => String(value).padStart(2, "0");

/** 0:00, 12:34 or 1:02:03, the way YouTube reads times in a description. */
export function chapterTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return hours > 0 ? `${hours}:${two(minutes)}:${two(seconds % 60)}` : `${minutes}:${two(seconds % 60)}`;
}

export const chaptersText = (chapters: Chapter[]) =>
  chapters.map(({ start, title }) => `${chapterTime(start)} ${title}`).join("\n");

const srtTime = (frame: number) => {
  const ms = Math.round((frame / FPS) * 1000);
  return `${two(Math.floor(ms / 3_600_000))}:${two(Math.floor(ms / 60_000) % 60)}:${two(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, "0")}`;
};

/** The captions as a subtitles file. YouTube uses it for search and automatic translation. */
export function subtitlesFile(scenes: Scene[]): string {
  return buildTimeline(scenes)
    .flatMap(({ scene, from }) =>
      timeCaption(scene.caption, spokenFrames(scene)).map((chunk) => ({ ...chunk, from: from + chunk.from })),
    )
    .map(({ text, from, frames }, index) => `${index + 1}\n${srtTime(from)} --> ${srtTime(from + frames)}\n${text}\n`)
    .join("\n");
}
