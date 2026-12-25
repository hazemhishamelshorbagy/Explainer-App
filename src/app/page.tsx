import Link from "next/link";
import { DeleteProjectButton } from "@/components/delete-project-button";
import { RefreshOnReturn } from "@/components/refresh-on-return";
import { TEMPLATES } from "@/core/templates";
import { formatDuration, totalFrames } from "@/core/timeline";
import { Button } from "@/components/ui";
import { requireSignIn } from "@/server/session";
import { storage } from "@/server/storage";
import { createProject } from "./actions";
import { signOut } from "./login/actions";

export const dynamic = "force-dynamic";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

export default async function HomePage() {
  await requireSignIn();
  const projects = await storage.listProjects();
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <RefreshOnReturn />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-extrabold tracking-tight">Explainer Studio</h1>
        <form action={signOut} className="flex items-center gap-4">
          <Link href="/password" className="text-sm font-semibold text-muted hover:underline">
            Change password
          </Link>
          <Button type="submit">Sign out</Button>
        </form>
      </div>
      <p className="mt-2 max-w-xl text-muted">
        Write a script, pick a look for each scene, record your voice and render an MP4. Everything stays on this
        computer.
      </p>

      <h2 className="mt-12 text-xl font-bold">New video</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {TEMPLATES.map((template) => (
          <li key={template.id}>
            <form action={createProject.bind(null, template.id)} className="h-full">
              <button
                type="submit"
                className="flex h-full w-full flex-col items-start rounded-2xl border border-border bg-surface p-5 text-left hover:border-accent hover:bg-accent-soft"
              >
                <span className="text-lg leading-snug font-bold">{template.name}</span>
                <span className="mt-1.5 text-sm leading-relaxed text-muted">{template.description}</span>
              </button>
            </form>
          </li>
        ))}
      </ul>

      <h2 className="mt-12 text-xl font-bold">Your videos</h2>
      {projects.length === 0 ? (
        <p className="mt-3 text-muted">No videos yet. Start from a template above and change anything you like.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {projects.map((project) => (
            <li key={project.id} className="flex items-center gap-4 py-3">
              <Link href={`/projects/${project.id}`} className="min-w-0 flex-1 truncate font-semibold hover:underline">
                {project.name}
              </Link>
              <span className="text-sm text-muted tabular-nums">{formatDuration(totalFrames(project.scenes))}</span>
              <time dateTime={project.updatedAt} className="hidden text-sm text-muted sm:block">
                {dateFormat.format(new Date(project.updatedAt))}
              </time>
              <DeleteProjectButton id={project.id} name={project.name} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
