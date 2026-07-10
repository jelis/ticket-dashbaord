export const TICKET_STATUSES = [
  "open",
  "in_progress",
  "resolved",
  "closed",
] as const;

export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_PRIORITIES = ["low", "medium", "high", "urgent"] as const;

export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const TICKET_CATEGORIES = [
  "Software Bug",
  "Update Issue",
  "User Access",
  "Network",
  "Hardware Integration",
] as const;

export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export const STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
  closed: "Closed",
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export const CATEGORY_LABELS: Record<TicketCategory, string> = {
  "Software Bug": "Software Bug",
  "Update Issue": "Update Issue",
  "User Access": "User Access",
  "Network": "Network",
  "Hardware Integration": "Hardware Integration",
};

/** Category accent used for the color bar on board cards. */
export const CATEGORY_COLORS: Record<TicketCategory, string> = {
  "Software Bug": "bg-red-500",
  "Update Issue": "bg-yellow-500",
  "User Access": "bg-purple-500",
  "Network": "bg-blue-500",
  "Hardware Integration": "bg-orange-500",
};
