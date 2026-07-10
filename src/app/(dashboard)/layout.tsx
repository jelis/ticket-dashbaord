"use client";

import {
  ChartColumn,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Ticket,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { AuthProvider, useAuth } from "@/components/auth-provider";
import { TenantGate, TenantProvider } from "@/components/tenant-provider";
import { TenantSwitcher } from "@/components/tenant-switcher";
import { Button } from "@/components/ui/button";
import { CompactThemeToggle, ThemeToggle } from "@/components/theme-toggle";
import { avatarColor, initials } from "@/lib/avatar";
import { ROLE_LABELS } from "@/lib/roles";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/tickets", label: "Tickets", manageOnly: false },
  { href: "/agents", label: "Agents", manageOnly: true },
  { href: "/analytics", label: "Analytics", manageOnly: true },
  { href: "/profile", label: "Profile", manageOnly: false },
] as const;

const NAV_ICONS = {
  "/tickets": Ticket,
  "/agents": Users,
  "/analytics": ChartColumn,
  "/profile": UserRound,
} as const;

const SIDEBAR_STORAGE_KEY = "ticket-dashboard-sidebar-collapsed";

function getSectionLabel(pathname: string) {
  const current = NAV_ITEMS.find((item) => pathname.startsWith(item.href));
  return current?.label ?? "Dashboard";
}

function Sidebar() {
  const pathname = usePathname();
  const { user, canManage, logout } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setMounted(true);

    const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
    if (stored !== null) {
      setCollapsed(stored === "true");
    }
  }, []);

  useEffect(() => {
    if (!mounted) {
      return;
    }

    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
  }, [collapsed, mounted]);

  if (!user) {
    return null;
  }

  const navItems = NAV_ITEMS.filter((item) => canManage || !item.manageOnly);

  return (
    <aside
      className={cn(
        "hidden shrink-0 flex-col justify-between border-b border-sidebar-border bg-sidebar px-3.5 py-5 transition-all duration-200 lg:flex lg:border-r lg:border-b-0",
        collapsed ? "lg:w-16" : "lg:w-60",
      )}
    >
      <div>
        <div
          className={cn(
            "flex items-start justify-between gap-2",
            collapsed && "md:flex-col md:items-center",
          )}
        >
          <Link
            href="/tickets"
            className={cn(
              "flex items-center gap-2.5 px-2 pt-1.5 pb-4.5",
              collapsed && "md:flex-col md:gap-1 md:px-0 md:py-1",
            )}
          >
            <span
              className="size-6 shrink-0 rounded-[7px] bg-linear-to-br from-violet-600 to-indigo-500"
              aria-hidden
            />
            <span
              className={cn(
                "text-[15px] font-semibold tracking-tight",
                collapsed && "md:hidden",
              )}
            >
              SupportDesk
            </span>
          </Link>

          <Button
            variant="ghost"
            size="icon-sm"
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
            className={cn(
              "shrink-0 text-faint hover:text-foreground",
              collapsed && "md:self-center",
            )}
          >
            {collapsed ? (
              <ChevronRight className="size-3.5" aria-hidden />
            ) : (
              <ChevronLeft className="size-3.5" aria-hidden />
            )}
          </Button>
        </div>

        <div
          className={cn(
            "mb-4.5 flex flex-col gap-3",
            collapsed && "md:items-center",
          )}
        >
          {user.role === "super_admin" ? (
            <div className={cn(collapsed && "md:hidden")}>
              <TenantSwitcher />
            </div>
          ) : (
            <div
              className={cn("flex flex-col gap-1.5", collapsed && "md:hidden")}
            >
              <span className="px-0.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                Organization
              </span>
              <p className="px-0.5 text-[13.5px] font-medium">
                {user.tenantName}
              </p>
            </div>
          )}
        </div>

        <nav
          className={cn(
            "flex flex-col gap-0.5",
            collapsed && "md:items-center",
          )}
        >
          {navItems.map((item) => {
            const active = pathname.startsWith(item.href);
            const Icon = NAV_ICONS[item.href as keyof typeof NAV_ICONS];
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                title={item.label}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-colors",
                  collapsed && "md:w-10 md:justify-center md:px-0",
                  active
                    ? "bg-violet-600/8 text-foreground dark:bg-violet-600/12"
                    : "text-subtle hover:bg-muted hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "size-4 shrink-0",
                    active ? "text-violet-600" : "text-muted-foreground",
                  )}
                  aria-hidden
                >
                  <Icon className="size-4" />
                </span>
                <span className={cn(collapsed && "md:hidden")}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div
        className={cn(
          "mt-6 space-y-4 border-t border-border px-2 pt-2.5",
          collapsed && "md:px-0",
        )}
      >
        <div
          className={cn(
            "flex items-center justify-between gap-3",
            collapsed && "md:justify-center",
          )}
        >
          <div className={cn("min-w-0", collapsed && "md:hidden")}>
            <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              Appearance
            </p>
            <p className="text-[12.5px] text-muted-foreground">Theme</p>
          </div>
          {collapsed ? <CompactThemeToggle /> : <ThemeToggle />}
        </div>
        <div
          className={cn(
            "flex items-center gap-2.5",
            collapsed && "md:justify-center",
          )}
        >
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-[9px] text-xs font-semibold text-white",
              collapsed && "md:hidden",
            )}
            style={{ background: avatarColor(user.id) }}
            title={user.name}
          >
            {initials(user.name)}
          </span>
          <span
            className={cn(
              "flex min-w-0 flex-1 flex-col leading-tight",
              collapsed && "md:hidden",
            )}
          >
            <span className="truncate text-[13px] font-medium">
              {user.name}
            </span>
            <span className="text-[11.5px] text-muted-foreground">
              {ROLE_LABELS[user.role]}
            </span>
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Sign out"
            onClick={() => void logout()}
            className={cn(
              "shrink-0 text-faint hover:text-foreground",
              collapsed && "md:ml-0",
            )}
          >
            <LogOut className="size-3.5" aria-hidden />
          </Button>
        </div>
      </div>
    </aside>
  );
}

function MobileNav() {
  const pathname = usePathname();
  const { user, canManage, logout } = useAuth();

  if (!user) {
    return null;
  }

  const navItems = NAV_ITEMS.filter((item) => canManage || !item.manageOnly);
  const activeIndex = Math.max(
    navItems.findIndex((item) => pathname.startsWith(item.href)),
    0,
  );

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-sidebar-border bg-sidebar/95 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="truncate text-[15px] font-semibold tracking-tight">
                SupportDesk
              </p>
              {user.role !== "super_admin" && (
                <span className="min-w-0 truncate text-[11px] font-medium text-muted-foreground">
                  {user.tenantName}
                </span>
              )}
            </div>
            <p className="truncate text-[11px] text-muted-foreground">
              {getSectionLabel(pathname)}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Sign out"
              onClick={() => void logout()}
              className="shrink-0 text-faint hover:text-foreground"
            >
              <LogOut className="size-3.5" aria-hidden />
            </Button>
          </div>
        </div>

        {user.role === "super_admin" && (
          <div className="border-t border-sidebar-border px-4 py-3">
            <TenantSwitcher showLabel={false} />
          </div>
        )}
      </header>

      <div className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[calc(0.35rem+env(safe-area-inset-bottom))] lg:hidden">
        <nav className="relative mx-auto flex h-12.5 w-full max-w-96 items-center rounded-[26px] border border-border/70 bg-sidebar/95 px-1.5 shadow-[0_-6px_18px_rgba(0,0,0,0.1)] backdrop-blur-xl">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-1.5 left-1.5 rounded-[22px] bg-white/10 shadow-[0_6px_14px_rgba(0,0,0,0.08)] transition-transform duration-300 ease-out"
            style={{
              transform: `translateX(${activeIndex * 100}%)`,
              width: `calc((100% - 0.75rem) / ${navItems.length})`,
            }}
          />
          {navItems.map((item) => {
            const active = pathname.startsWith(item.href);
            const Icon = NAV_ICONS[item.href as keyof typeof NAV_ICONS];

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                title={item.label}
                className={cn(
                  "relative z-10 flex h-9 flex-1 items-center justify-center rounded-[20px] text-muted-foreground transition-colors duration-200 ease-out hover:text-foreground",
                  active && "text-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full transition-all duration-200",
                    active ? "text-foreground" : "text-muted-foreground",
                  )}
                  aria-hidden
                >
                  <Icon className={cn("size-3.5", active && "stroke-[2.25]")} />
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <TenantProvider>
        <div className="flex min-h-dvh flex-col lg:h-dvh lg:flex-row lg:overflow-hidden">
          <MobileNav />
          <Sidebar />
          <main className="min-w-0 flex-1 pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:overflow-y-auto lg:pb-0">
            <div className="mx-auto max-w-330 px-4 py-5 sm:px-6 sm:py-6 lg:px-10 lg:py-8">
              <TenantGate>{children}</TenantGate>
            </div>
          </main>
        </div>
      </TenantProvider>
    </AuthProvider>
  );
}
