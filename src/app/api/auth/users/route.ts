import { asc } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { agents } from "@/db/schema";
import { handleUnexpectedError } from "@/lib/api-utils";
import type { LoginUserDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Powers the demo login screen: intentionally unauthenticated so a user
 * can be picked before signing in. Exposes only what the picker shows.
 */
export async function GET() {
  try {
    const rows = await db.query.agents.findMany({
      orderBy: [asc(agents.tenantId), asc(agents.name)],
      with: { tenant: { columns: { name: true } } },
    });

    const dtos: LoginUserDTO[] = rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      tenantName: row.tenant?.name ?? null,
    }));
    return NextResponse.json(dtos);
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
