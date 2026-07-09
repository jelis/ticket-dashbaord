import { asc } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { agents } from "@/db/schema";
import {
  handleUnexpectedError,
  isPgError,
  jsonError,
  PG_UNIQUE_VIOLATION,
  readJsonBody,
  validationError,
} from "@/lib/api-utils";
import { serializeAgent } from "@/lib/services/agents";
import { createAgentSchema } from "@/lib/validations/agent";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db.query.agents.findMany({
      orderBy: [asc(agents.name)],
    });
    return NextResponse.json(rows.map(serializeAgent));
  } catch (error) {
    return handleUnexpectedError(error);
  }
}

export async function POST(request: Request) {
  try {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) {
      return parsed.response;
    }

    const result = createAgentSchema.safeParse(parsed.body);
    if (!result.success) {
      return validationError(result.error);
    }

    const [created] = await db.insert(agents).values(result.data).returning();
    return NextResponse.json(serializeAgent(created), { status: 201 });
  } catch (error) {
    if (isPgError(error, PG_UNIQUE_VIOLATION)) {
      return jsonError("An agent with this email already exists", 409);
    }
    return handleUnexpectedError(error);
  }
}
