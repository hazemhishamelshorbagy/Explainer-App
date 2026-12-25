import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { accounts, SESSION_DAYS } from "./accounts";

const COOKIE = "explainer_session";

export const getSessionToken = async () => (await cookies()).get(COOKIE)?.value;
export const isSignedIn = async () => accounts.isSignedIn(await getSessionToken());

/** Every page and server action starts with this. API routes are covered by `route`. */
export async function requireSignIn(): Promise<void> {
  if (!(await isSignedIn())) redirect("/login");
}

export async function rememberSession(token: string): Promise<void> {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, // page scripts can't read it
    sameSite: "lax", // other sites can't send it along with their requests
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
    // Not `secure`: the app is served over http on localhost, where Safari would drop the cookie.
  });
}

export const forgetSession = async () => (await cookies()).delete(COOKIE);
