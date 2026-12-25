import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { accounts } from "@/server/accounts";
import { isSignedIn } from "@/server/session";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await isSignedIn()) redirect("/");
  const hasPassword = await accounts.exists();
  return (
    <main className="mx-auto max-w-sm px-6 py-24">
      <h1 className="text-3xl font-extrabold tracking-tight">Explainer Studio</h1>
      <p className="mt-2 text-muted">
        {hasPassword
          ? "Sign in to see your videos."
          : "Choose a password. From now on, nobody can open the app without it."}
      </p>
      <PasswordForm kind={hasPassword ? "signIn" : "create"} />
    </main>
  );
}
