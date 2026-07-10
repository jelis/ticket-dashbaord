import type { TicketPriority, TicketStatus } from "@/lib/constants";
import type { AgentRole } from "@/lib/roles";

export interface TenantDTO {
  id: number;
  name: string;
}

export interface AgentSummary {
  id: number;
  name: string;
  email: string;
}

export interface AgentDTO extends AgentSummary {
  role: AgentRole;
  createdAt: string;
  updatedAt: string;
}

/** The authenticated user, as returned by `/api/auth/me`. */
export interface SessionUserDTO {
  id: number;
  name: string;
  email: string;
  role: AgentRole;
  /** Null only for super admins, who are not bound to one tenant. */
  tenantId: number | null;
  tenantName: string | null;
}

/** A sign-in option on the demo login screen. */
export interface LoginUserDTO {
  id: number;
  name: string;
  email: string;
  role: AgentRole;
  tenantName: string | null;
}

export interface CommentDTO {
  id: number;
  ticketId: number;
  body: string;
  isResolutionNote: boolean;
  createdAt: string;
  author: AgentSummary | null;
}

export interface TicketStatusTransitionsDTO {
  ticketId: number;
  status: TicketStatus;
  assigneeId: number | null;
  validNextStatuses: TicketStatus[];
}

export interface TicketListItemDTO {
  id: number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: string;
  requesterId: number;
  assigneeId: number | null;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  requester: AgentSummary;
  assignee: AgentSummary | null;
  commentCount: number;
  /**
   * True when the ticket is unassigned and the signed-in viewer solved a
   * similar ticket, so the system suggests they take it over. Only list
   * responses carry this flag; the detail view derives the same nudge from
   * its related-tickets query.
   */
  suggestedForMe?: boolean;
}

export type Ticket = TicketListItemDTO;

export interface TicketDetailDTO extends TicketListItemDTO {
  comments: CommentDTO[];
}

export interface RelatedTicketDTO {
  id: number;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: string;
  createdAt: string;
  sameCategory: boolean;
  tagOverlapRatio: number;
  score: number;
  solution: string | null;
  solutionAuthorId: number | null;
}

export interface ApiErrorBody {
  error: string;
  details?: unknown;
}
