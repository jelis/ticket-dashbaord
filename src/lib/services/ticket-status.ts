import { STATUS_LABELS, type TicketStatus } from "@/lib/constants";

/**
 * The ticket lifecycle is strictly linear:
 * open → in_progress → resolved → closed
 */
export const STATUS_TRANSITIONS: Record<TicketStatus, readonly TicketStatus[]> = {
  open: ["in_progress"],
  in_progress: ["resolved"],
  resolved: ["closed"],
  closed: [],
};

export function getValidNextStatuses(
  current: TicketStatus,
  assigneeId: number | null | undefined = undefined,
): readonly TicketStatus[] {
  const nextStatuses = STATUS_TRANSITIONS[current];

  if (current === "open" && assigneeId === null) {
    return nextStatuses.filter((status) => status !== "in_progress");
  }

  return nextStatuses;
}

export function isValidTransition(
  from: TicketStatus,
  to: TicketStatus,
  assigneeId: number | null | undefined = undefined,
): boolean {
  return getValidNextStatuses(from, assigneeId).includes(to);
}

export type StatusChangeCheck =
  | { allowed: true }
  | { allowed: false; reason: string };

/**
 * Validates a status change against both lifecycle rules:
 * 1. Only forward transitions along the lifecycle are allowed.
 * 2. A ticket needs at least one resolution note before it can be resolved.
 */
export function checkStatusChange(
  from: TicketStatus,
  to: TicketStatus,
  resolutionNoteCount: number,
  assigneeId: number | null | undefined = undefined,
): StatusChangeCheck {
  if (from === to) {
    return {
      allowed: false,
      reason: `Ticket is already "${STATUS_LABELS[from]}".`,
    };
  }

  if (!isValidTransition(from, to, assigneeId)) {
    const next = STATUS_TRANSITIONS[from];
    const hint =
      from === "open" && assigneeId === null
        ? `Assign the ticket before moving it to "${STATUS_LABELS[to]}".`
        : next.length > 0
        ? `From "${STATUS_LABELS[from]}" a ticket can only move to "${next
            .map((status) => STATUS_LABELS[status])
            .join('", "')}".`
        : `"${STATUS_LABELS[from]}" is a terminal status.`;
    return {
      allowed: false,
      reason: `Invalid status transition from "${STATUS_LABELS[from]}" to "${STATUS_LABELS[to]}". ${hint}`,
    };
  }

  if (to === "resolved" && resolutionNoteCount === 0) {
    return {
      allowed: false,
      reason:
        "A ticket must have at least one resolution note before it can be resolved.",
    };
  }

  return { allowed: true };
}
