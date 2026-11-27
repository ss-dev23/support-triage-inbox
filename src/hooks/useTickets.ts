import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addInternalNote,
  assignTicket,
  getAgents,
  getTicketById,
  getTickets,
  TicketApiError,
  updateTicketStatus,
} from "../lib/api";
import type { Ticket, TicketFilters, TicketStatus } from "../types/ticket";

interface OptimisticTicketContext {
  previousTicket: Ticket | undefined;
  previousLists: Array<[readonly unknown[], Ticket[] | undefined]>;
}

export const ticketKeys = {
  all: ["tickets"] as const,
  lists: () => [...ticketKeys.all, "list"] as const,
  list: (filters: TicketFilters) => [...ticketKeys.lists(), filters] as const,
  details: () => [...ticketKeys.all, "detail"] as const,
  detail: (ticketId: string) => [...ticketKeys.details(), ticketId] as const,
  agents: ["agents"] as const,
};

export function useTickets(filters: TicketFilters = {}) {
  return useQuery({
    queryKey: ticketKeys.list(filters),
    queryFn: () => getTickets(filters),
  });
}

export function useAgents() {
  return useQuery({
    queryKey: ticketKeys.agents,
    queryFn: getAgents,
    staleTime: 5 * 60_000,
  });
}

export function useTicket(ticketId: string) {
  return useQuery({
    queryKey: ticketKeys.detail(ticketId),
    queryFn: () => getTicketById(ticketId),
    enabled: ticketId.trim().length > 0,
    retry: (failureCount, error) => {
      if (error instanceof TicketApiError && error.status === 404) {
        return false;
      }
      return failureCount < 1;
    },
  });
}

export function useUpdateTicketStatus(ticketId: string) {
  const queryClient = useQueryClient();

  return useMutation<Ticket, Error, TicketStatus, OptimisticTicketContext>({
    mutationFn: (status: TicketStatus) => updateTicketStatus(ticketId, status),
    onMutate: async (nextStatus) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ticketKeys.detail(ticketId) }),
        queryClient.cancelQueries({ queryKey: ticketKeys.lists() }),
      ]);

      const previousTicket = queryClient.getQueryData<Ticket>(
        ticketKeys.detail(ticketId),
      );
      const previousLists = queryClient.getQueriesData<Ticket[]>({
        queryKey: ticketKeys.lists(),
      });

      const optimisticUpdatedAt = new Date().toISOString();

      if (previousTicket) {
        queryClient.setQueryData<Ticket>(ticketKeys.detail(ticketId), {
          ...previousTicket,
          status: nextStatus,
          updatedAt: optimisticUpdatedAt,
        });
      }

      queryClient.setQueriesData<Ticket[]>(
        { queryKey: ticketKeys.lists() },
        (oldList) =>
          oldList?.map((item) =>
            item.id === ticketId
              ? {
                  ...item,
                  status: nextStatus,
                  updatedAt: optimisticUpdatedAt,
                }
              : item,
          ),
      );

      return { previousTicket, previousLists };
    },
    onError: (_error, _nextStatus, context) => {
      if (context?.previousTicket) {
        queryClient.setQueryData(
          ticketKeys.detail(ticketId),
          context.previousTicket,
        );
      }
      if (context?.previousLists) {
        for (const [queryKey, data] of context.previousLists) {
          queryClient.setQueryData(queryKey, data);
        }
      }
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ticketKeys.detail(ticketId),
        }),
        queryClient.invalidateQueries({
          queryKey: ticketKeys.lists(),
        }),
      ]);
    },
  });
}

export function useAssignTicket(ticketId: string) {
  const queryClient = useQueryClient();

  return useMutation<Ticket, Error, string | null, OptimisticTicketContext>({
    mutationFn: (agentId: string | null) => assignTicket(ticketId, agentId),
    onMutate: async (nextAgentId) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ticketKeys.detail(ticketId) }),
        queryClient.cancelQueries({ queryKey: ticketKeys.lists() }),
      ]);

      const previousTicket = queryClient.getQueryData<Ticket>(
        ticketKeys.detail(ticketId),
      );
      const previousLists = queryClient.getQueriesData<Ticket[]>({
        queryKey: ticketKeys.lists(),
      });

      const optimisticUpdatedAt = new Date().toISOString();

      if (previousTicket) {
        queryClient.setQueryData<Ticket>(ticketKeys.detail(ticketId), {
          ...previousTicket,
          assigneeId: nextAgentId,
          updatedAt: optimisticUpdatedAt,
        });
      }

      queryClient.setQueriesData<Ticket[]>(
        { queryKey: ticketKeys.lists() },
        (oldList) =>
          oldList?.map((item) =>
            item.id === ticketId
              ? {
                  ...item,
                  assigneeId: nextAgentId,
                  updatedAt: optimisticUpdatedAt,
                }
              : item,
          ),
      );

      return { previousTicket, previousLists };
    },
    onError: (_error, _nextAgentId, context) => {
      if (context?.previousTicket) {
        queryClient.setQueryData(
          ticketKeys.detail(ticketId),
          context.previousTicket,
        );
      }
      if (context?.previousLists) {
        for (const [queryKey, data] of context.previousLists) {
          queryClient.setQueryData(queryKey, data);
        }
      }
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ticketKeys.detail(ticketId),
        }),
        queryClient.invalidateQueries({
          queryKey: ticketKeys.lists(),
        }),
      ]);
    },
  });
}

export function useAddInternalNote(ticketId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (note: string) => addInternalNote(ticketId, note),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ticketKeys.detail(ticketId),
        }),
        queryClient.invalidateQueries({
          queryKey: ticketKeys.lists(),
        }),
      ]);
    },
  });
}
