import { AlertCircle, ArrowLeft, RotateCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AppShell } from "../../components/AppShell";
import { ToastRegion, type ToastItem } from "../../components/ToastRegion";
import {
  useAddInternalNote,
  useAgents,
  useAssignTicket,
  useTicket,
  useUpdateTicketStatus,
} from "../../hooks/useTickets";
import { TicketApiError } from "../../lib/api";
import type {
  TicketMessage,
  TicketPriority,
  TicketStatus,
} from "../../types/ticket";
import { InternalNoteForm } from "./InternalNoteForm";
import { TicketMetadataPanel } from "./TicketMetadataPanel";

const STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Open",
  pending: "Pending",
  resolved: "Resolved",
  closed: "Closed",
};

const PRIORITY_LABELS: Record<TicketPriority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
};

function formatMessageTime(iso: string): string {
  const timestamp = Date.parse(iso);
  if (Number.isNaN(timestamp)) {
    return iso;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

function getMessageAuthorLabel(
  message: TicketMessage,
  customerName: string,
  assigneeName: string | undefined,
): { roleLabel: string; displayName: string } {
  if (message.isInternal) {
    return {
      roleLabel: "Internal Note · Agents only",
      displayName: message.authorName ?? assigneeName ?? "Support Agent",
    };
  }

  if (message.author === "customer") {
    return {
      roleLabel: "Customer",
      displayName: message.authorName ?? customerName,
    };
  }

  if (message.author === "system") {
    return {
      roleLabel: "System Event",
      displayName: "Triage Automation",
    };
  }

  return {
    roleLabel: "Support Agent",
    displayName: message.authorName ?? assigneeName ?? "Support Agent",
  };
}

export function TicketDetailPage() {
  const { ticketId = "" } = useParams<{ ticketId: string }>();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  const ticketQuery = useTicket(ticketId);
  const agentsQuery = useAgents();
  const updateStatusMutation = useUpdateTicketStatus(ticketId);
  const assignTicketMutation = useAssignTicket(ticketId);
  const addNoteMutation = useAddInternalNote(ticketId);

  const dismissToast = useCallback((id: string) => {
    const existingTimer = toastTimersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);

      if (toast.variant === "success") {
        const timer = setTimeout(() => {
          dismissToast(id);
        }, 4500);
        toastTimersRef.current.set(id, timer);
      }
    },
    [dismissToast],
  );

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const handleStatusChange = useCallback(
    async (nextStatus: TicketStatus) => {
      if (updateStatusMutation.isPending) {
        return;
      }

      try {
        await updateStatusMutation.mutateAsync(nextStatus);
        pushToast({
          variant: "success",
          title: "Status updated",
          description: `Ticket marked as ${STATUS_LABELS[nextStatus]}.`,
        });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unable to update ticket status.";
        pushToast({
          variant: "error",
          title: "Failed to update status",
          description: message,
          onRetry: () => {
            void handleStatusChange(nextStatus);
          },
        });
      }
    },
    [pushToast, updateStatusMutation],
  );

  const handleAssigneeChange = useCallback(
    async (nextAgentId: string | null) => {
      if (assignTicketMutation.isPending) {
        return;
      }

      try {
        await assignTicketMutation.mutateAsync(nextAgentId);
        const agentName =
          agentsQuery.data?.find((agent) => agent.id === nextAgentId)?.name ??
          "Unassigned";
        pushToast({
          variant: "success",
          title: "Assignee updated",
          description:
            nextAgentId === null
              ? "Ticket moved to unassigned queue."
              : `Ticket assigned to ${agentName}.`,
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unable to reassign ticket.";
        pushToast({
          variant: "error",
          title: "Failed to update assignee",
          description: message,
          onRetry: () => {
            void handleAssigneeChange(nextAgentId);
          },
        });
      }
    },
    [agentsQuery.data, assignTicketMutation, pushToast],
  );

  const handleAddInternalNote = useCallback(
    async (note: string): Promise<boolean> => {
      try {
        await addNoteMutation.mutateAsync(note);
        pushToast({
          variant: "success",
          title: "Internal note added",
          description: "Your note has been saved to the ticket thread.",
        });
        return true;
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unable to save internal note.";
        pushToast({
          variant: "error",
          title: "Failed to add internal note",
          description: message,
          onRetry: () => {
            void handleAddInternalNote(note);
          },
        });
        return false;
      }
    },
    [addNoteMutation, pushToast],
  );

  const sortedMessages = useMemo(() => {
    if (!ticketQuery.data) {
      return [];
    }
    return [...ticketQuery.data.messages].sort(
      (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
    );
  }, [ticketQuery.data]);

  const agents = agentsQuery.data ?? [];
  const ticket = ticketQuery.data;
  const assignedAgentName = agents.find(
    (agent) => agent.id === ticket?.assigneeId,
  )?.name;

  const isNotFound =
    ticketQuery.error instanceof TicketApiError &&
    ticketQuery.error.status === 404;

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Workspace <span aria-hidden="true">/</span>{" "}
            <Link
              to="/tickets"
              className="hover:text-slate-900 underline-offset-2 hover:underline"
            >
              Tickets
            </Link>{" "}
            <span aria-hidden="true">/</span>{" "}
            <span className="font-mono tabular-nums">
              {ticketId || "Unknown"}
            </span>
          </p>
        </div>

        <Link
          to="/tickets"
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Tickets</span>
        </Link>
      </div>

      {ticketQuery.isPending ? (
        <div
          role="status"
          aria-live="polite"
          className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
        >
          <span className="sr-only">Loading ticket details...</span>
          <div className="space-y-4">
            <div className="h-28 animate-pulse rounded-lg border border-slate-200 bg-white p-6" />
            <div className="h-64 animate-pulse rounded-lg border border-slate-200 bg-white p-6" />
          </div>
          <div className="h-80 animate-pulse rounded-lg border border-slate-200 bg-white p-6" />
        </div>
      ) : ticketQuery.isError || !ticket ? (
        <section
          role="alert"
          aria-labelledby="ticket-error-heading"
          className="rounded-lg border border-slate-200 bg-white p-8"
        >
          <div className="flex flex-col items-start gap-4 max-w-lg">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="space-y-1.5">
              <h1
                id="ticket-error-heading"
                className="text-lg font-semibold text-slate-900"
              >
                {isNotFound
                  ? `Ticket ${ticketId} not found`
                  : "Unable to load ticket"}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                {ticketQuery.error instanceof Error
                  ? ticketQuery.error.message
                  : "The requested ticket could not be retrieved."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!isNotFound ? (
                <button
                  type="button"
                  onClick={() => {
                    void ticketQuery.refetch();
                  }}
                  className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              ) : null}

              <Link
                to="/tickets"
                className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Tickets</span>
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          <header className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {ticket.id}
              </span>
              <span aria-hidden="true">·</span>
              <span>Status: {STATUS_LABELS[ticket.status]}</span>
              <span aria-hidden="true">·</span>
              <span>Priority: {PRIORITY_LABELS[ticket.priority]}</span>
              <span aria-hidden="true">·</span>
              <span>Assignee: {assignedAgentName ?? "Unassigned"}</span>
            </div>

            <h1 className="mt-2 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance">
              {ticket.subject}
            </h1>
          </header>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
            <div className="space-y-6 min-w-0">
              <section
                aria-labelledby="thread-heading"
                className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6"
              >
                <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
                  <h2
                    id="thread-heading"
                    className="text-base font-semibold text-slate-900"
                  >
                    Conversation Thread
                  </h2>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {sortedMessages.length}{" "}
                    {sortedMessages.length === 1 ? "message" : "messages"}
                  </span>
                </div>

                {sortedMessages.length === 0 ? (
                  <p className="py-8 text-sm text-slate-500">
                    No messages recorded on this ticket yet.
                  </p>
                ) : (
                  <ol className="mt-4 space-y-4">
                    {sortedMessages.map((message) => {
                      const { roleLabel, displayName } = getMessageAuthorLabel(
                        message,
                        ticket.customerName,
                        assignedAgentName,
                      );

                      const surfaceClasses = message.isInternal
                        ? "border-amber-200 bg-amber-50/70"
                        : message.author === "system"
                          ? "border-slate-200 bg-slate-50"
                          : "border-slate-200 bg-white";

                      return (
                        <li key={message.id}>
                          <article
                            className={`rounded-md border p-4 ${surfaceClasses}`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-slate-900">
                                  {displayName}
                                </span>
                                <span
                                  aria-hidden="true"
                                  className="text-slate-400"
                                >
                                  ·
                                </span>
                                <span className="text-slate-600">
                                  {roleLabel}
                                </span>
                              </div>
                              <time
                                dateTime={message.createdAt}
                                className="font-mono text-slate-500 tabular-nums"
                              >
                                {formatMessageTime(message.createdAt)}
                              </time>
                            </div>

                            <p className="mt-2.5 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                              {message.body}
                            </p>
                          </article>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>

              <InternalNoteForm
                isPending={addNoteMutation.isPending}
                onSubmitNote={handleAddInternalNote}
              />
            </div>

            <TicketMetadataPanel
              ticket={ticket}
              agents={agents}
              isUpdatingStatus={updateStatusMutation.isPending}
              isUpdatingAssignee={assignTicketMutation.isPending}
              onStatusChange={(status) => {
                void handleStatusChange(status);
              }}
              onAssigneeChange={(agentId) => {
                void handleAssigneeChange(agentId);
              }}
            />
          </div>
        </div>
      )}

      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </AppShell>
  );
}
