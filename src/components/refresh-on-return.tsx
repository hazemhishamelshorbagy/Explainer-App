"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { waitForSaves } from "./pending-saves";

/** The browser's Back button shows a remembered copy of the page. This replaces it with the current one. */
export function RefreshOnReturn() {
  const router = useRouter();
  useEffect(() => {
    void waitForSaves().then(() => router.refresh());
  }, [router]);
  return null;
}
