export type TicketStatus = "open" | "pending" | "resolved" | "closed";

export type TicketPriority = "low" | "medium" | "high" | "urgent";

export type MessageAuthor = "customer" | "agent" | "system";

export interface Agent {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  role: string;
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  author: MessageAuthor;
  body: string;
  createdAt: string;
  isInternal?: boolean;
  authorName?: string;
}

export interface Ticket {
  id: string;
  subject: string;
  customerName: string;
  customerEmail: string;
  status: TicketStatus;
  priority: TicketPriority;
  assigneeId: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  slaDueAt: string;
  messages: TicketMessage[];
}

export interface TicketFilters {
  status?: TicketStatus | "all";
  priority?: TicketPriority | "all";
  assigneeId?: string | "unassigned" | "all";
  tag?: string;
  search?: string;
  overdueOnly?: boolean;
}

export type ApiErrorCode = "NOT_FOUND" | "VALIDATION_ERROR" | "SERVER_ERROR";

export interface ApiErrorShape {
  message: string;
  code: ApiErrorCode;
  status: number;
}
