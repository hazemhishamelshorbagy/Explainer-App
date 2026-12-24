import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createScene, type Project } from "@/core/project";
import { assertLocal, fileResponse, parseRange } from "@/server/http";
import { createDiskStorage, type Storage } from "@/server/storage";

let root: string;
let storage: Storage;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "explainer-"));
  storage = createDiskStorage(root);
});
afterEach(() => rm(root, { recursive: true, force: true }));

const project = (id: string, updatedAt = "2026-01-01"): Project => ({
  version: 1,
  id,
  name: id,
  createdAt: "2026-01-01",
  updatedAt,
  scenes: [createScene("title")],
});

describe("disk storage", () => {
  it("saves, lists newest first and deletes", async () => {
    await storage.saveProject(project("old", "2026-01-01"));
    await storage.saveProject(project("new", "2026-02-01"));
    expect((await storage.listProjects()).map(({ id }) => id)).toEqual(["new", "old"]);
    await storage.deleteProject("new");
    expect(await storage.getProject("new")).toBeNull();
  });

  it("still lists other videos when one file is damaged", async () => {
    await storage.saveProject(project("good"));
    await storage.saveProject(project("bad"));
    await writeFile(path.join(root, "projects", "bad", "project.json"), "{");
    expect((await storage.listProjects()).map(({ id }) => id)).toEqual(["good"]);
  });

  it("refuses ids and file names that would leave the data folder", async () => {
    expect(await storage.getProject("../../etc")).toBeNull();
    await expect(storage.deleteProject("..")).rejects.toThrow();
    expect(() => storage.audioPath("ok", "../project.json")).toThrow();
    expect(() => storage.renderPath("ok", "../../x.mp4")).toThrow();
  });
});

describe("local-only guard", () => {
  const request = (headers: Record<string, string>) => new Request("http://localhost:3000/", { headers });

  it("allows this computer", () => {
    expect(() => assertLocal(request({ host: "localhost:3000" }))).not.toThrow();
    expect(() => assertLocal(request({ host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000" }))).not.toThrow();
  });

  it("blocks other sites and other host names", () => {
    expect(() => assertLocal(request({ host: "localhost:3000", origin: "https://evil.example" }))).toThrow();
    expect(() => assertLocal(request({ host: "localhost:3000", origin: "null" }))).toThrow();
    expect(() => assertLocal(request({ host: "evil.example:3000" }))).toThrow();
  });
});

describe("file ranges", () => {
  it("parses ranges", () => {
    expect(parseRange("bytes=0-9", 100)).toEqual({ start: 0, end: 9 });
    expect(parseRange("bytes=90-", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=-10", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=200-", 100)).toBeNull();
    expect(parseRange(null, 100)).toBeNull();
  });

  it("serves part of a file", async () => {
    const file = path.join(root, "a.txt");
    await writeFile(file, "0123456789");
    const response = await fileResponse(new Request("http://x/", { headers: { range: "bytes=2-4" } }), file, { "Content-Type": "text/plain" });
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe("bytes 2-4/10");
    expect(await response.text()).toBe("234");
  });
});
