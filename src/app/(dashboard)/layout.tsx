"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/tickets", label: "Tickets" },
  { href: "/agents", label: "Agents" },
  { href: "/analytics", label: "Analytics" },
] as const;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-dvh flex-col md:h-dvh md:flex-row md:overflow-hidden">
      <aside className="flex shrink-0 flex-col justify-between border-b border-sidebar-border bg-sidebar px-3.5 py-5 md:w-60 md:border-r md:border-b-0">
        <div>
          <Link
            href="/tickets"
            className="flex items-center gap-2.5 px-2 pt-1.5 pb-4.5"
          >
            <span
              className="size-6 shrink-0 rounded-[7px] bg-linear-to-br from-violet-600 to-indigo-500"
              aria-hidden
            />
            <span className="text-[15px] font-semibold tracking-tight">
              SupportDesk
            </span>
          </Link>

          <div className="mb-4.5">
            <ThemeToggle />
          </div>

          <nav className="flex flex-col gap-0.5">
            {NAV_ITEMS.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-colors",
                    active
                      ? "bg-violet-600/8 text-foreground dark:bg-violet-600/12"
                      : "text-subtle hover:bg-muted hover:text-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 shrink-0 rounded-xs",
                      active ? "bg-violet-600" : "bg-faint",
                    )}
                    aria-hidden
                  />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 flex items-center gap-2.5 border-t border-border px-2 pt-2.5">
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-[9px] text-xs font-semibold text-white"
            style={{ background: "linear-gradient(135deg, #71717a, #52525b)" }}
          >
            AK
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-[13px] font-medium">Alex Kim</span>
            <span className="text-[11.5px] text-muted-foreground">Admin</span>
          </span>
        </div>
      </aside>

      <main className="min-w-0 flex-1 md:overflow-y-auto">
        <div className="mx-auto max-w-330 px-5 py-6 sm:px-10 sm:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
