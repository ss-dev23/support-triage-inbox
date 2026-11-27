import { MOCK_AGENTS } from "../../mocks/agents";
import {
  INITIAL_MOCK_TICKETS,
  MOCK_REFERENCE_NOW_MS,
} from "../../mocks/tickets";
import type {
  Agent,
  ApiErrorCode,
  Ticket,
  TicketFilters,
  TicketMessage,
  TicketStatus,
} from "../../types/ticket";

export class TicketApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;

  constructor(message: string, code: ApiErrorCode, status: number) {
    super(message);
    this.name = "TicketApiError";
    this.code = code;
    this.status = status;
  }
}

const MIN_LATENCY_MS = 180;
const MAX_LATENCY_MS = 420;
const MUTATION_FAILURE_RATE = 0.1;

let ticketStore: Ticket[] = cloneTickets(INITIAL_MOCK_TICKETS);

function cloneTickets(tickets: readonly Ticket[]): Ticket[] {
  return tickets.map((ticket) => ({
    ...ticket,
    tags: [...ticket.tags],
    messages: ticket.messages.map((message) => ({ ...message })),
  }));
}

function cloneTicket(ticket: Ticket): Ticket {
  return {
    ...ticket,
    tags: [...ticket.tags],
    messages: ticket.messages.map((message) => ({ ...message })),
  };
}

function simulateLatency(): Promise<void> {
  const delay =
    MIN_LATENCY_MS +
    Math.floor(Math.random() * (MAX_LATENCY_MS - MIN_LATENCY_MS + 1));

  return new Promise((resolve) => {
    setTimeout(resolve, delay);
  });
}

function maybeFailMutation(): void {
  if (Math.random() < MUTATION_FAILURE_RATE) {
    throw new TicketApiError(
      "Temporary server error while updating ticket. Please retry.",
      "SERVER_ERROR",
      503,
    );
  }
}

export function resetMockTickets(): void {
  ticketStore = cloneTickets(INITIAL_MOCK_TICKETS);
}

export async function getAgents(): Promise<Agent[]> {
  await simulateLatency();
  return MOCK_AGENTS.map((agent) => ({ ...agent }));
}

export async function getTickets(
  filters: TicketFilters = {},
): Promise<Ticket[]> {
  await simulateLatency();

  const normalizedSearch = filters.search?.trim().toLowerCase() ?? "";
  const normalizedTag = filters.tag?.trim().toLowerCase() ?? "";

  const filtered = ticketStore.filter((ticket) => {
    if (filters.status && filters.status !== "all") {
      if (ticket.status !== filters.status) {
        return false;
      }
    }

    if (filters.priority && filters.priority !== "all") {
      if (ticket.priority !== filters.priority) {
        return false;
      }
    }

    if (filters.assigneeId && filters.assigneeId !== "all") {
      if (filters.assigneeId === "unassigned") {
        if (ticket.assigneeId !== null) {
          return false;
        }
      } else if (ticket.assigneeId !== filters.assigneeId) {
        return false;
      }
    }

    if (normalizedTag) {
      const hasTag = ticket.tags.some(
        (tag) => tag.toLowerCase() === normalizedTag,
      );
      if (!hasTag) {
        return false;
      }
    }

    if (filters.overdueOnly) {
      const isUnresolved =
        ticket.status === "open" || ticket.status === "pending";
      const isPastSla = Date.parse(ticket.slaDueAt) < MOCK_REFERENCE_NOW_MS;
      if (!isUnresolved || !isPastSla) {
        return false;
      }
    }

    if (normalizedSearch) {
      const haystack = [
        ticket.id,
        ticket.subject,
        ticket.customerName,
        ticket.customerEmail,
        ...ticket.tags,
      ]
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(normalizedSearch)) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered].sort(
    (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
  );

  return cloneTickets(sorted);
}

export async function getTicketById(id: string): Promise<Ticket> {
  await simulateLatency();

  const ticket = ticketStore.find((item) => item.id === id);
  if (!ticket) {
    throw new TicketApiError(`Ticket ${id} not found.`, "NOT_FOUND", 404);
  }

  return cloneTicket(ticket);
}

export async function updateTicketStatus(
  id: string,
  status: TicketStatus,
): Promise<Ticket> {
  await simulateLatency();
  maybeFailMutation();

  const index = ticketStore.findIndex((item) => item.id === id);
  if (index === -1) {
    throw new TicketApiError(`Ticket ${id} not found.`, "NOT_FOUND", 404);
  }

  const existing = ticketStore[index];
  if (!existing) {
    throw new TicketApiError(`Ticket ${id} not found.`, "NOT_FOUND", 404);
  }

  const updated: Ticket = {
    ...existing,
    status,
    updatedAt: new Date().toISOString(),
  };

  ticketStore[index] = updated;
  return cloneTicket(updated);
}

export async function assignTicket(
  id: string,
  agentId: string | null,
): Promise<Ticket> {
  await simulateLatency();
  maybeFailMutation();

  const index = ticketStore.findIndex((item) => item.id === id);
  if (index === -1) {
    throw new TicketApiError(`Ticket ${id} not found.`, "NOT_FOUND", 404);
  }

  if (agentId !== null && !MOCK_AGENTS.some((agent) => agent.id === agentId)) {
    throw new TicketApiError(`Agent ${agentId} not found.`, "NOT_FOUND", 404);
  }

  const existing = ticketStore[index];
  if (!existing) {
    throw new TicketApiError(`Ticket ${id} not found.`, "NOT_FOUND", 404);
  }

  const updated: Ticket = {
    ...existing,
    assigneeId: agentId,
    updatedAt: new Date().toISOString(),
  };

  ticketStore[index] = updated;
  return cloneTicket(updated);
}

export async function addInternalNote(
  id: string,
  note: string,
): Promise<Ticket> {
  await simulateLatency();
  maybeFailMutation();

  const trimmedNote = note.trim();
  if (!trimmedNote) {
    throw new TicketApiError(
      "Internal note cannot be empty.",
      "VALIDATION_ERROR",
      400,
    );
  }

  const index = ticketStore.findIndex((item) => item.id === id);
  if (index === -1) {
    throw new TicketApiError(`Ticket ${id} not found.`, "NOT_FOUND", 404);
  }

  const existing = ticketStore[index];
  if (!existing) {
    throw new TicketApiError(`Ticket ${id} not found.`, "NOT_FOUND", 404);
  }

  const now = new Date().toISOString();
  const newMessage: TicketMessage = {
    id: `${existing.id}-msg-${existing.messages.length + 1}`,
    ticketId: existing.id,
    author: "agent",
    body: trimmedNote,
    createdAt: now,
    isInternal: true,
  };

  const updated: Ticket = {
    ...existing,
    updatedAt: now,
    messages: [...existing.messages, newMessage],
  };

  ticketStore[index] = updated;
  return cloneTicket(updated);
}
