import { FileCode2, ShieldCheck } from "lucide-react";

import { SwaggerUi } from "@/components/swagger-ui";

export default function ApiDocsPage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top_left,rgba(34,197,94,0.14),transparent_46%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.14),transparent_42%)]" />
      <div className="relative mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="mb-6 rounded-[2rem] border border-border bg-card/90 p-6 shadow-[0_24px_80px_-48px_rgba(20,20,23,0.45)] backdrop-blur">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium uppercase tracking-[0.24em] text-subtle">
                <ShieldCheck className="size-3.5" aria-hidden />
                API explorer
              </div>
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
                Swagger UI for the SupportDesk API.
              </h1>
              <p className="max-w-2xl text-sm leading-7 text-subtle sm:text-base">
                Browse the REST surface, inspect request and response schemas,
                and try authenticated endpoints against the live app.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-2 text-xs font-medium text-subtle">
              <FileCode2 className="size-3.5" aria-hidden />
              <span>Loaded from /api/openapi</span>
            </div>
          </div>
        </section>

        <SwaggerUi url="/api/openapi" />
      </div>
    </div>
  );
}
