"use client";

import { useEffect, useState } from "react";
import { api } from "@/core/api";
import type { Scene } from "@/core/project";
import { readMouths, type Mouth } from "@/core/speech";

/** Mouth shapes of every recording, by file name. Files never change, so each is read once. */
export function useMouths(projectId: string, scenes: Scene[], isNeeded: boolean): Record<string, Mouth[]> {
  const [mouths, setMouths] = useState<Record<string, Mouth[]>>({});
  const files = isNeeded ? scenes.flatMap(({ clip }) => (clip && !mouths[clip.file] ? [clip.file] : [])) : [];
  const missing = files.join(" ");
  useEffect(() => {
    if (!missing) return;
    const abort = new AbortController();
    const read = async (file: string) => {
      const response = await fetch(`${api.audioBaseUrl(projectId)}/${file}`, { signal: abort.signal });
      return [file, response.ok ? readMouths(await response.arrayBuffer()) : []] as const;
    };
    Promise.all(missing.split(" ").map(read))
      .then((read) => setMouths((current) => ({ ...current, ...Object.fromEntries(read) })))
      // The sound itself comes from the same place, so the player already shows this problem.
      .catch(() => {});
    return () => abort.abort();
  }, [projectId, missing]);
  return mouths;
}
