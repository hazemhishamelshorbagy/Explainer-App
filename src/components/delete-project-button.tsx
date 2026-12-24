"use client";

import { Trash2 } from "lucide-react";
import { useTransition } from "react";
import { deleteProject } from "@/app/actions";
import { IconButton } from "./ui";

export function DeleteProjectButton({ id, name }: { id: string; name: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <IconButton
      label={`Delete ${name}`}
      disabled={pending}
      onClick={() => {
        if (confirm(`Delete “${name}”, its recordings and its rendered videos? This can't be undone.`)) {
          startTransition(() => deleteProject(id));
        }
      }}
    >
      <Trash2 aria-hidden className="size-4" />
    </IconButton>
  );
}
