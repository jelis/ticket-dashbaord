import { NextResponse, type NextRequest } from "next/server";

import {
  handleUnexpectedError,
  invalidIdResponse,
  jsonError,
  parseId,
  validationError,
} from "@/lib/api-utils";
import { requireAuth } from "@/lib/services/auth";
import { findRelatedTickets } from "@/lib/services/related-tickets";
import { relatedTicketsQuerySchema } from "@/lib/validations/ticket";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const auth = await requireAuth(request);
    if (!auth.ok) {
      return auth.response;
    }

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

    const related = await findRelatedTickets(auth.tenantId, id, result.data.n);
    if (related === null) {
      return jsonError("Ticket not found", 404);
    }

    return NextResponse.json(related);
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
