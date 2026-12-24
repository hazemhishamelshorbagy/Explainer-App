import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { detectLanguage } from "@/core/cloned-voice";
import { createDiskStorage } from "@/server/storage";

let folder: string;
const disk = vi.hoisted(() => ({ storage: null as unknown }));
vi.mock("@/server/storage", async (load) => {
  const original = await load<typeof import("@/server/storage")>();
  return {
    ...original,
    get storage() {
      return disk.storage;
    },
  };
});
const { VoiceEngine } = await import("@/server/voice-engine");

/** Speaks the engine's language. The text decides how it behaves. */
const fakeEngine = `
const { writeFileSync } = require("node:fs");
require("node:readline").createInterface({ input: process.stdin }).on("line", (line) => {
  const { id, text, output } = JSON.parse(line);
  const send = (message) => console.log(JSON.stringify({ id, ...message }));
  send({ type: "progress", done: 0, total: 2 });
  if (text === "crash") process.exit(1);
  if (text === "hang") return;
  if (text === "fail") return send({ type: "error", message: "Out of memory" });
  writeFileSync(output, "audio of " + text);
  send({ type: "done" });
});`;

let engine: InstanceType<typeof VoiceEngine>;
beforeAll(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "voice-"));
  await writeFile(path.join(folder, "fake.cjs"), fakeEngine);
  const storage = createDiskStorage(folder);
  await storage.saveVoiceSample("en", new Uint8Array([1]));
  disk.storage = storage;
});
afterEach(() => engine.stop());
afterAll(() => rm(folder, { recursive: true, force: true }));

const create = () =>
  (engine = new VoiceEngine(() => ({ command: process.execPath, args: [path.join(folder, "fake.cjs")] })));
const finished = (id: string) => vi.waitFor(() => expect(engine.get(id)?.status).not.toBe("working"), 5000);

describe("voice engine", () => {
  it("returns the audio, Arabic text included, and leaves no file behind", async () => {
    const { id } = create().speak("أهلا API", "ar");
    await finished(id);
    expect(engine.get(id)).toMatchObject({ status: "done", error: null });
    expect(engine.audio(id)?.toString()).toBe("audio of أهلا API");
    await vi.waitFor(async () =>
      expect((await readdir(path.join(folder, "voice"))).filter((f) => f.startsWith("speech"))).toEqual([]),
    );
  });

  it("passes on the engine's error and keeps working", async () => {
    const failed = create().speak("fail", "en");
    const next = engine.speak("next", "en");
    await finished(next.id);
    expect(engine.get(failed.id)).toMatchObject({ status: "failed", error: "Out of memory" });
    expect(engine.get(next.id)?.status).toBe("done");
  });

  it("survives a crash and starts again", async () => {
    const crashed = create().speak("crash", "en");
    await finished(crashed.id);
    expect(engine.get(crashed.id)?.status).toBe("failed");
    const next = engine.speak("again", "en");
    await finished(next.id);
    expect(engine.get(next.id)?.status).toBe("done");
  });

  it("cancels, then takes new work", async () => {
    const { id } = create().speak("hang", "en");
    await vi.waitFor(() => expect(engine.get(id)?.total).toBe(2));
    expect(engine.cancel(id)?.status).toBe("cancelled");
    const next = engine.speak("next", "en");
    await finished(next.id);
    expect(engine.get(next.id)?.status).toBe("done");
    expect(engine.get(id)?.status).toBe("cancelled");
  });

  it("cancelling one language leaves the other alone", async () => {
    const arabic = create().speak("hang", "ar");
    const english = engine.speak("hang", "en");
    await vi.waitFor(() => expect([arabic, english].map(({ id }) => engine.get(id)?.total)).toEqual([2, 2]));
    engine.cancel(arabic.id);
    expect(engine.get(arabic.id)?.status).toBe("cancelled");
    expect(engine.get(english.id)?.status).toBe("working");
  });

  it("counts an unfinished setup as not installed", async () => {
    engine = new VoiceEngine(() => ({ command: process.execPath, args: [], lastFile: path.join(folder, "missing") }));
    expect(await engine.isInstalled("ar")).toBe(false);
  });

  it("reports an engine that can't start", async () => {
    engine = new VoiceEngine(() => ({ command: path.join(folder, "missing"), args: [] }));
    expect(await engine.isInstalled("en")).toBe(false);
    const { id } = engine.speak("hi", "en");
    await finished(id);
    expect(engine.get(id)?.status).toBe("failed");
  });
});

it("treats technical Arabic as Arabic", () => {
  expect(detectLanguage("الـ API بيكلم الـ server")).toBe("ar");
  expect(detectLanguage("The API talks to the server")).toBe("en");
});
