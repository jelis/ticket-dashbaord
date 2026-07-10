import * as React from "react";

import { cn } from "@/lib/utils";

export interface PanelProps {
  /** Optional heading rendered above the content. */
  title?: string;
  padding?: "sm" | "md";
  children: React.ReactNode;
  className?: string;
}

/**
 * Rounded card section used for analytics panels, filter bars, and
 * table wrappers: 14px radius, card background, hairline border.
 */
export function Panel({
  title,
  padding = "md",
  children,
  className,
}: PanelProps) {
  return (
    <section
      className={cn(
        "rounded-[14px] border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
        padding === "md" ? "p-5.5" : "p-4",
        className,
      )}
    >
      {title && (
        <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
      )}
      {children}
    </section>
  );
}
