import { BookOpenText, FileText, PanelsTopLeft } from "lucide-react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { loadDocs } from "@/lib/docs";
import { cn } from "@/lib/utils";

function markdownClassName() {
  return cn(
    "space-y-4 text-sm leading-7 text-foreground",
    "[&_h1]:mt-8 [&_h1]:text-3xl [&_h1]:font-semibold [&_h1]:tracking-tight",
    "[&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight",
    "[&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold",
    "[&_p]:text-subtle [&_p]:leading-7",
    "[&_a]:text-primary [&_a]:underline [&_a]:decoration-primary/40 [&_a]:underline-offset-4",
    "[&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6",
    "[&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6",
    "[&_li]:text-subtle",
    "[&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_blockquote]:text-subtle",
    "[&_pre]:overflow-x-auto [&_pre]:rounded-2xl [&_pre]:border [&_pre]:border-border [&_pre]:bg-muted [&_pre]:p-4",
    "[&_code]:rounded-md [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.9em]",
    "[&_pre_code]:bg-transparent [&_pre_code]:p-0",
    "[&_table]:w-full [&_table]:overflow-hidden [&_table]:rounded-2xl [&_table]:border [&_table]:border-border",
    "[&_th]:border-b [&_th]:border-border [&_th]:bg-muted [&_th]:px-4 [&_th]:py-3 [&_th]:text-left [&_th]:font-semibold",
    "[&_td]:border-b [&_td]:border-border [&_td]:px-4 [&_td]:py-3",
    "[&_hr]:border-border",
    "[&_img]:rounded-2xl [&_img]:border [&_img]:border-border",
  );
}

export default async function DocsPage() {
  const docs = await loadDocs();

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top_left,rgba(124,58,237,0.15),transparent_48%),radial-gradient(circle_at_top_right,rgba(14,165,233,0.12),transparent_42%)]" />
      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
        <section className="rounded-[2rem] border border-border bg-card/90 p-6 shadow-[0_24px_80px_-48px_rgba(20,20,23,0.45)] backdrop-blur">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium uppercase tracking-[0.24em] text-subtle">
                <BookOpenText className="size-3.5" aria-hidden />
                Docs hub
              </div>
              <div className="space-y-3">
                <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
                  Read the project docs in one place.
                </h1>
                <p className="max-w-2xl text-sm leading-7 text-subtle sm:text-base">
                  This page renders the repository markdown files directly, so
                  the README, architecture notes, and testing guide stay
                  readable inside the app.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/docs/api"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-foreground px-4 py-2 text-sm font-medium text-background transition hover:opacity-90"
              >
                <PanelsTopLeft className="size-4" aria-hidden />
                Open Swagger UI
              </Link>
            </div>
          </div>
        </section>

        <div className="grid gap-5">
          {docs.map((doc, index) => (
            <article
              key={doc.filePath}
              className="rounded-[2rem] border border-border bg-card/92 p-6 shadow-[0_24px_72px_-56px_rgba(20,20,23,0.4)]"
            >
              <div className="mb-6 flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-subtle">
                    <FileText className="size-3.5" aria-hidden />
                    Document {String(index + 1).padStart(2, "0")}
                  </div>
                  <h2 className="text-2xl font-semibold tracking-tight">
                    {doc.title}
                  </h2>
                  <p className="max-w-2xl text-sm leading-6 text-subtle">
                    {doc.description}
                  </p>
                </div>
                <div className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-subtle">
                  {doc.filePath}
                </div>
              </div>

              <div className={markdownClassName()}>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {doc.content}
                </ReactMarkdown>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
