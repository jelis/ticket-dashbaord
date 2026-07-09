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
import {
  deleteTicket,
  getTicketDetail,
  updateTicket,
} from "@/lib/services/tickets";
import { updateTicketSchema } from "@/lib/validations/ticket";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const id = parseId((await params).id);
    if (id === null) {
      return invalidIdResponse();
    }

    const ticket = await getTicketDetail(id);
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

    if (input.assigneeId != null && !(await agentExists(input.assigneeId))) {
      return jsonError(
        `Cannot assign ticket: agent with id ${input.assigneeId} does not exist`,
        400,
      );
    }

    const ticket = await updateTicket(id, input);
    if (!ticket) {
      return jsonError("Ticket not found", 404);
    }

    return NextResponse.json(ticket);
  } catch (error) {
    return handleUnexpectedError(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const id = parseId((await params).id);
    if (id === null) {
      return invalidIdResponse();
    }

    const deleted = await deleteTicket(id);
    if (!deleted) {
      return jsonError("Ticket not found", 404);
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
