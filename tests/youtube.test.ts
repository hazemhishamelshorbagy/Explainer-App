import { describe, expect, it } from "vitest";
import { createProject, createScene, projectSchema } from "@/core/project";
import { estimateSecondsLeft, renderRequestSchema } from "@/core/render-job";
import { createMusicVolume } from "@/core/sounds";
import { TEMPLATES } from "@/core/templates";
import { FPS, sceneFrames, spokenFrames, totalFrames } from "@/core/timeline";
import { buildChapters, chapterProblems, chaptersText, chapterTime, END_SCREEN, subtitlesFile } from "@/core/youtube";

const clip = { file: "a.wav", durationMs: 1600, provider: "microphone", text: null }; // two seconds with its tail
const scene = (seconds: number, chapter = "", narration = "") => createScene("title", { seconds, chapter, narration });

describe("chapters", () => {
  it("starts one at every named scene", () => {
    const scenes = [scene(12, "One"), scene(5), scene(8, "Two"), scene(60, "Three")];
    expect(chaptersText(buildChapters(scenes))).toBe("0:00 One\n0:17 Two\n0:25 Three");
  });

  it("adds the first chapter YouTube needs, in the video's language", () => {
    expect(buildChapters([scene(12), scene(12, "Two")])[0]).toEqual({ start: 0, title: "Intro" });
    expect(buildChapters([scene(12, "", "تخيل كده"), scene(12, "الخلاصة")])[0].title).toBe("المقدمة");
    expect(buildChapters([scene(12)])).toEqual([]);
  });

  it("writes times past an hour the way YouTube reads them", () => {
    expect([0, 65, 3723].map(chapterTime)).toEqual(["0:00", "1:05", "1:02:03"]);
  });

  it("explains what YouTube would refuse", () => {
    const short = [scene(4, "One"), scene(30, "Two")];
    expect(chapterProblems(buildChapters(short), short)).toHaveLength(2);
    const good = [scene(10, "One"), scene(10, "Two"), scene(10, "Three")];
    expect(chapterProblems(buildChapters(good), good)).toEqual([]);
  });
});

describe("staying on screen after the voice", () => {
  const talking = createScene("title", { clip, caption: "Hello there.", pause: 3 });

  it("makes the scene longer, but not its caption", () => {
    expect(spokenFrames(talking)).toBe(2 * FPS);
    expect(sceneFrames(talking)).toBe(5 * FPS);
    expect(subtitlesFile([talking, talking])).toBe(
      "1\n00:00:00,000 --> 00:00:02,000\nHello there.\n\n2\n00:00:05,000 --> 00:00:07,000\nHello there.\n",
    );
  });

  it("counts only once there is a voice", () => {
    expect(sceneFrames(createScene("title", { seconds: 4, pause: 3 }))).toBe(4 * FPS);
  });

  it("lets the music come back up", () => {
    const volume = createMusicVolume([talking, scene(20)], 1);
    expect(volume(FPS)).toBeLessThan(volume(4.5 * FPS));
  });
});

describe("the YouTube lesson", () => {
  const [english, arabic] = ["youtube-lesson", "youtube-lesson-ar"].map((id) =>
    TEMPLATES.find((template) => template.id === id)!,
  );

  it.each([english, arabic])("$id opens in landscape, with chapters and an end screen", (template) => {
    const scenes = template.createScenes();
    const project = createProject("n", scenes, null, template.formatId);
    expect(projectSchema.parse(project).formatId).toBe("landscape-16x9");
    const chapters = buildChapters(scenes);
    expect(chapters).toHaveLength(5);
    expect(chapterProblems(chapters, scenes)).toEqual([]);
    expect(scenes.at(-1)!.type).toBe("end-screen");
    expect(sceneFrames({ ...scenes.at(-1)!, clip })).toBeGreaterThan(END_SCREEN.min * FPS);
    expect(totalFrames(scenes)).toBeGreaterThan(END_SCREEN.video * FPS);
  });

  it("comes with an introduction whose chapters YouTube accepts", () => {
    const intro = TEMPLATES.find(({ id }) => id === "youtube-intro")!;
    const scenes = intro.createScenes();
    expect(intro.formatId).toBe("landscape-16x9");
    expect(chapterProblems(buildChapters(scenes), scenes)).toEqual([]);
    expect(scenes.at(-1)).toMatchObject({ type: "end-screen", pause: 7 });
  });

  it("has the same scenes in both languages", () => {
    const types = (template: typeof english) => template.createScenes().map(({ type }) => type);
    expect(types(arabic)).toEqual(types(english));
  });
});

describe("saved videos and renders", () => {
  it("opens videos saved before YouTube support", () => {
    const { formatId, ...old } = createProject("old", [createScene("title")]);
    const { pause, chapter, ...oldScene } = old.scenes[0];
    expect([formatId, pause, chapter]).toEqual(["portrait-4x5", 0, ""]);
    const opened = projectSchema.parse({ ...old, scenes: [oldScene] });
    expect(opened).toMatchObject({ formatId: "portrait-4x5", scenes: [{ pause: 0, chapter: "" }] });
  });

  it("accepts videos or one picture", () => {
    expect(renderRequestSchema.safeParse({ formatIds: ["landscape-16x9"] }).success).toBe(true);
    expect(renderRequestSchema.safeParse({ picture: { formatId: "landscape-16x9", frame: 90 } }).success).toBe(true);
    expect(renderRequestSchema.safeParse({ picture: { formatId: "landscape-16x9", frame: -1 } }).success).toBe(false);
  });

  it("guesses the time left once there is enough to go on", () => {
    expect(estimateSecondsLeft(0.01, 60)).toBeNull();
    expect(estimateSecondsLeft(0.25, 60)).toBe(180);
  });
});
