import { asc, eq } from "drizzle-orm";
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
import { agentExists } from "@/lib/services/agents";
import type { CommentDTO } from "@/lib/types";
import { createCommentSchema } from "@/lib/validations/comment";

type RouteContext = { params: Promise<{ id: string }> };

async function ticketExists(id: number): Promise<boolean> {
  const rows = await db
    .select({ id: tickets.id })
    .from(tickets)
    .where(eq(tickets.id, id))
    .limit(1);
  return rows.length > 0;
}

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const id = parseId((await params).id);
    if (id === null) {
      return invalidIdResponse();
    }

    if (!(await ticketExists(id))) {
      return jsonError("Ticket not found", 404);
    }

    const rows = await db.query.comments.findMany({
      where: eq(comments.ticketId, id),
      orderBy: [asc(comments.createdAt), asc(comments.id)],
      with: { author: { columns: { id: true, name: true, email: true } } },
    });

    const dtos: CommentDTO[] = rows.map((row) => ({
      id: row.id,
      ticketId: row.ticketId,
      body: row.body,
      isResolutionNote: row.isResolutionNote,
      createdAt: row.createdAt.toISOString(),
      author: row.author,
    }));

    return NextResponse.json(dtos);
  } catch (error) {
    return handleUnexpectedError(error);
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const id = parseId((await params).id);
    if (id === null) {
      return invalidIdResponse();
    }

    if (!(await ticketExists(id))) {
      return jsonError("Ticket not found", 404);
    }

    const parsed = await readJsonBody(request);
    if (!parsed.ok) {
      return parsed.response;
    }

    const result = createCommentSchema.safeParse(parsed.body);
    if (!result.success) {
      return validationError(result.error);
    }
    const input = result.data;

    if (input.authorId != null && !(await agentExists(input.authorId))) {
      return jsonError(
        `Comment author with id ${input.authorId} does not exist`,
        400,
      );
    }

    const [created] = await db
      .insert(comments)
      .values({
        ticketId: id,
        body: input.body,
        authorId: input.authorId ?? null,
        isResolutionNote: input.isResolutionNote,
      })
      .returning();

    const withAuthor = await db.query.comments.findFirst({
      where: eq(comments.id, created.id),
      with: { author: { columns: { id: true, name: true, email: true } } },
    });

    const dto: CommentDTO = {
      id: created.id,
      ticketId: created.ticketId,
      body: created.body,
      isResolutionNote: created.isResolutionNote,
      createdAt: created.createdAt.toISOString(),
      author: withAuthor?.author ?? null,
    };

    return NextResponse.json(dto, { status: 201 });
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
