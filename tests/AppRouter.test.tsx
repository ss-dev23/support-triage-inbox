import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AppRouter } from "../src/app/AppRouter";
import { createQueryClient } from "../src/lib/queryClient";

function renderWithProviders(initialEntry: string) {
  const client = createQueryClient();

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRouter />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("AppRouter", () => {
  it("redirects / to /tickets and renders the Support Triage Inbox heading", async () => {
    renderWithProviders("/");

    expect(
      screen.getByRole("heading", { level: 1, name: /support triage inbox/i }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("grid", { name: /support tickets/i }),
    ).toBeInTheDocument();
  });

  it("renders ticket detail route for /tickets/:ticketId", async () => {
    renderWithProviders("/tickets/TKT-1001");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /production sso login returning 403/i,
      }),
    ).toBeInTheDocument();
  });
});
