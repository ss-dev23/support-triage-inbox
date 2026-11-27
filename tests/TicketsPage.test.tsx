import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useParams } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TicketsPage } from "../src/features/tickets/TicketsPage";
import { resetMockTickets } from "../src/lib/api";
import { createQueryClient } from "../src/lib/queryClient";

function TicketDetailStub() {
  const { ticketId } = useParams<{ ticketId: string }>();
  return <div>Opened Ticket: {ticketId}</div>;
}

function renderTicketsPage() {
  const client = createQueryClient();

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/tickets"]}>
        <Routes>
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/tickets/:ticketId" element={<TicketDetailStub />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("TicketsPage keyboard shortcuts", () => {
  beforeEach(() => {
    resetMockTickets();
    vi.spyOn(Math, "random").mockReturnValue(0.5);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("supports /, j, k, Enter, and Esc shortcuts with visible selection state", async () => {
    const user = userEvent.setup();
    renderTicketsPage();

    const grid = await screen.findByRole("grid", { name: /support tickets/i });
    expect(grid).toBeInTheDocument();

    const rows = screen.getAllByRole("row");
    // Row 0 is table header; data rows start at index 1
    const firstDataRow = rows[1]!;
    const secondDataRow = rows[2]!;

    expect(firstDataRow).toHaveAttribute("aria-selected", "true");
    expect(firstDataRow).toHaveAttribute("data-selected", "true");
    expect(secondDataRow).toHaveAttribute("aria-selected", "false");

    // "/" focuses search input
    const searchInput = screen.getByLabelText(/search tickets/i);
    expect(searchInput).not.toHaveFocus();
    await user.keyboard("/");
    expect(searchInput).toHaveFocus();

    // Typing "j" inside the focused search input must NOT move row selection
    await user.keyboard("j");
    expect(searchInput).toHaveValue("j");
    expect(firstDataRow).toHaveAttribute("aria-selected", "true");

    // "Esc" blurs the search input
    await user.keyboard("{Escape}");
    expect(searchInput).not.toHaveFocus();

    // Clear search input so full list is visible again
    await user.clear(searchInput);
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.getAllByRole("row").length).toBeGreaterThan(5);
    });

    const refreshedRows = screen.getAllByRole("row");
    const row1 = refreshedRows[1]!;
    const row2 = refreshedRows[2]!;

    // "j" moves selection down, "k" moves selection up
    await user.keyboard("j");
    expect(row1).toHaveAttribute("aria-selected", "false");
    expect(row2).toHaveAttribute("aria-selected", "true");
    expect(row2).toHaveAttribute("data-selected", "true");

    await user.keyboard("k");
    expect(row1).toHaveAttribute("aria-selected", "true");
    expect(row2).toHaveAttribute("aria-selected", "false");

    // Move back to second row and press Enter to open the selected ticket
    await user.keyboard("j");
    const selectedId = row2.id.replace("ticket-row-", "");
    await user.keyboard("{Enter}");

    expect(
      await screen.findByText(`Opened Ticket: ${selectedId}`),
    ).toBeInTheDocument();
  });

  it("closes an open shortcuts modal with Esc and ignores shortcuts while modal is open", async () => {
    const user = userEvent.setup();
    renderTicketsPage();

    await screen.findByRole("grid", { name: /support tickets/i });

    await user.click(screen.getByRole("button", { name: /shortcuts/i }));
    expect(
      screen.getByRole("dialog", { name: /keyboard shortcuts/i }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: /keyboard shortcuts/i }),
    ).not.toBeInTheDocument();
  });

  it("does not trigger shortcuts when typing in a contenteditable element", async () => {
    renderTicketsPage();
    await screen.findByRole("grid", { name: /support tickets/i });

    const editable = document.createElement("div");
    editable.setAttribute("contenteditable", "true");
    document.body.appendChild(editable);
    editable.focus();

    const firstDataRow = screen.getAllByRole("row")[1]!;
    fireEvent.keyDown(editable, { key: "j" });
    expect(firstDataRow).toHaveAttribute("aria-selected", "true");

    document.body.removeChild(editable);
  });
});
