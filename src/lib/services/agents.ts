import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { agents, type Agent } from "@/db/schema";
import type { AgentDTO } from "@/lib/types";

export function serializeAgent(agent: Agent): AgentDTO {
  return {
    id: agent.id,
    name: agent.name,
    email: agent.email,
    role: agent.role,
    createdAt: agent.createdAt.toISOString(),
    updatedAt: agent.updatedAt.toISOString(),
  };
}

/** True when the agent exists and belongs to the given tenant. */
export async function agentExists(
  tenantId: number,
  id: number,
): Promise<boolean> {
  const rows = await db
    .select({ id: agents.id })
    .from(agents)
    .where(and(eq(agents.id, id), eq(agents.tenantId, tenantId)))
    .limit(1);
  return rows.length > 0;
}
