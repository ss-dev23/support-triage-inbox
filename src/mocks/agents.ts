import type { Agent } from "../types/ticket";

function createInitialsAvatar(initials: string, bgHex: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="${bgHex}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="600">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const MOCK_AGENTS: Agent[] = [
  {
    id: "agent-1",
    name: "Maya Patel",
    email: "maya.patel@triageinbox.example",
    avatarUrl: createInitialsAvatar("MP", "#1d4ed8"),
    role: "Support Lead",
  },
  {
    id: "agent-2",
    name: "Liam O’Connor",
    email: "liam.oconnor@triageinbox.example",
    avatarUrl: createInitialsAvatar("LO", "#0f766e"),
    role: "Technical Specialist",
  },
  {
    id: "agent-3",
    name: "Sofia Alvarez",
    email: "sofia.alvarez@triageinbox.example",
    avatarUrl: createInitialsAvatar("SA", "#4338ca"),
    role: "Tier 2 Engineer",
  },
  {
    id: "agent-4",
    name: "Noah Kim",
    email: "noah.kim@triageinbox.example",
    avatarUrl: createInitialsAvatar("NK", "#0369a1"),
    role: "Billing Specialist",
  },
  {
    id: "agent-5",
    name: "Hannah Brooks",
    email: "hannah.brooks@triageinbox.example",
    avatarUrl: createInitialsAvatar("HB", "#334155"),
    role: "Support Agent",
  },
  {
    id: "agent-6",
    name: "Devon Brooks-Clarke",
    email: "devon.clarke@triageinbox.example",
    avatarUrl: createInitialsAvatar("DC", "#6d28d9"),
    role: "Enterprise Onboarding",
  },
];
