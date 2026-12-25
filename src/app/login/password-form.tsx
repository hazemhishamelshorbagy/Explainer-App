"use client";

import { useActionState } from "react";
import { Button, LabeledField } from "@/components/ui";
import { MIN_PASSWORD_LENGTH } from "@/core/account";
import { changePassword, createPassword, signIn } from "./actions";

const FORMS = {
  create: { action: createPassword, button: "Create password" },
  signIn: { action: signIn, button: "Sign in" },
  change: { action: changePassword, button: "Change password" },
};

export function PasswordForm({ kind }: { kind: keyof typeof FORMS }) {
  const [state, submit, isPending] = useActionState(FORMS[kind].action, null);
  const isNew = kind !== "signIn";
  return (
    <form action={submit} className="mt-6 space-y-4">
      {kind === "change" && (
        <LabeledField label="Current password">
          {(field) => <input {...field} type="password" name="current" autoComplete="current-password" required />}
        </LabeledField>
      )}
      <LabeledField
        label={kind === "change" ? "New password" : "Password"}
        hint={isNew ? `At least ${MIN_PASSWORD_LENGTH} characters. A short sentence is easy to remember.` : undefined}
      >
        {(field) => (
          <input
            {...field}
            type="password"
            name="password"
            autoComplete={isNew ? "new-password" : "current-password"}
            minLength={isNew ? MIN_PASSWORD_LENGTH : undefined}
            required
          />
        )}
      </LabeledField>
      {isNew && (
        <LabeledField label="Type it again">
          {(field) => <input {...field} type="password" name="repeat" autoComplete="new-password" required />}
        </LabeledField>
      )}
      {state && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" variant="primary" disabled={isPending} className="w-full">
        {FORMS[kind].button}
      </Button>
    </form>
  );
}
