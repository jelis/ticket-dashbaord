import { Ticket } from "lucide-react";
import Link from "next/link";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
          <Link href="/tickets" className="flex items-center gap-2 font-semibold">
            <Ticket className="size-5 text-primary" aria-hidden />
            SupportDesk
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link
              href="/tickets"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Tickets
            </Link>
            <Link
              href="/agents"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Agents
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
