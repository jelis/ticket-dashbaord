import type { TicketPriority, TicketStatus } from "@/lib/constants";

export interface AgentSummary {
  id: number;
  name: string;
  email: string;
}

export interface AgentDTO extends AgentSummary {
  createdAt: string;
  updatedAt: string;
}

export interface CommentDTO {
  id: number;
  ticketId: number;
  body: string;
  isResolutionNote: boolean;
  createdAt: string;
  author: AgentSummary | null;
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
}

export interface ApiErrorBody {
  error: string;
  details?: unknown;
}
