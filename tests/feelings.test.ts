import { describe, expect, it } from "vitest";
import { FEELINGS, findStresses, readFeeling, timeFeelings } from "@/core/feelings";
import { createScene, sceneSchema } from "@/core/project";
import { act, RESTING, type Expression } from "@/video/acting";
import { bend, guessRig } from "@/video/puppet";

describe("feelings", () => {
  it("are read from each sentence, in both languages", () => {
    expect(readFeeling("Can the shop see that number?")).toBe("curious");
    expect(readFeeling("ليه الدفع وقف؟")).toBe("curious");
    expect(readFeeling("It's no use to a thief.")).toBe("worried");
    expect(readFeeling("The bank says yes.")).toBe("happy");
    expect(readFeeling("Your card goes to the bank.")).toBe("calm");
  });

  it("change with the sentences, unless one was chosen", () => {
    const text = "You tap Pay. What happens next?";
    expect(timeFeelings(text, 100, "auto")).toEqual([
      { from: 0, feeling: "calm" },
      { from: 42, feeling: "curious" },
    ]);
    expect(timeFeelings(text, 100, "happy").every(({ feeling }) => feeling === "happy")).toBe(true);
    expect(timeFeelings("", 100, "auto")).toEqual([{ from: 0, feeling: "calm" }]);
  });

  it("are automatic in scenes saved before they existed", () => {
    const old = { ...createScene("title") } as Record<string, unknown>;
    delete old.feeling;
    expect(sceneSchema.parse(old).feeling).toBe("auto");
    // An editor that stayed open during an update still holds such a scene.
    expect(timeFeelings("Why?", 100, old.feeling as undefined)).toEqual([{ from: 0, feeling: "curious" }]);
  });
});

it("finds the strong words, and none in silence", () => {
  const voice = Array.from({ length: 120 }, (_, i) => (Math.abs(i - 30) < 5 || Math.abs(i - 90) < 5 ? 0.9 : 0.1));
  const [first, second, ...others] = findStresses(voice);
  expect(Math.abs(first - 30)).toBeLessThan(5);
  expect(Math.abs(second - 90)).toBeLessThan(5);
  expect(others).toEqual([]);
  expect(findStresses(Array(60).fill(0))).toEqual([]);
});

describe("the face", () => {
  const actAt = (frame: number, feeling: (typeof FEELINGS)[number]) =>
    act({ frame, at: frame, beats: [{ from: 0, feeling }], stresses: [30, 60], energy: 0.4 });

  it("looks different for every feeling, and the same in every render", () => {
    const faces = FEELINGS.map((feeling) => JSON.stringify(actAt(40, feeling)));
    expect(new Set(faces).size).toBe(FEELINGS.length);
    expect(JSON.stringify(actAt(40, "calm"))).toBe(faces[0]);
  });

  it("never jumps from one frame to the next", () => {
    for (let frame = 1; frame < 600; frame++) {
      const [before, after] = [actAt(frame - 1, "excited"), actAt(frame, "excited")];
      for (const part of ["brows", "smile", "nod", "turn", "innerBrows"] as const)
        expect(Math.abs(after[part] - before[part]), `${part} at ${frame}`).toBeLessThan(0.35);
      expect(Math.abs(after.tilt - before.tilt), `tilt at ${frame}`).toBeLessThan(1.5);
    }
  });

  it("keeps the pupils round in every feeling", () => {
    const rig = guessRig(1024, 1024);
    const eye = rig.eyes[0];
    const radius = eye.width * 0.2;
    // Only the eyes and eyebrows: turning the head may narrow the whole face a little.
    for (const feeling of FEELINGS)
      for (const lookX of [-0.7, 0, 0.7]) {
        const face = { ...actAt(40, feeling), turn: 0, nod: 0, lookX };
        const at = (dx: number, dy: number) =>
          bend(rig, { ...face, wide: 0.5 }, { x: eye.x + eye.width * 0.1 + dx, y: eye.y + dy });
        const width = at(radius, 0).x - at(-radius, 0).x;
        const height = at(0, radius).y - at(0, -radius).y;
        expect(Math.abs(width / height - 1), `${feeling}, looking ${lookX}`).toBeLessThan(0.08);
      }
  });

  it("never folds the picture over itself, however strong the expression", () => {
    const rig = guessRig(1024, 1024);
    const parts = ["brows", "oneBrow", "innerBrows", "smile", "eyes", "lookX", "lookY", "turn", "nod"] as const;
    const extremes = Array.from({ length: 2 ** parts.length }, (_, bits) =>
      parts.reduce<Expression>((face, part, i) => ({ ...face, [part]: (bits >> i) & 1 ? 1 : -1 }), RESTING),
    );
    let folds = 0;
    for (const face of extremes)
      for (let x = 310; x < 710; x += 16)
        for (let y = 230; y < 690; y += 8) {
          const [here, right, below] = [
            [x, y],
            [x + 4, y],
            [x, y + 4],
          ].map(([x, y]) => bend(rig, { ...face, wide: 1 }, { x, y }));
          if (right.x <= here.x || below.y <= here.y) folds++;
        }
    expect(folds).toBe(0);
  });
});
