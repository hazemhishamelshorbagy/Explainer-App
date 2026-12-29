"use client";

import { Check, CircleAlert, Copy, Download } from "lucide-react";
import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { getFormat } from "@/core/formats";
import type { Scene } from "@/core/project";
import { buildTimeline, FPS, sceneFrames, totalFrames } from "@/core/timeline";
import {
  buildChapters,
  chapterProblems,
  chaptersText,
  chapterTime,
  END_SCREEN,
  MAX_SHORT_SECONDS,
  subtitlesFile,
} from "@/core/youtube";
import { useEditor } from "./store";

/** What the scene shows first, as an idea for the chapter's name. */
function suggestTitle({ values }: Scene): string {
  const shown = [values.headline, values.heading, values.title, values.wrongTitle];
  return shown.find((value): value is string => typeof value === "string" && value.trim() !== "") ?? "";
}

function CheckRow({ good, children }: { good: boolean; children: string }) {
  const Icon = good ? Check : CircleAlert;
  return (
    <li className="flex gap-2">
      <Icon
        aria-hidden
        className={good ? "mt-0.5 size-4 flex-none text-success" : "mt-0.5 size-4 flex-none text-danger"}
      />
      <span>{children}</span>
    </li>
  );
}

function save(name: string, text: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "application/x-subrip" }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** Everything YouTube asks for besides the video: chapters, subtitles, and a check before uploading. */
export function YouTubeDialog({ onClose }: { onClose: () => void }) {
  const name = useEditor((state) => state.project.name);
  const scenes = useEditor((state) => state.project.scenes);
  const formatId = useEditor((state) => state.formatId);
  const updateScene = useEditor((state) => state.updateScene);
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);

  const seconds = Math.round(totalFrames(scenes) / FPS);
  const { width, height } = getFormat(formatId);
  const isWide = width > height;
  const isShort = !isWide && seconds <= MAX_SHORT_SECONDS;
  const chapters = buildChapters(scenes);
  const problems = chapterProblems(chapters, scenes);
  const last = scenes[scenes.length - 1];
  const lastSeconds = Math.round(sceneFrames(last) / FPS);
  const hasEndScreen = last.type === "end-screen";
  const hasCaptions = scenes.some(({ caption }) => caption.trim());

  return (
    <Dialog title="Get ready for YouTube" onClose={onClose} className="max-w-2xl">
      <ul className="space-y-2 text-sm">
        <CheckRow good={isWide || isShort}>
          {isWide
            ? "Landscape 16:9, the size for a normal YouTube video."
            : isShort
              ? "This size and length become a YouTube Short. For a normal video, choose Landscape 16:9 above the video."
              : "Too long for a Short, which can last 3 minutes. For a normal video, choose Landscape 16:9 above the video."}
        </CheckRow>
        {isWide && (
          <CheckRow good={hasEndScreen && lastSeconds >= END_SCREEN.min && seconds >= END_SCREEN.video}>
            {!hasEndScreen
              ? "No end screen. Give the last scene the look “YouTube end screen” to leave room for your next video."
              : seconds < END_SCREEN.video
                ? `YouTube adds an end screen only to videos of at least ${END_SCREEN.video} seconds.`
                : lastSeconds < END_SCREEN.min
                  ? `The end screen lasts ${lastSeconds} seconds. YouTube needs at least ${END_SCREEN.min}: add time under “Stay on screen after the voice”.`
                  : `The end screen lasts ${lastSeconds} seconds. In YouTube, set yours to the last ${Math.min(lastSeconds, END_SCREEN.max)}.`}
          </CheckRow>
        )}
        <CheckRow good={name.trim().length <= 100}>
          {name.trim().length <= 100
            ? "The video's name fits in a YouTube title."
            : `The video's name has ${name.trim().length} letters. A YouTube title can have 100.`}
        </CheckRow>
      </ul>

      <h3 className="mt-6 font-bold">Chapters</h3>
      <p className="mt-1 text-sm text-muted">
        Name the scenes where a new part begins, and leave the others empty. Paste the list into the description of your
        video.
      </p>
      <ol className="mt-3 max-h-64 space-y-1.5 overflow-y-auto rounded-xl border border-border p-2">
        {buildTimeline(scenes).map(({ scene, from }, index) => (
          <li key={scene.id} className="flex items-center gap-3">
            <span className="w-14 flex-none text-right text-sm text-muted tabular-nums">
              {chapterTime(Math.floor(from / FPS))}
            </span>
            <input
              aria-label={`Chapter at scene ${index + 1}`}
              dir="auto"
              value={scene.chapter}
              maxLength={100}
              placeholder={suggestTitle(scene) || `Scene ${index + 1}`}
              onChange={(event) => {
                setCopied(null);
                updateScene(scene.id, { chapter: event.target.value });
              }}
              className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm"
            />
          </li>
        ))}
      </ol>
      {problems.length > 0 && (
        <ul role="status" className="mt-3 space-y-1 rounded-lg bg-accent-soft p-3 text-sm">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}
      <Button
        className="mt-3"
        disabled={chapters.length === 0}
        onClick={() =>
          void navigator.clipboard.writeText(chaptersText(chapters)).then(
            () => setCopied("yes"),
            () => setCopied("failed"),
          )
        }
      >
        <Copy aria-hidden className="size-4" />
        Copy chapters
      </Button>
      <span role="status" className="ml-3 text-sm text-muted">
        {copied === "yes" && "Copied"}
        {copied === "failed" && "The browser didn't allow copying"}
      </span>

      <h3 className="mt-6 font-bold">Subtitles</h3>
      <p className="mt-1 text-sm text-muted">
        A file with your captions and their times. YouTube uses it for search and for translating to other languages.
      </p>
      <Button
        className="mt-3"
        disabled={!hasCaptions}
        onClick={() => save(`${name.trim().replace(/[\\/:*?"<>|]+/g, "") || "video"}.srt`, subtitlesFile(scenes))}
      >
        <Download aria-hidden className="size-4" />
        Download subtitles
      </Button>
    </Dialog>
  );
}
