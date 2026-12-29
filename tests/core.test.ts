import { describe, expect, it } from "vitest";
import { splitCaption, timeCaption } from "@/core/captions";
import { createScene, projectSchema } from "@/core/project";
import { TEMPLATES } from "@/core/templates";
import { buildTimeline, sceneFrames, totalFrames } from "@/core/timeline";
import { encodeWav, wavDurationMs } from "@/core/wav";
import { field, resolveValues } from "@/scene-kit/fields";
import { tokenizeLine } from "@/scene-kit/highlight";

describe("timeline", () => {
  const clip = { file: "a.wav", durationMs: 2000, provider: "microphone", text: null };

  it("uses the recording's length plus a short tail, not the typed seconds", () => {
    expect(sceneFrames({ seconds: 9, pause: 0, clip })).toBe(72);
    expect(sceneFrames({ seconds: 9, pause: 0, clip: null })).toBe(270);
  });

  it("places scenes back to back", () => {
    const scenes = [
      createScene("title", { seconds: 2 }),
      createScene("title", { clip }),
      createScene("title", { seconds: 1 }),
    ];
    expect(buildTimeline(scenes).map(({ from }) => from)).toEqual([0, 60, 132]);
    expect(totalFrames(scenes)).toBe(162);
  });
});

describe("captions", () => {
  it("breaks Arabic captions at Arabic punctuation", () => {
    expect(splitCaption("الفكرة وصلت؟ تابعنا، وهنشرحلك الفكرة الجاية")).toEqual([
      "الفكرة وصلت؟",
      "تابعنا، وهنشرحلك الفكرة الجاية",
    ]);
  });

  it("breaks at punctuation and never exceeds seven words", () => {
    expect(splitCaption("First, your request drives. It checks who you are before letting you in")).toEqual([
      "First, your request drives.",
      "It checks who you are before letting",
      "you in",
    ]);
  });

  it("covers the scene from start to end without gaps", () => {
    const chunks = timeCaption("One two three. Four five six seven eight nine ten eleven.", 100);
    let end = 0;
    for (const chunk of chunks) {
      expect(chunk.from).toBe(end);
      end = chunk.from + chunk.frames;
    }
    expect(end).toBe(100);
  });

  it("returns nothing for blank text", () => {
    expect(timeCaption("   ", 100)).toEqual([]);
  });
});

describe("wav", () => {
  it("round-trips the duration", () => {
    expect(wavDurationMs(encodeWav(new Float32Array(72_000), 48_000))).toBe(1500);
  });

  it("rejects anything that isn't one of our WAV files", () => {
    expect(wavDurationMs(new ArrayBuffer(0))).toBeNull();
    expect(wavDurationMs(new ArrayBuffer(500))).toBeNull();
    expect(wavDurationMs(encodeWav(new Float32Array(1000), 48_000).slice(0, 200))).toBeNull();
  });
});

describe("scene fields", () => {
  const fields = {
    title: field.text({ label: "Title", default: "Hi" }),
    points: field.lines({ label: "Points", default: ["a"] }),
    line: field.number({ label: "Line", min: 0, max: 10, default: 3 }),
    mood: field.select({ label: "Mood", options: { calm: "Calm", loud: "Loud" }, default: "calm" }),
  };

  it("fills gaps and wrong types with defaults", () => {
    expect(resolveValues(fields, { title: ["wrong"], line: 99, mood: "toString" })).toEqual({
      title: "Hi",
      points: ["a"],
      line: 10,
      mood: "calm",
    });
  });

  it("keeps an intentionally empty text", () => {
    expect(resolveValues(fields, { title: "" }).title).toBe("");
  });
});

describe("highlighter", () => {
  it("never loses characters", () => {
    for (const line of [`const a = "x"; // note`, "  return `t${1}`", "", "if (n !== 10_000) fn('", "# python"]) {
      expect(
        tokenizeLine(line)
          .map(({ text }) => text)
          .join(""),
      ).toBe(line);
    }
  });
});

describe("templates", () => {
  it.each(TEMPLATES)("$id produces a project that can be saved", (template) => {
    const project = { version: 1, id: "x", name: "n", createdAt: "", updatedAt: "", scenes: template.createScenes() };
    expect(projectSchema.safeParse(project).success).toBe(true);
  });

  it("ends both payment gateway videos the same way, with a place for the presenter", () => {
    const [english, arabic] = ["payment-gateway-3d", "payment-gateway-3d-ar"].map((id) =>
      TEMPLATES.find((template) => template.id === id)!.createScenes(),
    );
    expect(arabic.map(({ type }) => type)).toEqual(english.map(({ type }) => type));
    for (const scenes of [english, arabic]) {
      expect(scenes.at(-1)).toMatchObject({ type: "follow", styles: { "@presenter": { x: -0.5, y: -1 } } });
    }
    for (const { narration, values } of arabic) {
      expect(narration).toMatch(/\p{Script=Arabic}/u);
      const shown = [values.headline, values.label, values.title, values.button].filter(Boolean).join("");
      expect(shown).not.toMatch(/[a-z]/i);
    }
  });

  it("tells both introductions with the same phone screens", () => {
    const [english, arabic] = ["who-i-am", "who-i-am-ar"].map((id) =>
      TEMPLATES.find((template) => template.id === id)!.createScenes(),
    );
    expect(arabic.map(({ values }) => values.screen)).toEqual(english.map(({ values }) => values.screen));
    // On a profile page the presenter is the picture. Elsewhere it stands beside the words.
    for (const { values, styles } of [...english, ...arabic]) {
      expect(styles["@presenter"].x === -0.5).toBe(values.screen === "profile");
    }
  });

  it("keeps the 3D demo at 45 seconds", () => {
    expect(totalFrames(TEMPLATES[0].createScenes())).toBe(1350);
  });
});
