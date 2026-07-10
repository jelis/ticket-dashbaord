import { NextResponse } from "next/server";

import {
  handleUnexpectedError,
  invalidIdResponse,
  jsonError,
  parseId,
  readJsonBody,
  validationError,
} from "@/lib/api-utils";
import { agentExists } from "@/lib/services/agents";
import { requireAuth } from "@/lib/services/auth";
import {
  deleteTicket,
  getTicketDetail,
  isAssignmentOnlyUpdate,
  updateTicket,
} from "@/lib/services/tickets";
import { canManageTenant } from "@/lib/roles";
import { updateTicketSchema } from "@/lib/validations/ticket";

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

    const ticket = await getTicketDetail(auth.tenantId, id);
    if (!ticket) {
      return jsonError("Ticket not found", 404);
    }

    return NextResponse.json(ticket);
  } catch (error) {
    return handleUnexpectedError(error);
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  try {
    const auth = await requireAuth(request);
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

    const result = updateTicketSchema.safeParse(parsed.body);
    if (!result.success) {
      return validationError(result.error);
    }
    const input = result.data;

    if (!canManageTenant(auth.user.role) && !isAssignmentOnlyUpdate(input)) {
      return jsonError("Agents may only change ticket assignee", 403);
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

    const ticket = await updateTicket(auth.tenantId, id, input);
    if (!ticket) {
      return jsonError("Ticket not found", 404);
    }

    return NextResponse.json(ticket);
  } catch (error) {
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

    const deleted = await deleteTicket(auth.tenantId, id);
    if (!deleted) {
      return jsonError("Ticket not found", 404);
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
