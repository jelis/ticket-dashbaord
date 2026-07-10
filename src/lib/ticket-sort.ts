import type { TicketPriority } from "@/lib/constants";
import type { TicketListItemDTO } from "@/lib/types";

export const PRIORITY_RANK: Record<TicketPriority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

/**
 * Queue-view rank: an agent sees their own tickets first, then unassigned
 * tickets the system suggests they take over (they solved a similar one),
 * then the rest of the queue.
 */
function queueRank(ticket: TicketListItemDTO, currentUserId: number): number {
  if (ticket.assigneeId === currentUserId) {
    return 0;
  }
  if (ticket.assigneeId === null && ticket.suggestedForMe) {
    return 1;
  }
  return 2;
}

export function compareQueueTickets(
  left: TicketListItemDTO,
  right: TicketListItemDTO,
  currentUserId: number,
): number {
  const rankDiff =
    queueRank(left, currentUserId) - queueRank(right, currentUserId);
  if (rankDiff !== 0) {
    return rankDiff;
  }

  const priorityDiff =
    PRIORITY_RANK[left.priority] - PRIORITY_RANK[right.priority];
  if (priorityDiff !== 0) {
    return priorityDiff;
  }

  return right.createdAt.localeCompare(left.createdAt);
}
