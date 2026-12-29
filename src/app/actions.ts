"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createProject as newProject } from "@/core/project";
import { TEMPLATES } from "@/core/templates";
import { renderQueue } from "@/server/render-queue";
import { requireSignIn } from "@/server/session";
import { storage } from "@/server/storage";

export async function createProject(templateId: string): Promise<void> {
  await requireSignIn();
  const template = TEMPLATES.find((candidate) => candidate.id === templateId);
  if (!template) throw new Error("Unknown template");
  const name = template.id === "empty" ? "Untitled video" : template.name;
  const project = newProject(name, template.createScenes(), template.music, template.formatId);
  await storage.saveProject(project);
  redirect(`/projects/${project.id}`);
}

export async function deleteProject(id: string): Promise<void> {
  await requireSignIn();
  renderQueue.cancel(id);
  await storage.deleteProject(id);
  revalidatePath("/");
}
