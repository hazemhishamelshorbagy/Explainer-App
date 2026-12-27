import { describe, expect, it } from "vitest";
import { DEFAULT_PRESENTER, presenterSchema } from "@/core/project";
import { guessRig } from "@/video/puppet";

describe("a picture as the presenter", () => {
  it("starts with a face in a believable order, in any size", () => {
    for (const [width, height] of [
      [1024, 1024],
      [600, 900],
    ]) {
      const { mouth, eyes, chin } = guessRig(width, height);
      expect(eyes[0].x).toBeLessThan(mouth.x);
      expect(eyes[1].x).toBeGreaterThan(mouth.x);
      expect(eyes[0].y).toBeLessThan(mouth.y);
      expect(chin).toBeGreaterThan(mouth.y + mouth.curve);
      expect(chin).toBeLessThan(height);
    }
  });

  it("can be saved, but only with a file from the image library", () => {
    const save = (file: string) =>
      presenterSchema.safeParse({ ...DEFAULT_PRESENTER, picture: { file, rig: guessRig(1024, 1024) } }).success;
    expect(save("me-1a2b3c4d.png")).toBe(true);
    expect(save("../account.json")).toBe(false);
    expect(save("https://example.com/me.png")).toBe(false);
  });
});
