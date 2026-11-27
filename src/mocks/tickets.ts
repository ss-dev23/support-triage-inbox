import type {
  MessageAuthor,
  Ticket,
  TicketMessage,
  TicketPriority,
  TicketStatus,
} from "../types/ticket";

interface TicketSeed {
  subject: string;
  customerName: string;
  customerEmail: string;
  status: TicketStatus;
  priority: TicketPriority;
  assigneeId: string | null;
  tags: string[];
  createdHoursAgo: number;
  updatedHoursAgo: number;
  slaOffsetHours: number; // negative = overdue
  messages: Array<{
    author: MessageAuthor;
    body: string;
    hoursAfterCreated: number;
    isInternal?: boolean;
  }>;
}

// Reference timestamp aligned with project baseline (2026-11-27T11:30:00Z)
export const MOCK_REFERENCE_NOW_MS = Date.parse("2026-11-27T11:30:00.000Z");

function isoFromOffset(baseMs: number, offsetHours: number): string {
  return new Date(baseMs + offsetHours * 3_600_000).toISOString();
}

const TICKET_SEEDS: TicketSeed[] = [
  {
    subject: "Production SSO login returning 403 for SAML assertion",
    customerName: "Elena Vance",
    customerEmail: "evance@northstar-logistics.example",
    status: "open",
    priority: "urgent",
    assigneeId: null,
    tags: ["sso", "auth", "enterprise"],
    createdHoursAgo: 38,
    updatedHoursAgo: 4,
    slaOffsetHours: -14,
    messages: [
      {
        author: "customer",
        body: "Our entire operations team is blocked from signing in via Okta SAML since 08:15 UTC. The callback endpoint returns HTTP 403.",
        hoursAfterCreated: 0,
      },
      {
        author: "system",
        body: "Ticket flagged as SLA breached. Priority escalated to urgent due to enterprise account tier.",
        hoursAfterCreated: 12,
      },
      {
        author: "customer",
        body: "Attaching the decoded SAML response header from our Okta admin console. Let us know if the X.509 certificate fingerprint rotated.",
        hoursAfterCreated: 34,
      },
    ],
  },
  {
    subject: "Duplicate invoice charge for November annual seat renewal",
    customerName: "Marcus Holloway",
    customerEmail: "mholloway@civicpulse.example",
    status: "open",
    priority: "high",
    assigneeId: "agent-4",
    tags: ["billing", "refund", "invoice"],
    createdHoursAgo: 52,
    updatedHoursAgo: 6,
    slaOffsetHours: -10,
    messages: [
      {
        author: "customer",
        body: "We were billed twice for invoice #INV-88412 ($4,200 each) on our corporate card this morning.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Hi Marcus, I see two authorization attempts in our payment ledger. Confirming with our billing processor whether one is a pending hold.",
        hoursAfterCreated: 5,
      },
      {
        author: "agent",
        body: "Checked Stripe settlement logs: both charges settled. Preparing credit memo and refund request.",
        hoursAfterCreated: 18,
        isInternal: true,
      },
      {
        author: "customer",
        body: "Finance needs confirmation of the refund transaction ID before Friday close.",
        hoursAfterCreated: 46,
      },
    ],
  },
  {
    subject: "Webhook deliveries failing with TLS handshake timeout",
    customerName: "Priya Nair",
    customerEmail: "priya@veridianhealth.example",
    status: "pending",
    priority: "high",
    assigneeId: "agent-3",
    tags: ["webhooks", "api", "tls"],
    createdHoursAgo: 64,
    updatedHoursAgo: 9,
    slaOffsetHours: -18,
    messages: [
      {
        author: "customer",
        body: "Since yesterday afternoon, order.updated webhooks are failing with a TLS handshake timeout against our eu-central ingress.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "We inspected our outbound worker logs and see your endpoint closing the socket before ServerHello completes. Could you verify TLS 1.3 cipher support?",
        hoursAfterCreated: 8,
      },
      {
        author: "system",
        body: "Response SLA deadline passed while awaiting customer verification.",
        hoursAfterCreated: 46,
      },
      {
        author: "customer",
        body: "Our infra team updated the ingress rules and re-enabled TLS 1.2/1.3 fallback. Can you trigger a test delivery?",
        hoursAfterCreated: 55,
      },
    ],
  },
  {
    subject: "CSV export truncating rows past 10,000 records",
    customerName: "Daniel Mercer",
    customerEmail: "dmercer@redwoodanalytics.example",
    status: "open",
    priority: "high",
    assigneeId: null,
    tags: ["export", "reporting", "bug"],
    createdHoursAgo: 30,
    updatedHoursAgo: 2,
    slaOffsetHours: -6,
    messages: [
      {
        author: "customer",
        body: "When exporting our Q4 audit log (42,500 rows), the downloaded CSV stops cleanly at row 10,000 with no error banner.",
        hoursAfterCreated: 0,
      },
      {
        author: "system",
        body: "Automated check detected large-dataset export threshold trigger on workspace ws_9021.",
        hoursAfterCreated: 1,
      },
      {
        author: "customer",
        body: "Is there an async export endpoint we can call via API in the meantime?",
        hoursAfterCreated: 28,
      },
    ],
  },
  {
    subject: "Unable to invite new workspace administrators",
    customerName: "Claire Dubois",
    customerEmail: "cdubois@atelier-lumiere.example",
    status: "open",
    priority: "medium",
    assigneeId: null,
    tags: ["permissions", "onboarding"],
    createdHoursAgo: 18,
    updatedHoursAgo: 5,
    slaOffsetHours: 6,
    messages: [
      {
        author: "customer",
        body: 'Clicking "Send Invite" on the Team Settings page shows a spinner and resets the email field without sending.',
        hoursAfterCreated: 0,
      },
      {
        author: "customer",
        body: "Tested in both Chrome and Firefox; browser console shows HTTP 422 on POST /api/invites.",
        hoursAfterCreated: 13,
      },
    ],
  },
  {
    subject: "API rate limit headers missing on /v2/events endpoint",
    customerName: "Kenji Takahashi",
    customerEmail: "kenji@kuroda-robotics.example",
    status: "pending",
    priority: "medium",
    assigneeId: "agent-2",
    tags: ["api", "rate-limit"],
    createdHoursAgo: 44,
    updatedHoursAgo: 12,
    slaOffsetHours: -4,
    messages: [
      {
        author: "customer",
        body: "Our ingestion workers rely on X-RateLimit-Remaining, which disappeared from /v2/events responses after Tuesday.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Reproduced this on staging. The edge gateway config stripped custom X-RateLimit headers on POST routes.",
        hoursAfterCreated: 14,
      },
      {
        author: "agent",
        body: "Linked engineering ticket ENG-4412; patch scheduled for next rollout window.",
        hoursAfterCreated: 20,
        isInternal: true,
      },
      {
        author: "agent",
        body: "We deployed a fix to US-West. Could you confirm whether headers are appearing in your logs now?",
        hoursAfterCreated: 32,
      },
    ],
  },
  {
    subject: "2FA recovery codes rejected after phone replacement",
    customerName: "Samuel Okafor",
    customerEmail: "sokafor@lagospay.example",
    status: "open",
    priority: "urgent",
    assigneeId: "agent-1",
    tags: ["security", "2fa", "account-access"],
    createdHoursAgo: 15,
    updatedHoursAgo: 1,
    slaOffsetHours: -3,
    messages: [
      {
        author: "customer",
        body: "I replaced my mobile device and none of my saved backup recovery codes are accepted on the 2FA prompt.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Hi Samuel, for security we need identity verification from your workspace owner before resetting MFA.",
        hoursAfterCreated: 4,
      },
      {
        author: "customer",
        body: "Our workspace owner (Amina) just emailed security verification from her corporate domain.",
        hoursAfterCreated: 14,
      },
    ],
  },
  {
    subject: "Billing contact email update for tax receipts",
    customerName: "Laura Lindqvist",
    customerEmail: "laura@nordicgrid.example",
    status: "resolved",
    priority: "low",
    assigneeId: "agent-4",
    tags: ["billing", "account"],
    createdHoursAgo: 96,
    updatedHoursAgo: 70,
    slaOffsetHours: 24,
    messages: [
      {
        author: "customer",
        body: "Please update our billing receipt recipient from ap-old@nordicgrid.example to finance@nordicgrid.example.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Updated the primary billing contact and re-sent the October VAT receipt to finance@nordicgrid.example.",
        hoursAfterCreated: 6,
      },
      {
        author: "customer",
        body: "Confirmed receipt arrived in our finance inbox. Thanks!",
        hoursAfterCreated: 26,
      },
    ],
  },
  {
    subject: "Dashboard date filter resets when switching browser tabs",
    customerName: "Hannah Goldberg",
    customerEmail: "hgoldberg@beaconmedia.example",
    status: "open",
    priority: "low",
    assigneeId: "agent-5",
    tags: ["ui", "bug", "analytics"],
    createdHoursAgo: 22,
    updatedHoursAgo: 8,
    slaOffsetHours: 26,
    messages: [
      {
        author: "customer",
        body: "Every time I switch to another browser tab and return, the custom 30-day date range resets to Last 7 Days.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Thanks for reporting this! Likely caused by query refetch resetting local filter state on window focus.",
        hoursAfterCreated: 14,
      },
    ],
  },
  {
    subject: "Custom domain SSL certificate stuck in provisioning",
    customerName: "Tariq Al-Mansoor",
    customerEmail: "tariq@oasiscloud.example",
    status: "open",
    priority: "high",
    assigneeId: null,
    tags: ["ssl", "dns", "onboarding"],
    createdHoursAgo: 28,
    updatedHoursAgo: 3,
    slaOffsetHours: -4,
    messages: [
      {
        author: "customer",
        body: 'We added the CNAME record 24 hours ago for support.oasiscloud.example, yet the portal still shows "Pending DNS validation".',
        hoursAfterCreated: 0,
      },
      {
        author: "system",
        body: "DNS TXT/CNAME verification check failed: CAA record restricts issuance to letsencrypt.org only.",
        hoursAfterCreated: 6,
      },
      {
        author: "customer",
        body: "Added the requested CAA record for pki.goog as well. Please re-run provisioning.",
        hoursAfterCreated: 25,
      },
    ],
  },
  {
    subject: "Mobile Safari overlapping sticky footer on ticket reply box",
    customerName: "Rebecca Chen",
    customerEmail: "rchen@harborfreight.example",
    status: "closed",
    priority: "medium",
    assigneeId: "agent-5",
    tags: ["mobile", "ui", "bug"],
    createdHoursAgo: 168,
    updatedHoursAgo: 120,
    slaOffsetHours: 48,
    messages: [
      {
        author: "customer",
        body: "On iOS Safari 18, the reply submit button sits behind the bottom navigation bar in portrait view.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Confirmed on iPhone 15 Safari. We shipped a safe-area-inset padding fix in release 2.14.3.",
        hoursAfterCreated: 28,
      },
      {
        author: "customer",
        body: "Verified after refreshing—button is now completely visible.",
        hoursAfterCreated: 46,
      },
      {
        author: "system",
        body: "Ticket automatically closed 48 hours after resolution confirmation.",
        hoursAfterCreated: 48,
      },
    ],
  },
  {
    subject: "Audit log retention upgrade quote for 365 days",
    customerName: "Victor Reyes",
    customerEmail: "vreyes@summitfin.example",
    status: "pending",
    priority: "medium",
    assigneeId: "agent-6",
    tags: ["enterprise", "compliance", "billing"],
    createdHoursAgo: 40,
    updatedHoursAgo: 16,
    slaOffsetHours: 8,
    messages: [
      {
        author: "customer",
        body: "Our compliance audit requires 365-day immutable audit log retention starting next quarter. Can you share add-on pricing?",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Hi Victor, I have sent the Enterprise Compliance Add-on order form to your procurement team for signature.",
        hoursAfterCreated: 24,
      },
    ],
  },
  {
    subject:
      "Slack integration posting duplicate notifications on status change",
    customerName: "Nadia Kowalski",
    customerEmail: "nadia@pixelcraft.example",
    status: "open",
    priority: "high",
    assigneeId: "agent-2",
    tags: ["integrations", "slack", "bug"],
    createdHoursAgo: 35,
    updatedHoursAgo: 7,
    slaOffsetHours: -5,
    messages: [
      {
        author: "customer",
        body: "Whenever an agent marks a ticket resolved, #support-alerts receives two identical Slack messages 2 seconds apart.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Checking your workspace webhook subscriptions—it looks like two Slack app installations are connected to the same channel.",
        hoursAfterCreated: 12,
      },
      {
        author: "customer",
        body: "Only one Slack integration shows in Settings > Integrations on our end.",
        hoursAfterCreated: 28,
      },
    ],
  },
  {
    subject: "Request to merge two legacy customer organizations",
    customerName: "Owen Gallagher",
    customerEmail: "owen@cloverhealth.example",
    status: "resolved",
    priority: "low",
    assigneeId: "agent-6",
    tags: ["data-migration", "onboarding"],
    createdHoursAgo: 110,
    updatedHoursAgo: 62,
    slaOffsetHours: 30,
    messages: [
      {
        author: "customer",
        body: "Following our acquisition, we need workspace org_441 merged into org_112 while preserving historical ticket IDs.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Scheduled the background migration script for Saturday 02:00 UTC maintenance window.",
        hoursAfterCreated: 22,
      },
      {
        author: "agent",
        body: "Migration completed with 1,428 tickets transferred and zero broken references.",
        hoursAfterCreated: 48,
      },
    ],
  },
  {
    subject: "Slow search query latency when filtering by multiple tags",
    customerName: "Aisha Mohammed",
    customerEmail: "aisha@crescentlabs.example",
    status: "open",
    priority: "high",
    assigneeId: "agent-3",
    tags: ["performance", "search", "api"],
    createdHoursAgo: 49,
    updatedHoursAgo: 4,
    slaOffsetHours: -9,
    messages: [
      {
        author: "customer",
        body: "Searching with 3+ tags across our 80k ticket archive takes 14–18 seconds and occasionally times out.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Identified missing GIN composite index on tag arrays for workspaces exceeding 50k rows.",
        hoursAfterCreated: 19,
        isInternal: true,
      },
      {
        author: "agent",
        body: "We have reproduced the query plan bottleneck and are applying an index optimization to your shard.",
        hoursAfterCreated: 31,
      },
      {
        author: "customer",
        body: "Appreciate the update—let us know once the index build completes.",
        hoursAfterCreated: 45,
      },
    ],
  },
  {
    subject: "Sandbox API key still pointing to production webhook queue",
    customerName: "Lucas Meyer",
    customerEmail: "lmeyer@rheinwerk.example",
    status: "open",
    priority: "urgent",
    assigneeId: null,
    tags: ["security", "api", "sandbox"],
    createdHoursAgo: 19,
    updatedHoursAgo: 1,
    slaOffsetHours: -7,
    messages: [
      {
        author: "customer",
        body: "Test events created with our sk_test_ key just triggered live production notifications to customers.",
        hoursAfterCreated: 0,
      },
      {
        author: "system",
        body: "Urgent security-tagged ticket routed to unowned urgent queue.",
        hoursAfterCreated: 1,
      },
      {
        author: "customer",
        body: "We paused our automated test suite immediately. Please advise as soon as someone is investigating.",
        hoursAfterCreated: 18,
      },
    ],
  },
  {
    subject: "Need SOC 2 Type II report for vendor security review",
    customerName: "Grace Park",
    customerEmail: "gpark@clearwatercapital.example",
    status: "closed",
    priority: "low",
    assigneeId: "agent-1",
    tags: ["security", "compliance"],
    createdHoursAgo: 200,
    updatedHoursAgo: 150,
    slaOffsetHours: 72,
    messages: [
      {
        author: "customer",
        body: "Could you provide access to your latest SOC 2 Type II report under our existing NDA?",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Shared access to our Trust Portal with your corporate email address.",
        hoursAfterCreated: 16,
      },
      {
        author: "customer",
        body: "Downloaded successfully. Thank you!",
        hoursAfterCreated: 50,
      },
    ],
  },
  {
    subject: "Bulk status update fails silently for >50 selected tickets",
    customerName: "Ethan Wright",
    customerEmail: "ewright@stridecommerce.example",
    status: "open",
    priority: "medium",
    assigneeId: "agent-5",
    tags: ["triage", "bug", "ui"],
    createdHoursAgo: 26,
    updatedHoursAgo: 6,
    slaOffsetHours: 12,
    messages: [
      {
        author: "customer",
        body: 'Selecting 75 spam tickets and clicking "Mark Closed" leaves 25 of them open after reload.',
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Testing batch payload limits on /api/tickets/bulk-update now.",
        hoursAfterCreated: 20,
      },
    ],
  },
  {
    subject: "Attachments over 15 MB fail with generic network error",
    customerName: "Chloe Bennett",
    customerEmail: "cbennett@fieldworkstudio.example",
    status: "pending",
    priority: "low",
    assigneeId: "agent-2",
    tags: ["uploads", "bug"],
    createdHoursAgo: 58,
    updatedHoursAgo: 20,
    slaOffsetHours: 10,
    messages: [
      {
        author: "customer",
        body: 'Trying to upload a 19 MB screen recording returns "Upload failed" even though the docs state a 25 MB limit.',
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Could you share the file format (.mov or .mp4) and whether you are behind a corporate proxy?",
        hoursAfterCreated: 38,
      },
    ],
  },
  {
    subject: "Incorrect timezone offset on SLA breach email alerts",
    customerName: "Mateo Silva",
    customerEmail: "msilva@andesfintech.example",
    status: "resolved",
    priority: "medium",
    assigneeId: "agent-3",
    tags: ["sla", "notifications", "timezone"],
    createdHoursAgo: 120,
    updatedHoursAgo: 48,
    slaOffsetHours: 24,
    messages: [
      {
        author: "customer",
        body: "Our workspace is set to America/Bogota (UTC-5), but SLA alerts display UTC timestamps labeled as EST.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Good catch—our email template formatter hardcoded the EST label instead of reading workspace locale.",
        hoursAfterCreated: 36,
      },
      {
        author: "agent",
        body: "Deployed template fix. Timestamps now render with the configured IANA timezone.",
        hoursAfterCreated: 72,
      },
    ],
  },
  {
    subject: "SCIM user deprovisioning not revoking active sessions",
    customerName: "Rachel Foster",
    customerEmail: "rfoster@helixbio.example",
    status: "open",
    priority: "urgent",
    assigneeId: "agent-1",
    tags: ["scim", "security", "enterprise"],
    createdHoursAgo: 29,
    updatedHoursAgo: 2,
    slaOffsetHours: -5,
    messages: [
      {
        author: "customer",
        body: "When an employee is deactivated in Azure AD via SCIM, their existing browser session stays valid for up to 12 hours.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Escalating immediately to our Auth team to verify refresh-token revocation hooks on SCIM PATCH active=false.",
        hoursAfterCreated: 4,
      },
      {
        author: "agent",
        body: "Auth confirmed session revocation queue had a dead-letter backlog in eu-west.",
        hoursAfterCreated: 18,
        isInternal: true,
      },
      {
        author: "customer",
        body: "Our security officer needs an incident summary by end of day.",
        hoursAfterCreated: 27,
      },
    ],
  },
  {
    subject: 'Keyboard shortcut "j/k" skips every other row in Firefox',
    customerName: "Jonas Berg",
    customerEmail: "jberg@krono-design.example",
    status: "open",
    priority: "low",
    assigneeId: null,
    tags: ["accessibility", "ui", "keyboard"],
    createdHoursAgo: 16,
    updatedHoursAgo: 11,
    slaOffsetHours: 32,
    messages: [
      {
        author: "customer",
        body: "Pressing J to navigate down the inbox list moves two rows at once in Firefox 132 on macOS.",
        hoursAfterCreated: 0,
      },
      {
        author: "system",
        body: "Tagged under accessibility and keyboard navigation.",
        hoursAfterCreated: 5,
      },
    ],
  },
  {
    subject: "Refund request for unused pro seats removed mid-cycle",
    customerName: "Natalie Ross",
    customerEmail: "nross@oakridgepress.example",
    status: "closed",
    priority: "medium",
    assigneeId: "agent-4",
    tags: ["billing", "refund"],
    createdHoursAgo: 180,
    updatedHoursAgo: 132,
    slaOffsetHours: 36,
    messages: [
      {
        author: "customer",
        body: "We removed 8 contractor seats two days after renewal. Can we receive a prorated credit?",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Applied a $384 prorated credit to your upcoming invoice.",
        hoursAfterCreated: 24,
      },
      {
        author: "customer",
        body: "Saw the credit note in our billing portal. Appreciate the quick help.",
        hoursAfterCreated: 48,
      },
    ],
  },
  {
    subject: "Zendesk historical import failed on malformed HTML bodies",
    customerName: "Derek Simmons",
    customerEmail: "dsimmons@apexfreight.example",
    status: "open",
    priority: "high",
    assigneeId: "agent-6",
    tags: ["import", "data-migration", "onboarding"],
    createdHoursAgo: 46,
    updatedHoursAgo: 5,
    slaOffsetHours: -8,
    messages: [
      {
        author: "customer",
        body: 'Our Zendesk import job stopped at 68% with error "Unexpected unclosed <script> fragment in comment #99210".',
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Reviewed the parser trace. Legacy email signatures with unescaped angle brackets are tripping the sanitizer.",
        hoursAfterCreated: 18,
      },
      {
        author: "customer",
        body: "Can your team skip or sanitize those 12 malformed threads so our agents can go live Monday?",
        hoursAfterCreated: 41,
      },
    ],
  },
  {
    subject: "Custom field dropdown options not alphabetized in filter bar",
    customerName: "Emily Nguyen",
    customerEmail: "enguyen@brightpath.example",
    status: "resolved",
    priority: "low",
    assigneeId: "agent-5",
    tags: ["ui", "filters"],
    createdHoursAgo: 90,
    updatedHoursAgo: 42,
    slaOffsetHours: 20,
    messages: [
      {
        author: "customer",
        body: 'Our 30 "Product Area" dropdown options appear in creation order instead of alphabetical order in the filter menu.',
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Enabled natural sort on custom enum options in the latest dashboard update.",
        hoursAfterCreated: 48,
      },
    ],
  },
  {
    subject:
      "Email replies from support@ alias creating new tickets instead of threading",
    customerName: "Gabriel Santos",
    customerEmail: "gsantos@mercado-azul.example",
    status: "open",
    priority: "high",
    assigneeId: null,
    tags: ["email", "threading", "bug"],
    createdHoursAgo: 33,
    updatedHoursAgo: 3,
    slaOffsetHours: -3,
    messages: [
      {
        author: "customer",
        body: "Customer replies to our custom support@ alias are opening duplicate tickets instead of appending to the existing thread.",
        hoursAfterCreated: 0,
      },
      {
        author: "system",
        body: "Inbound parser noticed stripped In-Reply-To header on forwarded domain mail.",
        hoursAfterCreated: 2,
      },
      {
        author: "customer",
        body: "Here are the raw MIME headers from an affected reply.",
        hoursAfterCreated: 30,
      },
    ],
  },
  {
    subject: "Request to enable HIPAA BAA addendum on Enterprise plan",
    customerName: "Dr. Miriam Stern",
    customerEmail: "mstern@cedarclinic.example",
    status: "pending",
    priority: "high",
    assigneeId: "agent-1",
    tags: ["compliance", "enterprise", "legal"],
    createdHoursAgo: 72,
    updatedHoursAgo: 24,
    slaOffsetHours: 14,
    messages: [
      {
        author: "customer",
        body: "Before importing patient support workflows, we need a countersigned Business Associate Agreement.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Routed our standard HIPAA BAA to your legal counsel via DocuSign. Awaiting signature.",
        hoursAfterCreated: 48,
      },
    ],
  },
  {
    subject: "GraphQL pagination cursor repeats last item on page 3",
    customerName: "Trevor Vance",
    customerEmail: "tvance@gridscale.example",
    status: "open",
    priority: "medium",
    assigneeId: "agent-3",
    tags: ["api", "graphql", "bug"],
    createdHoursAgo: 27,
    updatedHoursAgo: 9,
    slaOffsetHours: 9,
    messages: [
      {
        author: "customer",
        body: "When two tickets share the exact same updatedAt timestamp, endCursor pagination repeats the boundary ticket.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Reproduced—our cursor tie-breaker should include ticket ID descending. Preparing a patch.",
        hoursAfterCreated: 18,
      },
    ],
  },
  {
    subject: "Agent signature formatting stripped on plain-text fallback",
    customerName: "Olivia Bennett",
    customerEmail: "obennett@clearviewinsure.example",
    status: "closed",
    priority: "low",
    assigneeId: "agent-5",
    tags: ["email", "formatting"],
    createdHoursAgo: 192,
    updatedHoursAgo: 144,
    slaOffsetHours: 40,
    messages: [
      {
        author: "customer",
        body: "Line breaks in our agent email signatures collapse into one line when viewed in Outlook.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Updated our HTML-to-text serializer to preserve explicit newline breaks in signature blocks.",
        hoursAfterCreated: 36,
      },
      {
        author: "customer",
        body: "Looks much cleaner in Outlook now.",
        hoursAfterCreated: 48,
      },
    ],
  },
  {
    subject: "Screen reader not announcing validation errors on reply form",
    customerName: "Jordan Lee",
    customerEmail: "jlee@civicaccess.example",
    status: "open",
    priority: "high",
    assigneeId: "agent-2",
    tags: ["accessibility", "aria", "ui"],
    createdHoursAgo: 25,
    updatedHoursAgo: 4,
    slaOffsetHours: -1,
    messages: [
      {
        author: "customer",
        body: "Submitting an empty reply shows red helper text visually, but VoiceOver does not announce the error message.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: 'Audited the reply textarea: missing aria-invalid and role="alert" / aria-describedby binding.',
        hoursAfterCreated: 10,
        isInternal: true,
      },
      {
        author: "agent",
        body: "We have queued an accessibility fix for this week’s patch release.",
        hoursAfterCreated: 21,
      },
    ],
  },
  {
    subject: "Need temporary API rate limit increase for Black Friday load",
    customerName: "Carlos Mendez",
    customerEmail: "cmendez@solsticegoods.example",
    status: "resolved",
    priority: "high",
    assigneeId: "agent-2",
    tags: ["api", "rate-limit", "enterprise"],
    createdHoursAgo: 84,
    updatedHoursAgo: 36,
    slaOffsetHours: 12,
    messages: [
      {
        author: "customer",
        body: "Requesting a temporary boost from 600 req/min to 2,500 req/min through Sunday midnight.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Approved and applied the 2,500 req/min override to workspace ws_5512 until Monday 06:00 UTC.",
        hoursAfterCreated: 48,
      },
    ],
  },
  {
    subject: "Internal notes accidentally visible in exported PDF summary",
    customerName: "Fiona MacLeod",
    customerEmail: "fmacleod@highlandbank.example",
    status: "open",
    priority: "urgent",
    assigneeId: "agent-1",
    tags: ["security", "export", "bug"],
    createdHoursAgo: 14,
    updatedHoursAgo: 1,
    slaOffsetHours: -2,
    messages: [
      {
        author: "customer",
        body: 'When clicking "Export Thread PDF" to share with our customer, internal agent notes appeared in the appendix.',
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Disabled PDF export for your workspace temporarily while our backend team filters authorType=internal_note.",
        hoursAfterCreated: 3,
        isInternal: true,
      },
      {
        author: "agent",
        body: "We are treating this as urgent and have paused the PDF exporter while deploying a hotfix right now.",
        hoursAfterCreated: 6,
      },
      {
        author: "customer",
        body: "Thank you—please confirm as soon as the hotfix is live in production.",
        hoursAfterCreated: 13,
      },
    ],
  },
  {
    subject: "Unable to delete archived automation rule",
    customerName: "Arjun Verma",
    customerEmail: "averma@zenithlogistics.example",
    status: "pending",
    priority: "low",
    assigneeId: "agent-5",
    tags: ["automation", "ui"],
    createdHoursAgo: 62,
    updatedHoursAgo: 19,
    slaOffsetHours: 16,
    messages: [
      {
        author: "customer",
        body: "We have an archived auto-assignment rule that still shows a disabled Delete button.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Rules referenced by active SLA policies must be unlinked first. Could you check if it is linked under SLA Policies?",
        hoursAfterCreated: 43,
      },
    ],
  },
  {
    subject: "OAuth refresh token expiring prematurely after 1 hour",
    customerName: "Nina Petrova",
    customerEmail: "npetrova@balticsystems.example",
    status: "open",
    priority: "high",
    assigneeId: null,
    tags: ["oauth", "api", "auth"],
    createdHoursAgo: 41,
    updatedHoursAgo: 5,
    slaOffsetHours: -11,
    messages: [
      {
        author: "customer",
        body: "Our background sync daemon gets invalid_grant after 60 minutes even when passing offline_access scope.",
        hoursAfterCreated: 0,
      },
      {
        author: "system",
        body: "Ticket unassigned and past initial SLA threshold.",
        hoursAfterCreated: 30,
      },
      {
        author: "customer",
        body: "Here is our OAuth client_id (cli_88219a) for diagnostics.",
        hoursAfterCreated: 36,
      },
    ],
  },
  {
    subject: "Update VAT ID on company billing profile",
    customerName: "Stefan Weber",
    customerEmail: "sweber@alpenwerk.example",
    status: "closed",
    priority: "low",
    assigneeId: "agent-4",
    tags: ["billing", "tax"],
    createdHoursAgo: 150,
    updatedHoursAgo: 112,
    slaOffsetHours: 48,
    messages: [
      {
        author: "customer",
        body: "We registered a new German VAT ID (DE319948210) and need it reflected on future invoices.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Verified via VIES and updated your billing tax profile.",
        hoursAfterCreated: 38,
      },
    ],
  },
  {
    subject:
      "Live queue counter out of sync after resolving ticket in detail pane",
    customerName: "Monica Ortiz",
    customerEmail: "mortiz@pacificcare.example",
    status: "open",
    priority: "medium",
    assigneeId: "agent-3",
    tags: ["ui", "state", "bug"],
    createdHoursAgo: 21,
    updatedHoursAgo: 7,
    slaOffsetHours: 15,
    messages: [
      {
        author: "customer",
        body: 'After resolving a ticket, the "Open" counter in the sidebar still shows the old count until full page reload.',
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Identified missing query invalidation on the summary count key after mutation.",
        hoursAfterCreated: 14,
      },
    ],
  },
  {
    subject: "Sandbox reset request before team training workshop",
    customerName: "Benita Morales",
    customerEmail: "bmorales@veritas-ed.example",
    status: "resolved",
    priority: "low",
    assigneeId: "agent-6",
    tags: ["sandbox", "onboarding"],
    createdHoursAgo: 104,
    updatedHoursAgo: 56,
    slaOffsetHours: 32,
    messages: [
      {
        author: "customer",
        body: "Can you wipe our sandbox environment back to sample seed data ahead of Thursday’s agent training?",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Sandbox workspace refreshed with clean sample tickets and demo macros.",
        hoursAfterCreated: 48,
      },
    ],
  },
  {
    subject: "Dark-contrast focus ring barely visible on secondary buttons",
    customerName: "Patrick O’Neill",
    customerEmail: "poneill@dublinpress.example",
    status: "open",
    priority: "medium",
    assigneeId: null,
    tags: ["accessibility", "ui"],
    createdHoursAgo: 17,
    updatedHoursAgo: 4,
    slaOffsetHours: 19,
    messages: [
      {
        author: "customer",
        body: "Keyboard users on our team report that focus outlines on slate-bordered buttons are hard to spot.",
        hoursAfterCreated: 0,
      },
      {
        author: "customer",
        body: "A 2px blue focus-visible ring with offset would meet our internal WCAG AA checklist.",
        hoursAfterCreated: 13,
      },
    ],
  },
  {
    subject: "Webhook retry backoff stops after 2nd 502 response",
    customerName: "Zara Khan",
    customerEmail: "zkhan@novapayments.example",
    status: "open",
    priority: "high",
    assigneeId: "agent-2",
    tags: ["webhooks", "reliability", "api"],
    createdHoursAgo: 36,
    updatedHoursAgo: 3,
    slaOffsetHours: -6,
    messages: [
      {
        author: "customer",
        body: "Your documentation promises 5 exponential retries over 24h, but our logs show deliveries halting after attempt #2.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Checking the delivery worker DLQ policy for HTTP 502 vs 503 responses.",
        hoursAfterCreated: 12,
      },
      {
        author: "agent",
        body: "Found a worker config bug treating 502 from Cloudflare as permanent failure.",
        hoursAfterCreated: 24,
        isInternal: true,
      },
      {
        author: "customer",
        body: "Can we replay the dropped events from yesterday between 14:00 and 15:00 UTC?",
        hoursAfterCreated: 33,
      },
    ],
  },
  {
    subject: "Assigning ticket via quick menu clears previously applied tags",
    customerName: "Kieran Walsh",
    customerEmail: "kwalsh@emeraldsoftware.example",
    status: "pending",
    priority: "medium",
    assigneeId: "agent-5",
    tags: ["triage", "bug"],
    createdHoursAgo: 34,
    updatedHoursAgo: 11,
    slaOffsetHours: 7,
    messages: [
      {
        author: "customer",
        body: "When an agent assigns an owner from the list row dropdown, existing tags disappear until refreshed.",
        hoursAfterCreated: 0,
      },
      {
        author: "agent",
        body: "Thanks Kieran—this looks like an optimistic cache update omitting the tags array. Can you share which browser you observed this on?",
        hoursAfterCreated: 23,
      },
    ],
  },
];

function buildMessages(
  ticketId: string,
  createdAtMs: number,
  seeds: TicketSeed["messages"],
): TicketMessage[] {
  return seeds.map((seed, index) => ({
    id: `${ticketId}-msg-${index + 1}`,
    ticketId,
    author: seed.author,
    body: seed.body,
    createdAt: isoFromOffset(createdAtMs, seed.hoursAfterCreated),
    ...(seed.isInternal !== undefined ? { isInternal: seed.isInternal } : {}),
  }));
}

export const INITIAL_MOCK_TICKETS: Ticket[] = TICKET_SEEDS.map((seed, idx) => {
  const id = `TKT-${1001 + idx}`;
  const createdAtMs = MOCK_REFERENCE_NOW_MS - seed.createdHoursAgo * 3_600_000;
  const updatedAtMs = MOCK_REFERENCE_NOW_MS - seed.updatedHoursAgo * 3_600_000;
  const slaDueAtMs = MOCK_REFERENCE_NOW_MS + seed.slaOffsetHours * 3_600_000;

  return {
    id,
    subject: seed.subject,
    customerName: seed.customerName,
    customerEmail: seed.customerEmail,
    status: seed.status,
    priority: seed.priority,
    assigneeId: seed.assigneeId,
    tags: [...seed.tags],
    createdAt: new Date(createdAtMs).toISOString(),
    updatedAt: new Date(updatedAtMs).toISOString(),
    slaDueAt: new Date(slaDueAtMs).toISOString(),
    messages: buildMessages(id, createdAtMs, seed.messages),
  };
});
