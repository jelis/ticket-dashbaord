import { NextResponse, type NextRequest } from "next/server";

import {
  handleUnexpectedError,
  jsonError,
  readJsonBody,
  validationError,
} from "@/lib/api-utils";
import { agentExists } from "@/lib/services/agents";
import { createTicket, listTickets } from "@/lib/services/tickets";
import {
  createTicketSchema,
  ticketListQuerySchema,
} from "@/lib/validations/ticket";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const result = ticketListQuerySchema.safeParse({
      status: searchParams.get("status") ?? undefined,
      priority: searchParams.get("priority") ?? undefined,
    });
    if (!result.success) {
      return validationError(result.error);
    }

    return NextResponse.json(await listTickets(result.data));
  } catch (error) {
    return handleUnexpectedError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) {
      return parsed.response;
    }

    const result = createTicketSchema.safeParse(parsed.body);
    if (!result.success) {
      return validationError(result.error);
    }
    const input = result.data;

    if (!(await agentExists(input.requesterId))) {
      return jsonError(
        `Requester with id ${input.requesterId} does not exist`,
        400,
      );
    }
    if (
      input.assigneeId != null &&
      !(await agentExists(input.assigneeId))
    ) {
      return jsonError(
        `Cannot assign ticket: agent with id ${input.assigneeId} does not exist`,
        400,
      );
    }

    const ticket = await createTicket(input);
    return NextResponse.json(ticket, { status: 201 });
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
