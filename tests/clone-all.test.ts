import { describe, expect, it, vi } from "vitest";
import { scenesToSpeak } from "@/components/editor/use-make-voices";
import { createScene, type Scene } from "@/core/project";

vi.mock("@/scene-kit/registry", () => ({ getSceneDefinition: () => undefined }));

const scene = (narration: string, voice?: { provider: string; text: string | null }): Scene => ({
  ...createScene("title"),
  narration,
  clip: voice ? { file: `${crypto.randomUUID()}.wav`, durationMs: 1000, ...voice } : null,
});

describe("Clone all", () => {
  it("speaks silent scenes and outdated cloned voices, and keeps your own recordings", () => {
    const silent = scene("Hello");
    const outdated = scene("New words", { provider: "cloned-voice", text: "Old words" });
    const scenes = [
      silent,
      scene("  "),
      scene("Same", { provider: "cloned-voice", text: "Same" }),
      outdated,
      scene("New words", { provider: "microphone", text: "Old words" }),
      scene("From before", { provider: "cloned-voice", text: null }),
    ];
    expect(scenesToSpeak(scenes)).toEqual([silent, outdated]);
  });
});
