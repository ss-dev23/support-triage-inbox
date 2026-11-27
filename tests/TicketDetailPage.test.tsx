import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TicketDetailPage } from "../src/features/tickets/TicketDetailPage";
import { resetMockTickets } from "../src/lib/api";
import * as api from "../src/lib/api";
import { createQueryClient } from "../src/lib/queryClient";

function renderTicketDetail(ticketId: string) {
  const client = createQueryClient();

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/tickets/${ticketId}`]}>
        <Routes>
          <Route path="/tickets" element={<div>Ticket List View</div>} />
          <Route path="/tickets/:ticketId" element={<TicketDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("TicketDetailPage", () => {
  beforeEach(() => {
    resetMockTickets();
    vi.spyOn(Math, "random").mockReturnValue(0.5);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("displays ticket metadata and messages in chronological order", async () => {
    renderTicketDetail("TKT-1001");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /production sso login returning 403/i,
      }),
    ).toBeInTheDocument();

    const metadataAside = screen.getByRole("complementary", {
      name: /ticket properties and triage controls/i,
    });
    expect(within(metadataAside).getByText("Elena Vance")).toBeInTheDocument();
    expect(
      within(metadataAside).getByText("evance@northstar-logistics.example"),
    ).toBeInTheDocument();
    expect(
      within(metadataAside).getByText("sso · auth · enterprise"),
    ).toBeInTheDocument();

    const threadSection = screen.getByRole("region", {
      name: /conversation thread/i,
    });
    const listItems = within(threadSection).getAllByRole("listitem");
    expect(listItems).toHaveLength(3);
    expect(listItems[0]).toHaveTextContent(/08:15 UTC/i);
    expect(listItems[1]).toHaveTextContent(/SLA breached/i);
    expect(listItems[2]).toHaveTextContent(/decoded SAML response/i);
  });

  it("1. Successful status change updates UI optimistically, prevents duplicate submissions, and persists", async () => {
    const user = userEvent.setup();
    const originalUpdate = api.updateTicketStatus;

    let manualResolve!: (
      ticket: Awaited<ReturnType<typeof originalUpdate>>,
    ) => void;
    const updateSpy = vi
      .spyOn(api, "updateTicketStatus")
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            manualResolve = resolve;
          }),
      );

    renderTicketDetail("TKT-1001");

    const statusSelect = await screen.findByLabelText(/status/i);
    expect(statusSelect).toHaveValue("open");

    await user.selectOptions(statusSelect, "pending");

    // Immediately updated optimistically before API resolves, and disabled to prevent duplicate submissions
    await waitFor(() => {
      expect(statusSelect).toHaveValue("pending");
      expect(statusSelect).toBeDisabled();
    });
    expect(screen.getByText("Status: Pending")).toBeInTheDocument();
    expect(updateSpy).toHaveBeenCalledTimes(1);

    const updatedTicket = await originalUpdate("TKT-1001", "pending");
    manualResolve(updatedTicket);

    expect(await screen.findByText(/status updated/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(statusSelect).toBeEnabled();
    });
    expect(statusSelect).toHaveValue("pending");
  });

  it("2. Failed status change rolls back optimistic UI and displays an error toast with Retry", async () => {
    const user = userEvent.setup();
    const randomSpy = vi.spyOn(Math, "random").mockReturnValue(0.5);

    renderTicketDetail("TKT-1001");
    const statusSelect = await screen.findByLabelText(/status/i);
    expect(statusSelect).toHaveValue("open");

    let rejectMutation!: (error: Error) => void;
    const updateSpy = vi
      .spyOn(api, "updateTicketStatus")
      .mockImplementationOnce(
        () =>
          new Promise((_resolve, reject) => {
            rejectMutation = reject;
          }),
      );

    await user.selectOptions(statusSelect, "resolved");

    // Optimistic state is active while request is in flight
    await waitFor(() => {
      expect(statusSelect).toHaveValue("resolved");
      expect(statusSelect).toBeDisabled();
    });
    expect(screen.getByText("Status: Resolved")).toBeInTheDocument();

    // Simulate API failure
    randomSpy.mockReturnValue(0.05);
    rejectMutation(
      new api.TicketApiError(
        "Temporary server error while updating ticket. Please retry.",
        "SERVER_ERROR",
        503,
      ),
    );

    // Rolled back to previous status + error toast with Retry
    expect(
      await screen.findByText(/failed to update status/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /retry/i })).toBeInTheDocument();
    await waitFor(() => {
      expect(statusSelect).toHaveValue("open");
      expect(statusSelect).toBeEnabled();
    });
    expect(screen.getByText("Status: Open")).toBeInTheDocument();
    expect(updateSpy).toHaveBeenCalledTimes(1);
  });

  it("3. Retry after failure re-submits, updates optimistically, and succeeds", async () => {
    const user = userEvent.setup();
    const randomSpy = vi.spyOn(Math, "random").mockReturnValue(0.5);

    renderTicketDetail("TKT-1001");
    const statusSelect = await screen.findByLabelText(/status/i);

    // First attempt triggers simulated 10% failure
    randomSpy.mockReturnValue(0.05);
    await user.selectOptions(statusSelect, "resolved");

    const retryButton = await screen.findByRole("button", { name: /retry/i });
    expect(statusSelect).toHaveValue("open");

    // Recover on retry
    randomSpy.mockReturnValue(0.5);
    await user.click(retryButton);

    await waitFor(() => {
      expect(statusSelect).toHaveValue("resolved");
    });
    expect(await screen.findByText(/status updated/i)).toBeInTheDocument();
    expect(screen.getByText("Status: Resolved")).toBeInTheDocument();
  });

  it("optimistically updates assignee, rolls back on failure, and recovers on retry", async () => {
    const user = userEvent.setup();
    const randomSpy = vi.spyOn(Math, "random").mockReturnValue(0.5);

    renderTicketDetail("TKT-1001");
    const assigneeSelect = await screen.findByLabelText(/assignee/i);
    expect(assigneeSelect).toHaveValue("");

    // Fail first assignment
    randomSpy.mockReturnValue(0.05);
    await user.selectOptions(assigneeSelect, "agent-2");

    const retryButton = await screen.findByRole("button", { name: /retry/i });
    expect(screen.getByText(/failed to update assignee/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(assigneeSelect).toHaveValue("");
    });

    // Retry succeeds
    randomSpy.mockReturnValue(0.5);
    await user.click(retryButton);

    expect(await screen.findByText(/assignee updated/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(assigneeSelect).toHaveValue("agent-2");
    });
  });

  it("validates the internal note form with Zod and submits valid notes", async () => {
    const user = userEvent.setup();
    renderTicketDetail("TKT-1001");

    const submitButton = await screen.findByRole("button", {
      name: /add internal note/i,
    });
    await user.click(submitButton);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /please enter an internal note/i,
    );

    const textarea = screen.getByLabelText(/^note$/i);
    await user.type(textarea, "Verified SAML metadata rotation with customer.");
    await user.click(submitButton);

    expect(await screen.findByText(/internal note added/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(textarea).toHaveValue("");
    });
    expect(
      screen.getByText(/verified saml metadata rotation/i),
    ).toBeInTheDocument();
  });

  it("renders not-found error state and navigates back to /tickets", async () => {
    const user = userEvent.setup();
    renderTicketDetail("TKT-9999");

    expect(
      await screen.findByRole("heading", {
        name: /ticket tkt-9999 not found/i,
      }),
    ).toBeInTheDocument();

    const backLinks = screen.getAllByRole("link", { name: /back to tickets/i });
    expect(backLinks.length).toBeGreaterThan(0);
    await user.click(backLinks[0]!);
    expect(screen.getByText("Ticket List View")).toBeInTheDocument();
  });
});
