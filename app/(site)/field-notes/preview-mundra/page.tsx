// TEMPORARY: branch-only preview of the Mundra Field Note before it goes into the database.
// Delete this file (and content/field-note-mundra.md) before merging to main.
import { readFileSync } from "node:fs";
import path from "node:path";
import Link from "next/link";
import { Markdown } from "@/components/Markdown";

export const dynamic = "force-static";
export const metadata = { title: "Preview: Mundra Field Note", robots: { index: false, follow: false } };

const title = "Field Note: Mundra, Where Energy Arrives by Sea and Leaves by Wire";
const excerpt =
  "Two days inside Mundra: how a port, a power plant and four factories are wired together to cut costs.";

export default function MundraPreviewPage() {
  const body = readFileSync(path.join(process.cwd(), "content", "field-note-mundra.md"), "utf8");
  return (
    <main className="mx-auto max-w-3xl px-6 pt-16 pb-16">
      <p className="rounded-lg border border-border bg-surface px-4 py-2 text-sm text-muted">
        Preview only. Not published.
      </p>
      <Link href="/field-notes" className="mt-6 inline-block text-sm text-muted hover:text-foreground">
        ← Field Notes
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-4 text-lg text-muted">{excerpt}</p>
      <article className="mt-10">
        <Markdown>{body}</Markdown>
      </article>
    </main>
  );
}
