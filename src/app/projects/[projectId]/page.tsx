import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditorLoader } from "@/components/editor/editor-loader";
import { requireSignIn } from "@/server/session";
import { storage } from "@/server/storage";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/projects/[projectId]">): Promise<Metadata> {
  await requireSignIn();
  const project = await storage.getProject((await params).projectId);
  return { title: project?.name ?? "Not found" };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[projectId]">) {
  await requireSignIn();
  const project = await storage.getProject((await params).projectId);
  if (!project) notFound();
  return <EditorLoader key={project.id} projectId={project.id} />;
}
