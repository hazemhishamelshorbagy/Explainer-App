import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Accounts } from "@/server/accounts";
import { hasRendererKey, rendererKey } from "@/server/renderer-key";
import { createDiskStorage } from "@/server/storage";

const PASSWORD = "a short sentence";
let root: string;
let accounts: Accounts;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "accounts-"));
  accounts = new Accounts(createDiskStorage(root));
});
afterEach(async () => {
  vi.useRealTimers();
  await rm(root, { recursive: true, force: true });
});

describe("accounts", () => {
  it("creates one password, once", async () => {
    expect(await accounts.exists()).toBe(false);
    const results = await Promise.allSettled([accounts.create(PASSWORD), accounts.create("another password")]);
    expect(results.map(({ status }) => status)).toEqual(["fulfilled", "rejected"]);
    await expect(accounts.signIn(PASSWORD)).resolves.toBeTruthy();
    await expect(accounts.signIn("another password")).rejects.toThrow("isn't right");
  });

  it("refuses a short password", async () => {
    await expect(accounts.create("short")).rejects.toThrow("at least 8");
    expect(await accounts.exists()).toBe(false);
  });

  it("only accepts tokens it gave out, until they are signed out or expire", async () => {
    const first = await accounts.create(PASSWORD);
    const second = await accounts.signIn(PASSWORD);
    expect(await accounts.isSignedIn(undefined)).toBe(false);
    expect(await accounts.isSignedIn("made-up")).toBe(false);
    await accounts.signOut(first);
    expect(await accounts.isSignedIn(first)).toBe(false);
    expect(await accounts.isSignedIn(second)).toBe(true);
    vi.useFakeTimers({ now: Date.now() + 31 * 24 * 60 * 60 * 1000, toFake: ["Date"] });
    expect(await accounts.isSignedIn(second)).toBe(false);
  });

  it("changing the password signs out everyone else", async () => {
    const old = await accounts.create(PASSWORD);
    await expect(accounts.changePassword("wrong password", "the next one")).rejects.toThrow("isn't right");
    const current = await accounts.changePassword(PASSWORD, "the next one");
    expect(await accounts.isSignedIn(old)).toBe(false);
    expect(await accounts.isSignedIn(current)).toBe(true);
    await expect(accounts.signIn(PASSWORD)).rejects.toThrow("isn't right");
  });

  it("stops guessing after five wrong passwords, even with the right one", async () => {
    await accounts.create(PASSWORD);
    for (let i = 0; i < 5; i++) await expect(accounts.signIn(`wrong ${i}`)).rejects.toThrow("isn't right");
    await expect(accounts.signIn(PASSWORD)).rejects.toThrow("Too many");
    vi.useFakeTimers({ now: Date.now() + 61_000, toFake: ["Date"] });
    await expect(accounts.signIn(PASSWORD)).resolves.toBeTruthy();
  });

  it("stores neither the password nor the token", async () => {
    const token = await accounts.create(PASSWORD);
    const file = await readFile(path.join(root, "account.json"), "utf8");
    expect(file).not.toContain(PASSWORD);
    expect(file).not.toContain(token);
  });

  it("stays closed when the file is damaged", async () => {
    await writeFile(path.join(root, "account.json"), "{}");
    await expect(accounts.exists()).rejects.toThrow();
    await expect(accounts.create(PASSWORD)).rejects.toThrow();
  });
});

it("only knows the renderer by its key", () => {
  const request = (query: string) => new Request(`http://localhost/api/images/a.png${query}`);
  expect(hasRendererKey(request(`?key=${rendererKey}`))).toBe(true);
  expect(hasRendererKey(request("?key=guess"))).toBe(false);
  expect(hasRendererKey(request(""))).toBe(false);
});

/** A new page or route that forgets the check would be open to anyone. This finds it. */
describe("nothing is left open", async () => {
  const app = path.join(import.meta.dirname, "..", "src", "app");
  const files = (await readdir(app, { recursive: true })).map((file) => file.replaceAll("\\", "/"));
  const source = (file: string) => readFile(path.join(app, file), "utf8");

  it.each(files.filter((file) => file.endsWith("route.ts")))("%s", async (file) => {
    const handlers = (await source(file)).match(
      /^export (const|async function|function) (GET|POST|PUT|PATCH|DELETE).*$/gm,
    )!;
    expect(handlers.length).toBeGreaterThan(0);
    for (const handler of handlers) expect(handler).toMatch(/= route[<(]/);
  });

  it.each(files.filter((file) => file.endsWith("page.tsx") && file !== "login/page.tsx"))("%s", async (file) => {
    expect(await source(file)).toContain("await requireSignIn();");
  });

  it("actions.ts", async () => {
    const text = await source("actions.ts");
    expect(text.match(/await requireSignIn\(\);/g)).toHaveLength(text.match(/^export async function/gm)!.length);
  });
});
