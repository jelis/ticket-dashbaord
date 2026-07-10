import { NextResponse, type NextRequest } from "next/server";

import {
  handleUnexpectedError,
  jsonError,
  readJsonBody,
  validationError,
} from "@/lib/api-utils";
import { agentExists } from "@/lib/services/agents";
import { requireAuth } from "@/lib/services/auth";
import { createTicket, listTickets } from "@/lib/services/tickets";
import { canCreateTicket } from "@/lib/roles";
import {
  createTicketSchema,
  ticketListQuerySchema,
} from "@/lib/validations/ticket";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth(request);
    if (!auth.ok) {
      return auth.response;
    }

    const searchParams = request.nextUrl.searchParams;
    const result = ticketListQuerySchema.safeParse({
      status: searchParams.get("status") ?? undefined,
      priority: searchParams.get("priority") ?? undefined,
      category: searchParams.get("category") ?? undefined,
    });
    if (!result.success) {
      return validationError(result.error);
    }

    return NextResponse.json(
      await listTickets(auth.tenantId, result.data, auth.user.id),
    );
  } catch (error) {
    return handleUnexpectedError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth(request);
    if (!auth.ok) {
      return auth.response;
    }

    if (!canCreateTicket(auth.user.role)) {
      return jsonError("You do not have permission to perform this action", 403);
    }

    const parsed = await readJsonBody(request);
    if (!parsed.ok) {
      return parsed.response;
    }

    const result = createTicketSchema.safeParse(parsed.body);
    if (!result.success) {
      return validationError(result.error);
    }
    const input = result.data;

    if (!(await agentExists(auth.tenantId, input.requesterId))) {
      return jsonError(
        `Requester with id ${input.requesterId} does not exist`,
        400,
      );
    }
    if (
      input.assigneeId != null &&
      !(await agentExists(auth.tenantId, input.assigneeId))
    ) {
      return jsonError(
        `Cannot assign ticket: agent with id ${input.assigneeId} does not exist`,
        400,
      );
    }

    const ticket = await createTicket(auth.tenantId, input);
    return NextResponse.json(ticket, { status: 201 });
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
