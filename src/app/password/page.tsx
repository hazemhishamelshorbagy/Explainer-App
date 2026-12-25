import type { Metadata } from "next";
import Link from "next/link";
import { PasswordForm } from "@/app/login/password-form";
import { requireSignIn } from "@/server/session";

export const metadata: Metadata = { title: "Change password" };

export default async function PasswordPage() {
  await requireSignIn();
  return (
    <main className="mx-auto max-w-sm px-6 py-24">
      <h1 className="text-3xl font-extrabold tracking-tight">Change password</h1>
      <p className="mt-2 text-muted">Every other browser that is signed in will be signed out.</p>
      <PasswordForm kind="change" />
      <Link href="/" className="mt-4 block text-center text-sm font-semibold hover:underline">
        Back to your videos
      </Link>
    </main>
  );
}
