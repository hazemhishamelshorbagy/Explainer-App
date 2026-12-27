import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { describeItem } from "@/components/editor/items";
import { createEditorStore } from "@/components/editor/store";
import { FORMATS } from "@/core/formats";
import { CORNERS, createProject, createScene, DEFAULT_PRESENTER } from "@/core/project";
import { measureStage } from "@/scene-kit/stage";
import { placePresenter, PRESENTER_ITEM } from "@/video/presenter-place";

// The list of looks is built by the bundler, which tests don't have.
vi.mock("@/scene-kit/registry", () => ({ getSceneDefinition: () => undefined }));

const at = (x: number, y: number, scale = 1) => ({ x, y, scale });

describe.each(FORMATS)("the presenter in $label", (format) => {
  const stage = measureStage(format);
  const { content, width, height } = stage;

  it("stands in its corner until it is moved", () => {
    const place = placePresenter(stage, { corner: "bottom-right", size: 1 });
    expect(place.left + place.width).toBeCloseTo(content.left + content.width);
    expect(place.top + place.height).toBeCloseTo(content.top + content.height);
    expect([place.x, place.y].map((value) => Math.abs(value))).toEqual([expect.closeTo(0), expect.closeTo(0)]);
  });

  it("is in the middle halfway to the opposite corner", () => {
    const place = placePresenter(stage, { corner: "bottom-right", size: 1 }, at(-0.5, -0.5));
    expect(place.left + place.width / 2).toBeCloseTo(content.left + content.width / 2);
    expect(place.top + place.height / 2).toBeCloseTo(content.top + content.height / 2);
  });

  it("always stays inside the video, from any corner", () => {
    for (const corner of CORNERS)
      for (const x of [-9, 9])
        for (const y of [-9, 9])
          for (const scale of [0.5, 1, 2]) {
            const place = placePresenter(stage, { corner, size: 1 }, at(x, y, scale));
            expect(place.left).toBeGreaterThanOrEqual(-0.001);
            expect(place.top).toBeGreaterThanOrEqual(-0.001);
            expect(place.left + place.width).toBeLessThanOrEqual(width + 0.001);
            expect(place.top + place.height).toBeLessThanOrEqual(height + 0.001);
            // Dragging starts from the place it really has.
            const again = placePresenter(stage, { corner, size: 1 }, at(place.x, place.y, scale));
            expect(again.left).toBeCloseTo(place.left);
            expect(again.top).toBeCloseTo(place.top);
          }
  });
});

describe("editing the presenter's place", () => {
  beforeEach(() => void vi.useFakeTimers()); // so nothing is saved
  afterEach(() => void vi.useRealTimers());
  const open = () => {
    const project = createProject("Test", [createScene("title"), createScene("title"), createScene("title")]);
    return createEditorStore({ ...project, presenter: DEFAULT_PRESENTER });
  };
  const styles = (store: ReturnType<typeof open>) =>
    store.getState().project.scenes.map((scene) => scene.styles[PRESENTER_ITEM]);

  it("moves it in one scene only, then in all of them on request", () => {
    const store = open();
    const second = store.getState().project.scenes[1].id;
    store.getState().styleItem(second, PRESENTER_ITEM, { x: -0.4, scale: 1.5 });
    expect(styles(store).map((style) => style?.x)).toEqual([undefined, -0.4, undefined]);
    store.getState().placePresenterEverywhere(second);
    expect(styles(store)).toMatchObject(Array(3).fill({ x: -0.4, scale: 1.5 }));
    store.getState().undo();
    expect(styles(store).map((style) => style?.x)).toEqual([undefined, -0.4, undefined]);
  });

  it("goes back to a corner in every scene, keeping its size", () => {
    const store = open();
    store.getState().styleItem(store.getState().selectedId, PRESENTER_ITEM, { x: -0.4, y: -1, scale: 1.5 });
    store.getState().setPresenterCorner("top-left");
    expect(store.getState().project.presenter?.corner).toBe("top-left");
    expect(styles(store)[0]).toMatchObject({ x: 0, y: 0, scale: 1.5 });
  });

  it("is hidden in one scene when deleted there", () => {
    const store = open();
    const { selectedId, removeItem } = store.getState();
    removeItem(selectedId, PRESENTER_ITEM);
    const [first, second] = store.getState().project.scenes;
    expect([first.showPresenter, second.showPresenter]).toEqual([false, true]);
    expect(describeItem(first, PRESENTER_ITEM)).toBeNull();
  });
});
