import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  BROWS,
  createProject,
  createScene,
  DEFAULT_PRESENTER,
  FACES,
  FACIAL_HAIR,
  HAIR_STYLES,
  NOSES,
  OUTFITS,
  presenterSchema,
  projectSchema,
} from "@/core/project";
import { readMouths } from "@/core/speech";
import { encodeWav, readWav } from "@/core/wav";
import { Character } from "@/video/character";

const RATE = 24000;
const tone = (hertz: number, seconds: number, volume: number) =>
  Array.from({ length: RATE * seconds }, (_, i) => Math.sin((i / RATE) * 2 * Math.PI * hertz) * volume);
const mouths = (...parts: number[][]) => readMouths(encodeWav(new Float32Array(parts.flat()), RATE));

describe("mouth shapes", () => {
  it("has one per video frame, open while there is a voice and closed after it", () => {
    const shapes = mouths(tone(300, 1, 0.5), tone(300, 1, 0));
    expect(shapes).toHaveLength(60);
    expect(shapes[15].open).toBeGreaterThan(0.6);
    expect(shapes[45].open).toBeLessThan(0.02);
  });

  it("opens for a quiet microphone too, but not for background noise", () => {
    expect(mouths(tone(300, 1, 0.05))[15].open).toBeGreaterThan(0.6);
    expect(mouths(tone(300, 1, 0.005))[15].open).toBe(0);
  });

  it("is wider and less open for sharp sounds", () => {
    const [deep, sharp] = [mouths(tone(250, 1, 0.5))[15], mouths(tone(4000, 1, 0.5))[15]];
    expect(sharp.wide).toBeGreaterThan(deep.wide);
    expect(sharp.open).toBeLessThan(deep.open);
  });

  it("stays closed for a file it can't read", () => {
    expect(readMouths(new ArrayBuffer(10))).toEqual([]);
    expect(readMouths(new ArrayBuffer(100))).toEqual([]);
  });
});

it("reads back the samples it wrote", () => {
  const audio = readWav(encodeWav(new Float32Array([0, 0.5, -0.5]), RATE))!;
  expect(audio.sampleRate).toBe(RATE);
  expect([...audio.samples].map((value) => Math.round(value * 100) / 100)).toEqual([0, 0.5, -0.5]);
});

describe("presenter", () => {
  it("is off in older projects, and ready to show in all their scenes", () => {
    const project = createProject("Old", [createScene("title")]) as Record<string, unknown>;
    delete project.presenter;
    delete (project.scenes as Record<string, unknown>[])[0].showPresenter;
    const opened = projectSchema.parse(project);
    expect(opened.presenter).toBeNull();
    expect(opened.scenes[0].showPresenter).toBe(true);
  });

  it("draws every choice differently", () => {
    const draw = (part: object) =>
      renderToStaticMarkup(<Character presenter={{ ...DEFAULT_PRESENTER, ...part }} background="#fff" ring="#000" />);
    const choices = {
      hair: HAIR_STYLES,
      facialHair: FACIAL_HAIR,
      face: FACES,
      brows: BROWS,
      nose: NOSES,
      outfit: OUTFITS,
    };
    for (const [name, options] of Object.entries(choices))
      expect(new Set(options.map((option) => draw({ [name]: option }))).size, name).toBe(options.length);
  });

  it("still opens one saved before faces and clothes could be chosen", () => {
    const old = { ...DEFAULT_PRESENTER } as Record<string, unknown>;
    for (const name of ["face", "brows", "nose", "outfit", "jacket"]) delete old[name];
    expect(presenterSchema.parse(old)).toEqual(DEFAULT_PRESENTER);
  });
});
