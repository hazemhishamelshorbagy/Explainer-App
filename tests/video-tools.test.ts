import { pickMotion } from "@/video/transition";
import { access } from "node:fs/promises";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createScene, projectSchema, soundFileSchema } from "@/core/project";
import { BUILTIN_SOUNDS, createMusicVolume, FREE_MUSIC } from "@/core/sounds";
import { wavDurationMs } from "@/core/wav";
import { countText, motionAt, revealText } from "@/scene-kit/motion";
import { getPalette, THEMES } from "@/scene-kit/theme";
import { detectSound } from "@/server/sounds";
import { PLACES, SCENERY } from "@/video/city/map";
import { readFile } from "node:fs/promises";

describe("projects saved before these tools existed", () => {
  it("still open, looking the same", () => {
    const old = {
      version: 1,
      id: "old",
      name: "Old",
      createdAt: "",
      updatedAt: "",
      scenes: [
        {
          id: "a",
          type: "city",
          narration: "",
          caption: "",
          values: {},
          seconds: 5,
          clip: null,
          styles: { headline: { x: 1, y: 2, scale: 1, color: null } },
          layers: [{ id: "t", kind: "text", text: "Hi" }],
        },
      ],
    };
    const project = projectSchema.parse(old);
    expect(project).toMatchObject({ theme: "fresh", music: null });
    expect(project.scenes[0]).toMatchObject({ transition: "cut", background: null, sounds: [], objects: [] });
    expect(project.scenes[0].styles.headline).toMatchObject({
      rotate: 0,
      opacity: 1,
      enter: null,
      exit: "none",
      hidden: false,
    });
  });
});

describe("music", () => {
  const clip = { file: "a.wav", durationMs: 4600, provider: "microphone", text: null }; // 150 frames
  const scenes = [
    createScene("title", { seconds: 5 }),
    createScene("title", { clip }),
    createScene("title", { seconds: 5 }),
  ];
  const volume = createMusicVolume(scenes, 0.4);

  it("gets quieter under a voice and comes back", () => {
    expect(volume(60)).toBeCloseTo(0.4);
    expect(volume(225)).toBeCloseTo(0.14);
    expect(volume(340)).toBeCloseTo(0.4);
  });
  it("is silent on the last frame", () => {
    expect(volume(449)).toBe(0);
  });
});

describe("built-in sounds", () => {
  it.each(BUILTIN_SOUNDS)("$name exists and has the listed length", async ({ file, durationMs }) => {
    const target = path.join(process.cwd(), "assets", "sounds", file);
    await access(target);
    const bytes = await readFile(target);
    expect(wavDurationMs(new Uint8Array(bytes).buffer)).toBeCloseTo(durationMs, -1);
  });
});

describe("free music", () => {
  const folder = path.join(process.cwd(), "assets", "music");
  it.each(FREE_MUSIC)(
    "$name is a real MP3 with its license written down",
    async ({ file, name, artist, durationMs }) => {
      expect(soundFileSchema.safeParse(file).success).toBe(true);
      const bytes = await readFile(path.join(folder, file));
      expect(detectSound(bytes)).toBe("mp3");
      // Saved at 128 kbit/s, which is 16 bytes per millisecond.
      expect(Math.abs(bytes.length / 16 / durationMs - 1)).toBeLessThan(0.02);
      const credits = await readFile(path.join(folder, "CREDITS.md"), "utf8");
      expect(credits).toContain(`| \`${file}\` | ${name} | ${artist} | https://`);
    },
  );
});

describe("sound uploads", () => {
  const bytes = (text: string) => new TextEncoder().encode(text);
  it("are recognized by content", () => {
    expect(detectSound(bytes("RIFF0000WAVE"))).toBe("wav");
    expect(detectSound(bytes("ID3aaaaaaaaa"))).toBe("mp3");
    expect(detectSound(new Uint8Array([0xff, 0xfb, 0x90, 0]))).toBe("mp3");
    expect(detectSound(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBeNull(); // a JPG
    expect(detectSound(bytes("<html></html>"))).toBeNull();
  });
});

describe("typewriter", () => {
  it("keeps every letter in place, including Arabic", () => {
    expect(countText(["ab", "مرحبا"])).toBe(7);
    const html = renderToStaticMarkup(revealText("مرحبا", 2));
    expect(html).toBe('مر<span style="color:transparent">حبا</span>');
  });
});

describe("motion", () => {
  it.each(["none", "fade", "rise", "slide", "pop", "type"] as const)("%s ends at rest", (kind) => {
    const { opacity, scale, x, y } = motionAt(kind, 1);
    expect([opacity, scale, Math.abs(x), Math.abs(y)]).toEqual([1, 1, 0, 0]);
  });
});

describe("themes and city", () => {
  it("every theme color is a plain hex color, which 3D needs", () => {
    for (const id of Object.keys(THEMES))
      for (const color of Object.values(getPalette(id))) expect(color).toMatch(/^#[0-9a-f]{6}$/);
  });
  it("scenery ids are unique and don't clash with places", () => {
    const ids = [...SCENERY.map(({ id }) => id), ...Object.keys(PLACES)];
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("how scenes come in", () => {
  const scene = (type: string, narration = "Hi") => createScene(type, { narration });

  it("keeps the city still, and moves other scenes together the way the text is read", () => {
    expect(pickMotion(scene("city"), undefined)).toBe("cut");
    expect(pickMotion(scene("city"), scene("city"))).toBe("fade");
    expect(pickMotion(scene("title"), scene("city"))).toBe("push");
    expect(pickMotion(scene("title", "تابعنا"), scene("city"))).toBe("push-back");
    expect(pickMotion({ ...scene("title"), transition: "wipe" }, scene("city"))).toBe("wipe");
  });
});
