import { describe, expect, it, vi } from "vitest";
import { describeItem } from "@/components/editor/items";
import { createEditorStore } from "@/components/editor/store";
import { createProject, createScene, isVoiceOld, projectSchema, type Scene } from "@/core/project";

vi.mock("@/scene-kit/registry", () => ({ getSceneDefinition: () => undefined }));

const clip = { file: `${crypto.randomUUID()}.wav`, durationMs: 2000, provider: "cloned-voice", text: "البنك وافق" };
const spoken = (change: Partial<Scene> = {}): Scene => ({
  ...createScene("title"),
  narration: "البنك وافق",
  caption: "البنك وافق",
  clip,
  ...change,
});

describe("a voice made before the script changed", () => {
  it("is old only while the words differ", () => {
    expect(isVoiceOld(spoken())).toBe(false);
    expect(isVoiceOld(spoken({ narration: "البنك وافق " }))).toBe(false);
    expect(isVoiceOld(spoken({ narration: "البنك وافق على الدفع" }))).toBe(true);
    expect(isVoiceOld(spoken({ clip: null }))).toBe(false);
  });

  it("is noticed on clips saved before the app kept their words", () => {
    const older = { file: clip.file, durationMs: clip.durationMs, provider: clip.provider };
    const saved = createProject("Old", [spoken()]);
    const project = projectSchema.parse({ ...saved, scenes: [{ ...saved.scenes[0], clip: older }] });
    const store = createEditorStore(project);
    const scene = () => store.getState().project.scenes[0];
    expect(isVoiceOld(scene())).toBe(false);
    store.getState().updateScene(scene().id, { narration: "كلام جديد" });
    store.getState().updateScene(scene().id, { narration: "كلام جديد خالص" });
    expect(scene().clip?.text).toBe("البنك وافق");
    expect(isVoiceOld(scene())).toBe(true);
  });
});

describe("editing the caption on the video", () => {
  it("changes the script while both are the same", () => {
    expect(describeItem(spoken(), "@caption")?.write("جديد")).toEqual({ caption: "جديد", narration: "جديد" });
  });
  it("leaves the script alone when the caption is different or deleted", () => {
    expect(describeItem(spoken({ caption: "قصير" }), "@caption")?.write("جديد")).toEqual({ caption: "جديد" });
    expect(describeItem(spoken(), "@caption")?.write("")).toEqual({ caption: "" });
  });
});
