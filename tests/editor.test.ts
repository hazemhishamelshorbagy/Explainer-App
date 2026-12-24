import { describe, expect, it } from "vitest";
import { createHistory } from "@/components/editor/history";
import { createScene, type Project } from "@/core/project";
import { projectToScreen, screenToGround, type CameraView } from "@/video/city/camera";

const project = (name: string): Project => ({ version: 1, id: "p", name, createdAt: "", updatedAt: "", scenes: [createScene("title")] });

describe("undo history", () => {
  const [a, b, c, d] = ["a", "b", "c", "d"].map(project);

  it("steps back and forward", () => {
    const history = createHistory();
    history.record(a, null);
    history.record(b, null);
    expect(history.undo(c)).toBe(b);
    expect(history.undo(b)).toBe(a);
    expect(history.undo(a)).toBeNull();
    expect(history.redo(a)).toBe(b);
    expect(history.redo(b)).toBe(c);
    expect(history.state()).toEqual({ canUndo: true, canRedo: false });
  });

  it("merges quick changes to the same thing only", () => {
    const history = createHistory();
    history.record(a, "title", 0);
    history.record(b, "title", 500);
    history.record(c, "caption", 600);
    expect(history.undo(d)).toBe(c);
    expect(history.undo(c)).toBe(a);
  });

  it("drops redo after a new change", () => {
    const history = createHistory();
    history.record(a, null);
    history.undo(b);
    history.record(a, null);
    expect(history.redo(c)).toBeNull();
  });
});

describe("dragging 3D objects", () => {
  it.each([0.5, Math.PI / 4, 1.1])("keeps the object under the pointer (azimuth %f)", (azimuth) => {
    const view: CameraView = { target: [2, 3], targetHeight: 2, zoom: 50, azimuth, width: 1080, height: 1350, center: { x: 500, y: 700 } };
    const before = projectToScreen(view, [4, 0, -5]);
    const [x, z] = screenToGround(120, -75, view);
    const after = projectToScreen(view, [4 + x, 0, -5 + z]);
    expect(after.x - before.x).toBeCloseTo(120, 3);
    expect(after.y - before.y).toBeCloseTo(-75, 3);
  });
});
