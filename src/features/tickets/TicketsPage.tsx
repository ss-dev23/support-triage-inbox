import { AlertCircle, Keyboard, RotateCw, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AppShell } from "../../components/AppShell";
import { useKeyboardShortcuts } from "../../hooks/useKeyboardShortcuts";
import { useAgents, useTickets } from "../../hooks/useTickets";
import type {
  TicketFilters,
  TicketPriority,
  TicketStatus,
} from "../../types/ticket";
import { KeyboardShortcutsModal } from "./KeyboardShortcutsModal";

const STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Open",
  pending: "Pending",
  resolved: "Resolved",
  closed: "Closed",
};

const STATUS_TEXT_CLASSES: Record<TicketStatus, string> = {
  open: "text-blue-700 font-semibold",
  pending: "text-amber-700 font-semibold",
  resolved: "text-emerald-700 font-semibold",
  closed: "text-slate-600 font-medium",
};

const PRIORITY_LABELS: Record<TicketPriority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
};

const PRIORITY_TEXT_CLASSES: Record<TicketPriority, string> = {
  urgent: "text-red-700 font-semibold",
  high: "text-amber-700 font-semibold",
  medium: "text-slate-800 font-medium",
  low: "text-slate-600 font-medium",
};

function formatShortDate(iso: string): string {
  const timestamp = Date.parse(iso);
  if (Number.isNaN(timestamp)) {
    return iso;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

export function TicketsPage() {
  const navigate = useNavigate();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<TicketStatus | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | "all">(
    "all",
  );
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState(false);

  const filters: TicketFilters = useMemo(
    () => ({
      search,
      status: statusFilter,
      priority: priorityFilter,
      assigneeId: assigneeFilter,
    }),
    [assigneeFilter, priorityFilter, search, statusFilter],
  );

  const ticketsQuery = useTickets(filters);
  const agentsQuery = useAgents();

  const tickets = useMemo(() => ticketsQuery.data ?? [], [ticketsQuery.data]);
  const agents = agentsQuery.data ?? [];

  const agentNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const agent of agents) {
      map.set(agent.id, agent.name);
    }
    return map;
  }, [agents]);

  const effectiveSelectedTicketId = useMemo(() => {
    if (tickets.length === 0) {
      return null;
    }
    if (
      selectedTicketId &&
      tickets.some((ticket) => ticket.id === selectedTicketId)
    ) {
      return selectedTicketId;
    }
    return tickets[0]?.id ?? null;
  }, [selectedTicketId, tickets]);

  const selectedIndex = useMemo(() => {
    if (!effectiveSelectedTicketId) {
      return -1;
    }
    return tickets.findIndex(
      (ticket) => ticket.id === effectiveSelectedTicketId,
    );
  }, [effectiveSelectedTicketId, tickets]);

  useEffect(() => {
    if (!effectiveSelectedTicketId) {
      return;
    }
    const rowElement = rowRefs.current.get(effectiveSelectedTicketId);
    rowElement?.scrollIntoView?.({ block: "nearest" });
  }, [effectiveSelectedTicketId]);

  const moveSelection = useCallback(
    (delta: number) => {
      if (tickets.length === 0) {
        return;
      }
      const currentIndex = selectedIndex === -1 ? 0 : selectedIndex;
      const nextIndex = Math.max(
        0,
        Math.min(tickets.length - 1, currentIndex + delta),
      );
      const nextTicket = tickets[nextIndex];
      if (nextTicket) {
        setSelectedTicketId(nextTicket.id);
      }
    },
    [selectedIndex, tickets],
  );

  const openSelectedTicket = useCallback(() => {
    if (!effectiveSelectedTicketId) {
      return;
    }
    navigate(`/tickets/${effectiveSelectedTicketId}`);
  }, [effectiveSelectedTicketId, navigate]);

  const handleEscape = useCallback(() => {
    if (isShortcutsModalOpen) {
      setIsShortcutsModalOpen(false);
      return;
    }

    if (
      searchInputRef.current &&
      document.activeElement === searchInputRef.current
    ) {
      searchInputRef.current.blur();
    }
  }, [isShortcutsModalOpen]);

  const shortcuts = useMemo(
    () => [
      {
        key: "/",
        enabled: !isShortcutsModalOpen,
        handler: () => {
          searchInputRef.current?.focus();
        },
      },
      {
        key: "j",
        enabled: !isShortcutsModalOpen,
        handler: () => {
          moveSelection(1);
        },
      },
      {
        key: "k",
        enabled: !isShortcutsModalOpen,
        handler: () => {
          moveSelection(-1);
        },
      },
      {
        key: "Enter",
        enabled: !isShortcutsModalOpen && effectiveSelectedTicketId !== null,
        ignoreInteractiveElements: true,
        handler: () => {
          openSelectedTicket();
        },
      },
      {
        key: "Escape",
        allowInInput: true,
        handler: () => {
          handleEscape();
        },
      },
    ],
    [
      effectiveSelectedTicketId,
      handleEscape,
      isShortcutsModalOpen,
      moveSelection,
      openSelectedTicket,
    ],
  );

  useKeyboardShortcuts(shortcuts);

  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    priorityFilter !== "all" ||
    assigneeFilter !== "all";

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setPriorityFilter("all");
    setAssigneeFilter("all");
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Workspace <span aria-hidden="true">/</span> Tickets
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Support Triage Inbox
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Review incoming support requests, filter by priority or owner, and
            triage with keyboard navigation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsShortcutsModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Shortcuts</span>
        </button>
      </div>

      <section
        aria-label="Ticket filters"
        className="mb-4 rounded-lg border border-slate-200 bg-white p-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_160px_160px_200px]">
          <div>
            <label htmlFor="ticket-search-input" className="sr-only">
              Search tickets
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                id="ticket-search-input"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search ID, subject, customer, or tag (press /)"
                className="block w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-status-select" className="sr-only">
              Filter by status
            </label>
            <select
              id="filter-status-select"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as TicketStatus | "all")
              }
              className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="all">All statuses</option>
              <option value="open">Open</option>
              <option value="pending">Pending</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-priority-select" className="sr-only">
              Filter by priority
            </label>
            <select
              id="filter-priority-select"
              value={priorityFilter}
              onChange={(event) =>
                setPriorityFilter(event.target.value as TicketPriority | "all")
              }
              className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="all">All priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-assignee-select" className="sr-only">
              Filter by assignee
            </label>
            <select
              id="filter-assignee-select"
              value={assigneeFilter}
              onChange={(event) => setAssigneeFilter(event.target.value)}
              className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="all">All assignees</option>
              <option value="unassigned">Unassigned</option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {ticketsQuery.isPending ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-200"
        >
          <span className="sr-only">Loading tickets...</span>
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-14 animate-pulse px-4 py-3" />
          ))}
        </div>
      ) : ticketsQuery.isError ? (
        <section
          role="alert"
          aria-labelledby="tickets-error-heading"
          className="rounded-lg border border-slate-200 bg-white p-8"
        >
          <div className="flex flex-col items-start gap-4 max-w-lg">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2
                id="tickets-error-heading"
                className="text-base font-semibold text-slate-900"
              >
                Unable to load tickets
              </h2>
              <p className="text-sm text-slate-600">
                {ticketsQuery.error instanceof Error
                  ? ticketsQuery.error.message
                  : "An unexpected error occurred while fetching tickets."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                void ticketsQuery.refetch();
              }}
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        </section>
      ) : tickets.length === 0 ? (
        <section
          aria-labelledby="tickets-empty-heading"
          className="rounded-lg border border-slate-200 bg-white p-8 text-center"
        >
          <h2
            id="tickets-empty-heading"
            className="text-base font-semibold text-slate-900"
          >
            No matching tickets
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Try adjusting your search terms or clearing active filters.
          </p>
          {hasActiveFilters ? (
            <div className="mt-4">
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          ) : null}
        </section>
      ) : (
        <section
          aria-label="Ticket queue"
          className="rounded-lg border border-slate-200 bg-white overflow-hidden"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-4 py-3 text-xs text-slate-600">
            <span className="font-mono tabular-nums">
              {tickets.length} {tickets.length === 1 ? "ticket" : "tickets"}
            </span>
            <p className="hidden sm:block text-slate-500">
              <kbd className="font-mono text-slate-700">/</kbd> search{" "}
              <span aria-hidden="true">·</span>{" "}
              <kbd className="font-mono text-slate-700">j</kbd>/
              <kbd className="font-mono text-slate-700">k</kbd> move{" "}
              <span aria-hidden="true">·</span>{" "}
              <kbd className="font-mono text-slate-700">Enter</kbd> open{" "}
              <span aria-hidden="true">·</span>{" "}
              <kbd className="font-mono text-slate-700">Esc</kbd> clear focus
            </p>
          </div>

          <div className="overflow-x-auto">
            <table
              role="grid"
              aria-label="Support tickets"
              aria-activedescendant={
                effectiveSelectedTicketId
                  ? `ticket-row-${effectiveSelectedTicketId}`
                  : undefined
              }
              className="w-full border-collapse text-left text-sm"
            >
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th scope="col" className="px-4 py-2.5 whitespace-nowrap">
                    ID
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    Subject
                  </th>
                  <th scope="col" className="px-4 py-2.5 whitespace-nowrap">
                    Customer
                  </th>
                  <th scope="col" className="px-4 py-2.5 whitespace-nowrap">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-2.5 whitespace-nowrap">
                    Priority
                  </th>
                  <th scope="col" className="px-4 py-2.5 whitespace-nowrap">
                    Assignee
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-2.5 text-right whitespace-nowrap"
                  >
                    Updated
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {tickets.map((ticket) => {
                  const isSelected = ticket.id === effectiveSelectedTicketId;
                  const assigneeName = ticket.assigneeId
                    ? (agentNameById.get(ticket.assigneeId) ?? "Assigned")
                    : "Unassigned";

                  return (
                    <tr
                      key={ticket.id}
                      id={`ticket-row-${ticket.id}`}
                      ref={(node) => {
                        if (node) {
                          rowRefs.current.set(ticket.id, node);
                        } else {
                          rowRefs.current.delete(ticket.id);
                        }
                      }}
                      role="row"
                      aria-selected={isSelected}
                      data-selected={isSelected ? "true" : "false"}
                      onClick={() => setSelectedTicketId(ticket.id)}
                      onDoubleClick={() => navigate(`/tickets/${ticket.id}`)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-blue-50/90 ring-1 ring-inset ring-blue-600"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="px-4 py-3 font-mono text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                        {ticket.id}
                      </td>
                      <td className="px-4 py-3 min-w-[260px]">
                        <Link
                          to={`/tickets/${ticket.id}`}
                          className="font-medium text-slate-900 hover:text-blue-700 hover:underline underline-offset-2"
                        >
                          {ticket.subject}
                        </Link>
                        {ticket.tags.length > 0 ? (
                          <p className="mt-0.5 font-mono text-xs text-slate-500">
                            {ticket.tags.join(" · ")}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                        {ticket.customerName}
                      </td>
                      <td
                        className={`px-4 py-3 text-xs whitespace-nowrap ${STATUS_TEXT_CLASSES[ticket.status]}`}
                      >
                        {STATUS_LABELS[ticket.status]}
                      </td>
                      <td
                        className={`px-4 py-3 text-xs whitespace-nowrap ${PRIORITY_TEXT_CLASSES[ticket.priority]}`}
                      >
                        {PRIORITY_LABELS[ticket.priority]}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                        {assigneeName}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatShortDate(ticket.updatedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <KeyboardShortcutsModal
        isOpen={isShortcutsModalOpen}
        onClose={() => setIsShortcutsModalOpen(false)}
      />
    </AppShell>
  );
}
