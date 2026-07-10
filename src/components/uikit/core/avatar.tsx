import { ANONYMOUS_AVATAR_COLOR, avatarColor, initials } from "@/lib/avatar";
import { cn } from "@/lib/utils";

export type AvatarSize = "xs" | "sm" | "md";

const AVATAR_SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: "size-4.5 rounded-md text-[8.5px]",
  sm: "size-7 rounded-[8px] text-[11px]",
  md: "size-10 rounded-[11px] text-sm",
};

export interface AvatarProps {
  /** Stable id used to pick the swatch; same id → same color everywhere. */
  id?: number | null;
  name?: string | null;
  size?: AvatarSize;
  /** Shown on hover; defaults to the name (or "Unassigned"). */
  title?: string;
  className?: string;
}

/**
 * Initials avatar with the deterministic per-agent color. Renders a
 * gray "?" swatch when id/name are missing (unassigned).
 */
export function Avatar({ id, name, size = "md", title, className }: AvatarProps) {
  const assigned = id !== null && id !== undefined && !!name;

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center font-semibold text-white",
        AVATAR_SIZE_CLASSES[size],
        className,
      )}
      style={{
        background: assigned ? avatarColor(id) : ANONYMOUS_AVATAR_COLOR,
      }}
      title={title ?? (name || "Unassigned")}
      aria-hidden
    >
      {assigned ? initials(name) : "?"}
    </span>
  );
}
