"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api, type ApiError } from "@/lib/api-client";
import type {
  CreateAgentInput,
  UpdateAgentInput,
} from "@/lib/validations/agent";

export const agentKeys = {
  all: ["agents"] as const,
};

export function useAgents() {
  return useQuery({
    queryKey: agentKeys.all,
    queryFn: api.agents.list,
  });
}

export function useCreateAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAgentInput) => api.agents.create(input),
    onSuccess: (agent) => {
      queryClient.invalidateQueries({ queryKey: agentKeys.all });
      toast.success(`Agent "${agent.name}" created`);
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}

export function useUpdateAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateAgentInput }) =>
      api.agents.update(id, input),
    onSuccess: (agent) => {
      queryClient.invalidateQueries({ queryKey: agentKeys.all });
      toast.success(`Agent "${agent.name}" updated`);
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}

export function useDeleteAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.agents.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: agentKeys.all });
      toast.success("Agent deleted");
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}
