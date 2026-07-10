import { and, count, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { comments, tickets } from "@/db/schema";
import {
  handleUnexpectedError,
  invalidIdResponse,
  jsonError,
  parseId,
  readJsonBody,
  validationError,
} from "@/lib/api-utils";
import {
  checkStatusChange,
  getValidNextStatuses,
} from "@/lib/services/ticket-status";
import { requireAuth } from "@/lib/services/auth";
import { getTicketDetail } from "@/lib/services/tickets";
import type { TicketStatusTransitionsDTO } from "@/lib/types";
import { updateTicketStatusSchema } from "@/lib/validations/ticket";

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

    const ticket = await db.query.tickets.findFirst({
      where: and(eq(tickets.id, id), eq(tickets.tenantId, auth.tenantId)),
      columns: { id: true, status: true, assigneeId: true },
    });
    if (!ticket) {
      return jsonError("Ticket not found", 404);
    }

    const response: TicketStatusTransitionsDTO = {
      ticketId: ticket.id,
      status: ticket.status,
      assigneeId: ticket.assigneeId,
      validNextStatuses: [...getValidNextStatuses(ticket.status, ticket.assigneeId)],
    };

    return NextResponse.json(response);
  } catch (error) {
    return handleUnexpectedError(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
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

    const result = updateTicketStatusSchema.safeParse(parsed.body);
    if (!result.success) {
      return validationError(result.error);
    }
    const targetStatus = result.data.status;

    // Read, validate, and update inside one transaction with the ticket
    // row locked, so a concurrent transition or comment change cannot
    // slip between the rule check and the write.
    const outcome = await db.transaction(async (tx) => {
      const [ticket] = await tx
        .select({
          id: tickets.id,
          status: tickets.status,
          assigneeId: tickets.assigneeId,
        })
        .from(tickets)
        .where(and(eq(tickets.id, id), eq(tickets.tenantId, auth.tenantId)))
        .for("update");
      if (!ticket) {
        return { kind: "not_found" as const };
      }

      const [resolutionNotes] = await tx
        .select({ count: count() })
        .from(comments)
        .where(
          and(eq(comments.ticketId, id), eq(comments.isResolutionNote, true)),
        );

      const check = checkStatusChange(
        ticket.status,
        targetStatus,
        resolutionNotes.count,
        ticket.assigneeId,
      );
      if (!check.allowed) {
        return { kind: "rejected" as const, reason: check.reason };
      }

      await tx
        .update(tickets)
        .set({ status: targetStatus, updatedAt: new Date() })
        .where(eq(tickets.id, id));

      return { kind: "updated" as const };
    });

    if (outcome.kind === "not_found") {
      return jsonError("Ticket not found", 404);
    }
    if (outcome.kind === "rejected") {
      return jsonError(outcome.reason, 400);
    }

    return NextResponse.json(await getTicketDetail(auth.tenantId, id));
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
