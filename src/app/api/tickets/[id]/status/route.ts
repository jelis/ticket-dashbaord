import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { tickets } from "@/db/schema";
import {
  handleUnexpectedError,
  invalidIdResponse,
  jsonError,
  parseId,
  readJsonBody,
  validationError,
} from "@/lib/api-utils";
import { checkStatusChange } from "@/lib/services/ticket-status";
import { getTicketDetail } from "@/lib/services/tickets";
import { updateTicketStatusSchema } from "@/lib/validations/ticket";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const id = parseId((await params).id);
    if (id === null) {
      return invalidIdResponse();
    }

    const parsed = await readJsonBody(request);
    if (!parsed.ok) {
      return parsed.response;
    }

    const result = updateTicketStatusSchema.safeParse(parsed.body);
    if (!result.success) {
      return validationError(result.error);
    }
    const targetStatus = result.data.status;

    const ticket = await db.query.tickets.findFirst({
      where: eq(tickets.id, id),
      columns: { id: true, status: true },
      with: { comments: { columns: { id: true, isResolutionNote: true } } },
    });
    if (!ticket) {
      return jsonError("Ticket not found", 404);
    }

    const check = checkStatusChange(
      ticket.status,
      targetStatus,
      ticket.comments.filter((comment) => comment.isResolutionNote).length,
    );
    if (!check.allowed) {
      return jsonError(check.reason, 400);
    }

    await db
      .update(tickets)
      .set({ status: targetStatus, updatedAt: new Date() })
      .where(eq(tickets.id, id));

    return NextResponse.json(await getTicketDetail(id));
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
