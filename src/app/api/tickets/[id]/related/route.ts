import { NextResponse, type NextRequest } from "next/server";

import {
  handleUnexpectedError,
  invalidIdResponse,
  jsonError,
  parseId,
  validationError,
} from "@/lib/api-utils";
import { findRelatedTickets } from "@/lib/services/related-tickets";
import { relatedTicketsQuerySchema } from "@/lib/validations/ticket";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const id = parseId((await params).id);
    if (id === null) {
      return invalidIdResponse();
    }

    const result = relatedTicketsQuerySchema.safeParse({
      n: request.nextUrl.searchParams.get("n") ?? undefined,
    });
    if (!result.success) {
      return validationError(result.error);
    }

    const related = await findRelatedTickets(id, result.data.n);
    if (related === null) {
      return jsonError("Ticket not found", 404);
    }

    return NextResponse.json(related);
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
