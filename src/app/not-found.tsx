import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-6 py-24">
      <h1 className="text-2xl font-bold">There&apos;s nothing here</h1>
      <p className="mt-2 text-muted">This video may have been deleted.</p>
      <Link href="/" className="mt-4 inline-block font-semibold text-accent underline">
        See all videos
      </Link>
    </main>
  );
}
