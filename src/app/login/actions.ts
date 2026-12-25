"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { accounts } from "@/server/accounts";
import { assertLocal, HttpError } from "@/server/http";
import { forgetSession, getSessionToken, rememberSession, requireSignIn } from "@/server/session";

export type FormState = { error: string } | null;

const read = (form: FormData, name: string) => String(form.get(name) ?? "");

/** Turns expected errors into a message under the form. */
async function attempt(action: () => Promise<string>): Promise<FormState> {
  try {
    assertLocal({ headers: await headers() });
    await rememberSession(await action());
    return null;
  } catch (error) {
    if (error instanceof HttpError) return { error: error.message };
    throw error;
  }
}

export async function createPassword(_state: FormState, form: FormData): Promise<FormState> {
  const password = read(form, "password");
  if (password !== read(form, "repeat")) return { error: "The two passwords are different." };
  const failed = await attempt(() => accounts.create(password));
  if (failed) return failed;
  redirect("/");
}

export async function signIn(_state: FormState, form: FormData): Promise<FormState> {
  const failed = await attempt(() => accounts.signIn(read(form, "password")));
  if (failed) return failed;
  redirect("/");
}

export async function changePassword(_state: FormState, form: FormData): Promise<FormState> {
  await requireSignIn();
  const next = read(form, "password");
  if (next !== read(form, "repeat")) return { error: "The two passwords are different." };
  const failed = await attempt(() => accounts.changePassword(read(form, "current"), next));
  if (failed) return failed;
  redirect("/");
}

export async function signOut(): Promise<void> {
  const token = await getSessionToken();
  if (token) await accounts.signOut(token);
  await forgetSession();
  redirect("/login");
}
