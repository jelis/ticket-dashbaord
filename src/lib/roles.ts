/**
 * Role model (safe on server and client).
 *
 * - `super_admin`: platform-level user (no tenant); may act in any tenant
 *   and switch between them.
 * - `admin`: full control inside their own tenant, including managing
 *   agents and tickets.
 * - `agent`: may view tickets, move them through the status flow and
 *   comment, but cannot manage tickets, agents or see other tenants.
 */
export const AGENT_ROLES = ["super_admin", "admin", "agent"] as const;

export type AgentRole = (typeof AGENT_ROLES)[number];

export const ROLE_LABELS: Record<AgentRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  agent: "Agent",
};

/** Roles allowed to manage tickets and agents within a tenant. */
export function canManageTenant(role: AgentRole): boolean {
  return role === "super_admin" || role === "admin";
}

/** Roles allowed to create tickets within a tenant. */
export function canCreateTicket(role: AgentRole): boolean {
  return role === "super_admin" || role === "admin" || role === "agent";
}
