"use client";

import { Moon, SunMedium } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
] as const;

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeIndex = mounted && theme === "light" ? 1 : 0;

  return (
    <div className="relative inline-flex gap-1 rounded-lg border border-sidebar-border bg-secondary p-0.5">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0.5 left-0.5 rounded-md bg-violet-600 text-white shadow-[0_6px_14px_rgba(0,0,0,0.12)] transition-transform duration-300 ease-out"
        style={{
          width: "calc((100% - 0.25rem) / 2)",
          transform: `translateX(${activeIndex * 100}%)`,
        }}
      />
      {OPTIONS.map((option) => {
        const active = mounted && theme === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => setTheme(option.value)}
            aria-pressed={active}
            aria-label={`Switch to ${option.label.toLowerCase()} mode`}
            className={cn(
              "relative z-10 flex size-8 items-center justify-center rounded-md transition-colors",
              active ? "text-white" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.value === "dark" ? (
              <Moon className="size-3.5" aria-hidden />
            ) : (
              <SunMedium className="size-3.5" aria-hidden />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function CompactThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentTheme = mounted && theme === "light" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(currentTheme === "dark" ? "light" : "dark")}
      aria-label={`Current theme: ${currentTheme}. Toggle theme`}
      className="inline-flex size-8 items-center justify-center rounded-md border border-sidebar-border bg-secondary text-muted-foreground transition-colors hover:text-foreground"
    >
      {currentTheme === "dark" ? (
        <Moon className="size-3.5" aria-hidden />
      ) : (
        <SunMedium className="size-3.5" aria-hidden />
      )}
    </button>
  );
}
