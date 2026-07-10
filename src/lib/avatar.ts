/**
 * Deterministic avatar colors for agents: the same id always maps to the
 * same swatch so avatars are stable across board, detail and agents pages.
 */
const AVATAR_COLORS = [
  "#7c3aed",
  "#6366f1",
  "#f43f5e",
  "#0ea5e9",
  "#f59e0b",
  "#10b981",
] as const;

export const ANONYMOUS_AVATAR_COLOR = "#71717a";

export function avatarColor(id: number): string {
  return AVATAR_COLORS[Math.abs(id) % AVATAR_COLORS.length];
}

export function initials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  return parts
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}
