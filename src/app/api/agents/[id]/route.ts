import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { agents } from "@/db/schema";
import {
  handleUnexpectedError,
  invalidIdResponse,
  isPgError,
  jsonError,
  parseId,
  PG_FOREIGN_KEY_VIOLATION,
  PG_UNIQUE_VIOLATION,
  readJsonBody,
  validationError,
} from "@/lib/api-utils";
import { serializeAgent } from "@/lib/services/agents";
import { requireAuth } from "@/lib/services/auth";
import { updateAgentSchema } from "@/lib/validations/agent";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const auth = await requireAuth(request);
    if (!auth.ok) {
      return auth.response;
    }

    const id = parseId((await params).id);
    if (id === null) {
      return invalidIdResponse();
    }

    const agent = await db.query.agents.findFirst({
      where: and(eq(agents.id, id), eq(agents.tenantId, auth.tenantId)),
    });
    if (!agent) {
      return jsonError("Agent not found", 404);
    }

    return NextResponse.json(serializeAgent(agent));
  } catch (error) {
    return handleUnexpectedError(error);
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  try {
    const auth = await requireAuth(request, { manage: true });
    if (!auth.ok) {
      return auth.response;
    }

    const id = parseId((await params).id);
    if (id === null) {
      return invalidIdResponse();
    }

    const parsed = await readJsonBody(request);
    if (!parsed.ok) {
      return parsed.response;
    }

    const result = updateAgentSchema.safeParse(parsed.body);
    if (!result.success) {
      return validationError(result.error);
    }

    const [updated] = await db
      .update(agents)
      .set({ ...result.data, updatedAt: new Date() })
      .where(and(eq(agents.id, id), eq(agents.tenantId, auth.tenantId)))
      .returning();

    if (!updated) {
      return jsonError("Agent not found", 404);
    }

    return NextResponse.json(serializeAgent(updated));
  } catch (error) {
    if (isPgError(error, PG_UNIQUE_VIOLATION)) {
      return jsonError("An agent with this email already exists", 409);
    }
    return handleUnexpectedError(error);
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const auth = await requireAuth(request, { manage: true });
    if (!auth.ok) {
      return auth.response;
    }

    const id = parseId((await params).id);
    if (id === null) {
      return invalidIdResponse();
    }

    const deleted = await db
      .delete(agents)
      .where(and(eq(agents.id, id), eq(agents.tenantId, auth.tenantId)))
      .returning({ id: agents.id });

    if (deleted.length === 0) {
      return jsonError("Agent not found", 404);
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (isPgError(error, PG_FOREIGN_KEY_VIOLATION)) {
      return jsonError(
        "Cannot delete this agent: they are the requester of existing tickets. Reassign or delete those tickets first.",
        409,
      );
    }
    return handleUnexpectedError(error);
  }
}
