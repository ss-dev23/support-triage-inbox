import type {
  Agent,
  Ticket,
  TicketPriority,
  TicketStatus,
} from "../../types/ticket";

const STATUS_OPTIONS: ReadonlyArray<{ value: TicketStatus; label: string }> = [
  { value: "open", label: "Open" },
  { value: "pending", label: "Pending" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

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

function formatDateTime(iso: string): string {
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

interface TicketMetadataPanelProps {
  readonly ticket: Ticket;
  readonly agents: readonly Agent[];
  readonly isUpdatingStatus: boolean;
  readonly isUpdatingAssignee: boolean;
  readonly onStatusChange: (status: TicketStatus) => void;
  readonly onAssigneeChange: (agentId: string | null) => void;
}

export function TicketMetadataPanel({
  ticket,
  agents,
  isUpdatingStatus,
  isUpdatingAssignee,
  onStatusChange,
  onAssigneeChange,
}: TicketMetadataPanelProps) {
  const assignedAgent = agents.find((agent) => agent.id === ticket.assigneeId);

  return (
    <aside
      aria-label="Ticket properties and triage controls"
      className="space-y-6"
    >
      <section
        aria-labelledby="triage-controls-heading"
        className="rounded-lg border border-slate-200 bg-white p-5 space-y-4"
      >
        <h2
          id="triage-controls-heading"
          className="text-sm font-semibold text-slate-900"
        >
          Triage Controls
        </h2>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="ticket-status-select"
              className="block text-xs font-medium text-slate-600"
            >
              Status
            </label>
            {isUpdatingStatus ? (
              <span className="text-xs text-slate-500">Saving...</span>
            ) : null}
          </div>
          <select
            id="ticket-status-select"
            value={ticket.status}
            disabled={isUpdatingStatus}
            aria-busy={isUpdatingStatus ? "true" : "false"}
            onChange={(event) => {
              onStatusChange(event.target.value as TicketStatus);
            }}
            className="mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50 disabled:text-slate-500"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="ticket-assignee-select"
              className="block text-xs font-medium text-slate-600"
            >
              Assignee
            </label>
            {isUpdatingAssignee ? (
              <span className="text-xs text-slate-500">Saving...</span>
            ) : null}
          </div>
          <select
            id="ticket-assignee-select"
            value={ticket.assigneeId ?? ""}
            disabled={isUpdatingAssignee}
            aria-busy={isUpdatingAssignee ? "true" : "false"}
            onChange={(event) => {
              const value = event.target.value;
              onAssigneeChange(value === "" ? null : value);
            }}
            className="mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50 disabled:text-slate-500"
          >
            <option value="">Unassigned</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.name} ({agent.role})
              </option>
            ))}
          </select>

          <div className="mt-3 flex items-center gap-2.5 text-xs text-slate-600">
            {assignedAgent ? (
              <>
                <img
                  src={assignedAgent.avatarUrl}
                  alt={assignedAgent.name}
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 rounded-full shrink-0 bg-slate-200"
                />
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">
                    {assignedAgent.name}
                  </p>
                  <p className="text-slate-500 truncate">
                    {assignedAgent.role}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-slate-500">Currently unassigned</p>
            )}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="customer-details-heading"
        className="rounded-lg border border-slate-200 bg-white p-5 space-y-3"
      >
        <h2
          id="customer-details-heading"
          className="text-sm font-semibold text-slate-900"
        >
          Customer Details
        </h2>

        <dl className="space-y-2.5 text-sm">
          <div>
            <dt className="text-xs font-medium text-slate-500">Name</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {ticket.customerName}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Email</dt>
            <dd className="mt-0.5 font-mono text-xs text-slate-700 break-all">
              {ticket.customerEmail}
            </dd>
          </div>
        </dl>
      </section>

      <section
        aria-labelledby="ticket-metadata-heading"
        className="rounded-lg border border-slate-200 bg-white p-5 space-y-3"
      >
        <h2
          id="ticket-metadata-heading"
          className="text-sm font-semibold text-slate-900"
        >
          Ticket Metadata
        </h2>

        <dl className="space-y-2.5 text-sm">
          <div>
            <dt className="text-xs font-medium text-slate-500">Priority</dt>
            <dd
              className={`mt-0.5 text-sm ${PRIORITY_TEXT_CLASSES[ticket.priority]}`}
            >
              {PRIORITY_LABELS[ticket.priority]}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-slate-500">Tags</dt>
            <dd className="mt-0.5 text-xs text-slate-700">
              {ticket.tags.length > 0 ? (
                <span className="font-mono">{ticket.tags.join(" · ")}</span>
              ) : (
                <span className="text-slate-500">None</span>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-slate-500">Created</dt>
            <dd className="mt-0.5 font-mono text-xs text-slate-700 tabular-nums">
              {formatDateTime(ticket.createdAt)}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-slate-500">Last Updated</dt>
            <dd className="mt-0.5 font-mono text-xs text-slate-700 tabular-nums">
              {formatDateTime(ticket.updatedAt)}
            </dd>
          </div>
        </dl>
      </section>
    </aside>
  );
}
