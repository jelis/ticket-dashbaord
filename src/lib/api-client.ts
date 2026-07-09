import type { TicketPriority, TicketStatus } from "@/lib/constants";
import type {
  AgentDTO,
  ApiErrorBody,
  CommentDTO,
  RelatedTicketDTO,
  TicketDetailDTO,
  TicketListItemDTO,
} from "@/lib/types";
import type {
  CreateAgentInput,
  UpdateAgentInput,
} from "@/lib/validations/agent";
import type { CreateCommentInput } from "@/lib/validations/comment";
import type {
  CreateTicketInput,
  UpdateTicketInput,
} from "@/lib/validations/ticket";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body !== undefined
        ? { "content-type": "application/json" }
        : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    let details: unknown;
    try {
      const body = (await response.json()) as ApiErrorBody;
      if (body.error) {
        message = body.error;
      }
      details = body.details;
    } catch {
      // Non-JSON error body; keep the generic message.
    }
    throw new ApiError(message, response.status, details);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export interface TicketFilters {
  status?: TicketStatus;
  priority?: TicketPriority;
}

export const api = {
  agents: {
    list: () => request<AgentDTO[]>("/api/agents"),
    get: (id: number) => request<AgentDTO>(`/api/agents/${id}`),
    create: (input: CreateAgentInput) =>
      request<AgentDTO>("/api/agents", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    update: (id: number, input: UpdateAgentInput) =>
      request<AgentDTO>(`/api/agents/${id}`, {
        method: "PUT",
        body: JSON.stringify(input),
      }),
    delete: (id: number) =>
      request<void>(`/api/agents/${id}`, { method: "DELETE" }),
  },
  tickets: {
    list: (filters: TicketFilters = {}) => {
      const params = new URLSearchParams();
      if (filters.status) params.set("status", filters.status);
      if (filters.priority) params.set("priority", filters.priority);
      const query = params.toString();
      return request<TicketListItemDTO[]>(
        `/api/tickets${query ? `?${query}` : ""}`,
      );
    },
    get: (id: number) => request<TicketDetailDTO>(`/api/tickets/${id}`),
    create: (input: CreateTicketInput) =>
      request<TicketDetailDTO>("/api/tickets", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    update: (id: number, input: UpdateTicketInput) =>
      request<TicketDetailDTO>(`/api/tickets/${id}`, {
        method: "PUT",
        body: JSON.stringify(input),
      }),
    delete: (id: number) =>
      request<void>(`/api/tickets/${id}`, { method: "DELETE" }),
    updateStatus: (id: number, status: TicketStatus) =>
      request<TicketDetailDTO>(`/api/tickets/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    related: (id: number, n = 3) =>
      request<RelatedTicketDTO[]>(`/api/tickets/${id}/related?n=${n}`),
    comments: {
      list: (ticketId: number) =>
        request<CommentDTO[]>(`/api/tickets/${ticketId}/comments`),
      create: (ticketId: number, input: CreateCommentInput) =>
        request<CommentDTO>(`/api/tickets/${ticketId}/comments`, {
          method: "POST",
          body: JSON.stringify(input),
        }),
    },
  },
};
