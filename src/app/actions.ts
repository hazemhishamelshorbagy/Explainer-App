"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { TEMPLATES } from "@/core/templates";
import { renderQueue } from "@/server/render-queue";
import { storage } from "@/server/storage";

export async function createProject(templateId: string): Promise<void> {
  const template = TEMPLATES.find((candidate) => candidate.id === templateId);
  if (!template) throw new Error("Unknown template");
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  await storage.saveProject({
    version: 1,
    id,
    name: template.id === "empty" ? "Untitled video" : template.name,
    createdAt: now,
    updatedAt: now,
    scenes: template.createScenes(),
  });
  redirect(`/projects/${id}`);
}

export async function deleteProject(id: string): Promise<void> {
  renderQueue.cancel(id);
  await storage.deleteProject(id);
  revalidatePath("/");
}
