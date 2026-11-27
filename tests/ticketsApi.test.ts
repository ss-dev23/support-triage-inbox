import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addInternalNote,
  assignTicket,
  getAgents,
  getTicketById,
  getTickets,
  resetMockTickets,
  TicketApiError,
  updateTicketStatus,
} from "../src/lib/api";
import { MOCK_AGENTS } from "../src/mocks/agents";
import {
  INITIAL_MOCK_TICKETS,
  MOCK_REFERENCE_NOW_MS,
} from "../src/mocks/tickets";

describe("Mock data integrity", () => {
  it("provides 40 tickets, 6 agents, and 2-6 messages per ticket", () => {
    expect(INITIAL_MOCK_TICKETS).toHaveLength(40);
    expect(MOCK_AGENTS).toHaveLength(6);

    for (const ticket of INITIAL_MOCK_TICKETS) {
      expect(ticket.messages.length).toBeGreaterThanOrEqual(2);
      expect(ticket.messages.length).toBeLessThanOrEqual(6);
    }

    const unresolvedCount = INITIAL_MOCK_TICKETS.filter(
      (t) => t.status === "open" || t.status === "pending",
    ).length;
    const overdueCount = INITIAL_MOCK_TICKETS.filter(
      (t) =>
        (t.status === "open" || t.status === "pending") &&
        Date.parse(t.slaDueAt) < MOCK_REFERENCE_NOW_MS,
    ).length;
    const unassignedCount = INITIAL_MOCK_TICKETS.filter(
      (t) => t.assigneeId === null,
    ).length;
    const highOrUrgentCount = INITIAL_MOCK_TICKETS.filter(
      (t) => t.priority === "high" || t.priority === "urgent",
    ).length;

    expect(unresolvedCount).toBeGreaterThan(0);
    expect(overdueCount).toBeGreaterThan(0);
    expect(unassignedCount).toBeGreaterThan(0);
    expect(highOrUrgentCount).toBeGreaterThan(0);
  });
});

describe("Ticket API service", () => {
  beforeEach(() => {
    resetMockTickets();
    vi.spyOn(Math, "random").mockReturnValue(0.5); // bypass 10% failure by default
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches filtered tickets and agents", async () => {
    const [allTickets, agents, unassignedUrgent] = await Promise.all([
      getTickets(),
      getAgents(),
      getTickets({ assigneeId: "unassigned", priority: "urgent" }),
    ]);

    expect(allTickets).toHaveLength(40);
    expect(agents).toHaveLength(6);
    expect(unassignedUrgent.length).toBeGreaterThan(0);
    expect(
      unassignedUrgent.every(
        (t) => t.assigneeId === null && t.priority === "urgent",
      ),
    ).toBe(true);
  });

  it("fetches a single ticket by id and throws 404 for unknown id", async () => {
    const ticket = await getTicketById("TKT-1001");
    expect(ticket.id).toBe("TKT-1001");

    await expect(getTicketById("TKT-9999")).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });

  it("updates status, assigns an agent, and adds an internal note", async () => {
    const updatedStatus = await updateTicketStatus("TKT-1001", "pending");
    expect(updatedStatus.status).toBe("pending");

    const assigned = await assignTicket("TKT-1001", "agent-2");
    expect(assigned.assigneeId).toBe("agent-2");

    const withNote = await addInternalNote(
      "TKT-1001",
      "Investigating SAML certificate rotation with Okta admin.",
    );
    const lastMessage = withNote.messages[withNote.messages.length - 1];
    expect(lastMessage?.body).toContain("Investigating SAML certificate");
    expect(lastMessage?.isInternal).toBe(true);
    expect(lastMessage?.author).toBe("agent");
  });

  it("simulates random server failures on ~10% of mutations", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.05);

    await expect(
      updateTicketStatus("TKT-1001", "resolved"),
    ).rejects.toBeInstanceOf(TicketApiError);
    await expect(assignTicket("TKT-1001", "agent-1")).rejects.toMatchObject({
      code: "SERVER_ERROR",
      status: 503,
    });
    await expect(
      addInternalNote("TKT-1001", "Retry note"),
    ).rejects.toMatchObject({
      code: "SERVER_ERROR",
      status: 503,
    });
  });
});
