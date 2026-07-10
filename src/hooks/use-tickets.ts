"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";

import { api, type ApiError, type TicketFilters } from "@/lib/api-client";
import type { TicketStatus } from "@/lib/constants";
import { STATUS_LABELS } from "@/lib/constants";
import type { TicketDetailDTO, TicketListItemDTO } from "@/lib/types";
import type { CreateCommentInput } from "@/lib/validations/comment";
import type {
  CreateTicketInput,
  UpdateTicketInput,
} from "@/lib/validations/ticket";

export const ticketKeys = {
  all: ["tickets"] as const,
  lists: () => [...ticketKeys.all, "list"] as const,
  list: (filters: TicketFilters) => [...ticketKeys.lists(), filters] as const,
  detail: (id: number) => [...ticketKeys.all, "detail", id] as const,
  related: (id: number, n: number) =>
    [...ticketKeys.all, "related", id, n] as const,
};

export function useTickets(filters: TicketFilters = {}) {
  return useQuery({
    queryKey: ticketKeys.list(filters),
    queryFn: () => api.tickets.list(filters),
    // Keep showing the previous list while a filter change refetches,
    // instead of flashing the skeleton on every filter switch.
    placeholderData: keepPreviousData,
  });
}

export function useTicket(id: number) {
  return useQuery({
    queryKey: ticketKeys.detail(id),
    queryFn: () => api.tickets.get(id),
    enabled: Number.isInteger(id) && id > 0,
  });
}

export function useRelatedTickets(id: number, n = 3) {
  return useQuery({
    queryKey: ticketKeys.related(id, n),
    queryFn: () => api.tickets.related(id, n),
    enabled: Number.isInteger(id) && id > 0,
  });
}

export function useCreateTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTicketInput) => api.tickets.create(input),
    onSuccess: (ticket) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
      toast.success(`Ticket #${ticket.id} created`);
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}

/**
 * Status change with an optimistic update: the detail view flips to the
 * new status immediately and rolls back if the server rejects it.
 */
export function useUpdateTicketStatus(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: TicketStatus) => api.tickets.updateStatus(id, status),
    onMutate: async (status) => {
      await queryClient.cancelQueries({ queryKey: ticketKeys.detail(id) });
      const previous = queryClient.getQueryData<TicketDetailDTO>(
        ticketKeys.detail(id),
      );
      if (previous) {
        queryClient.setQueryData<TicketDetailDTO>(ticketKeys.detail(id), {
          ...previous,
          status,
        });
      }
      return { previous };
    },
    onError: (error: ApiError, _status, context) => {
      if (context?.previous) {
        queryClient.setQueryData(ticketKeys.detail(id), context.previous);
      }
      toast.error(error.message);
    },
    onSuccess: (ticket) => {
      toast.success(`Status changed to "${STATUS_LABELS[ticket.status]}"`);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
    },
  });
}

export function useMoveTicketStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: TicketStatus }) =>
      api.tickets.updateStatus(id, status),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ticketKeys.all });

      const previousLists = queryClient.getQueriesData<TicketListItemDTO[]>({
        queryKey: ticketKeys.lists(),
      });
      const previousDetail = queryClient.getQueryData<TicketDetailDTO>(
        ticketKeys.detail(id),
      );

      queryClient.setQueriesData<TicketListItemDTO[]>(
        { queryKey: ticketKeys.lists() },
        (current) =>
          current?.map((ticket) =>
            ticket.id === id ? { ...ticket, status } : ticket,
          ),
      );
      queryClient.setQueryData<TicketDetailDTO>(ticketKeys.detail(id), (current) =>
        current ? { ...current, status } : current,
      );

      return { previousLists, previousDetail };
    },
    onError: (error: ApiError, _input, context) => {
      context?.previousLists.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data);
      });
      if (context?.previousDetail) {
        queryClient.setQueryData(ticketKeys.detail(context.previousDetail.id), context.previousDetail);
      }
      toast.error(error.message);
    },
    onSuccess: (ticket) => {
      toast.success(`Status changed to "${STATUS_LABELS[ticket.status]}"`);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
    },
  });
}

/**
 * Assignee change with an optimistic update on the detail view.
 */
export function useAssignTicket(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (assigneeId: number | null) =>
      api.tickets.update(id, { assigneeId }),
    onMutate: async (assigneeId) => {
      await queryClient.cancelQueries({ queryKey: ticketKeys.detail(id) });
      const previous = queryClient.getQueryData<TicketDetailDTO>(
        ticketKeys.detail(id),
      );
      if (previous) {
        queryClient.setQueryData<TicketDetailDTO>(ticketKeys.detail(id), {
          ...previous,
          assigneeId,
        });
      }
      return { previous };
    },
    onError: (error: ApiError, _assigneeId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(ticketKeys.detail(id), context.previous);
      }
      toast.error(error.message);
    },
    onSuccess: (ticket) => {
      toast.success(
        ticket.assignee
          ? `Assigned to ${ticket.assignee.name}`
          : "Ticket unassigned",
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
    },
  });
}

export function useUpdateTicket(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateTicketInput) => api.tickets.update(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
      toast.success("Ticket updated");
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}

export function useDeleteTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.tickets.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
      toast.success("Ticket deleted");
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}

export function useAddComment(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCommentInput) =>
      api.tickets.comments.create(ticketId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ticketKeys.detail(ticketId),
      });
      toast.success("Comment added");
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}
