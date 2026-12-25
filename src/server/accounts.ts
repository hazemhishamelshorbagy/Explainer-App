import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { MIN_PASSWORD_LENGTH, type Account } from "@/core/account";
import { HttpError } from "./http-error";
import { storage as diskStorage, type Storage } from "./storage";

export const SESSION_DAYS = 30;
const MAX_SESSIONS = 20;
const MAX_FAILURES = 5;
const LOCK_MS = 60_000;

/** Slow on purpose, so guessing passwords from a stolen file takes very long. */
const hashPassword = (password: string, salt: string) =>
  new Promise<string>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, 64, { N: 2 ** 15, r: 8, p: 3, maxmem: 2 ** 26 }, (error, key) =>
      error ? reject(error) : resolve(key.toString("hex")),
    ),
  );
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const isSame = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

function assertGoodPassword(password: string): void {
  if (password.length < MIN_PASSWORD_LENGTH)
    throw new HttpError(400, `Use at least ${MIN_PASSWORD_LENGTH} characters.`);
  if (password.length > 200) throw new HttpError(400, "This password is too long.");
}

/** The app has one account, its owner's. Signing in gives the browser a random token to show each time. */
export class Accounts {
  private failures = 0;
  private lockedUntil = 0;
  /** Changes run one after another, so two sign-ins can't overwrite each other's session. */
  private last: Promise<unknown> = Promise.resolve();

  constructor(private readonly storage: Pick<Storage, "getAccount" | "saveAccount">) {}

  async exists(): Promise<boolean> {
    return (await this.storage.getAccount()) !== null;
  }

  /** Works once. Returns the first session's token. */
  create(password: string): Promise<string> {
    return this.inTurn(async () => {
      if (await this.exists()) throw new HttpError(409, "A password already exists. Sign in with it.");
      assertGoodPassword(password);
      return this.replacePassword(password);
    });
  }

  signIn(password: string): Promise<string> {
    return this.inTurn(async () => {
      const account = await this.check(password);
      return this.addSession(account);
    });
  }

  /** Signs out every other browser too. */
  changePassword(current: string, next: string): Promise<string> {
    return this.inTurn(async () => {
      await this.check(current);
      assertGoodPassword(next);
      return this.replacePassword(next);
    });
  }

  signOut(token: string): Promise<void> {
    return this.inTurn(async () => {
      const account = await this.storage.getAccount();
      if (!account) return;
      const tokenHash = hashToken(token);
      const sessions = account.sessions.filter((session) => session.tokenHash !== tokenHash);
      await this.storage.saveAccount({ ...account, sessions });
    });
  }

  async isSignedIn(token: string | undefined): Promise<boolean> {
    if (!token) return false;
    const account = await this.storage.getAccount();
    const tokenHash = hashToken(token);
    return (account?.sessions ?? []).some(
      (session) => session.expiresAt > Date.now() && isSame(session.tokenHash, tokenHash),
    );
  }

  private async check(password: string): Promise<Account> {
    if (Date.now() < this.lockedUntil)
      throw new HttpError(429, "Too many wrong passwords. Wait a minute, then try again.");
    const account = await this.storage.getAccount();
    if (!account) throw new HttpError(409, "There's no password yet. Reload the page to create one.");
    if (password.length > 200 || !isSame(await hashPassword(password, account.salt), account.passwordHash)) {
      this.failures += 1;
      if (this.failures >= MAX_FAILURES) {
        this.failures = 0;
        this.lockedUntil = Date.now() + LOCK_MS;
      }
      throw new HttpError(401, "That password isn't right.");
    }
    this.failures = 0;
    return account;
  }

  private async replacePassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString("hex");
    return this.addSession({ version: 1, salt, passwordHash: await hashPassword(password, salt), sessions: [] });
  }

  private async addSession(account: Account): Promise<string> {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
    const current = account.sessions.filter((session) => session.expiresAt > Date.now());
    const sessions = [...current, { tokenHash: hashToken(token), expiresAt }].slice(-MAX_SESSIONS);
    await this.storage.saveAccount({ ...account, sessions });
    return token;
  }

  private inTurn<T>(change: () => Promise<T>): Promise<T> {
    const result = this.last.then(change);
    this.last = result.catch(() => undefined);
    return result;
  }
}

// Kept on globalThis for the same reason as the render queue. It also makes the lock shared.
const holder = globalThis as typeof globalThis & { explainerAccounts?: Accounts };
export const accounts = (holder.explainerAccounts ??= new Accounts(diskStorage));
