import { Loader2 } from "lucide-react";
import * as React from "react";

import { Button as BaseButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type BaseButtonProps = Omit<
  React.ComponentProps<typeof BaseButton>,
  "variant" | "asChild"
>;

export type UiButtonVariant =
  | "accent"
  | "outline"
  | "ghost"
  | "destructive"
  | "secondary"
  | "link";

export interface UiButtonProps extends BaseButtonProps {
  variant?: UiButtonVariant;
  /** Disables the button and shows a spinner in front of the label. */
  loading?: boolean;
}

/**
 * App-level button: the violet `accent` variant is the primary action
 * style used across pages; every other variant maps to the shadcn base.
 */
export function UiButton({
  variant = "accent",
  loading = false,
  disabled,
  className,
  children,
  ...props
}: UiButtonProps) {
  return (
    <BaseButton
      variant={variant === "accent" ? "default" : variant}
      disabled={disabled || loading}
      className={cn(
        variant === "accent" &&
          "h-9.5 gap-1.5 bg-violet-600 px-4 text-sm text-white hover:bg-violet-500",
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </BaseButton>
  );
}
