import { eq } from "drizzle-orm";

import { db } from "@/db";
import { agents, type Agent } from "@/db/schema";
import type { AgentDTO } from "@/lib/types";

export function serializeAgent(agent: Agent): AgentDTO {
  return {
    id: agent.id,
    name: agent.name,
    email: agent.email,
    createdAt: agent.createdAt.toISOString(),
    updatedAt: agent.updatedAt.toISOString(),
  };
}

export async function agentExists(id: number): Promise<boolean> {
  const rows = await db
    .select({ id: agents.id })
    .from(agents)
    .where(eq(agents.id, id))
    .limit(1);
  return rows.length > 0;
}
