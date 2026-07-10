import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/db";
import { agents } from "@/db/schema";
import {
  handleUnexpectedError,
  jsonError,
  readJsonBody,
  validationError,
} from "@/lib/api-utils";
import { createSessionToken, SESSION_COOKIE } from "@/lib/services/auth";
import type { SessionUserDTO } from "@/lib/types";

const loginSchema = z.object({
  agentId: z.number().int().positive(),
});

/**
 * Demo login: signs in as any existing user without a password so the
 * three roles can be exercised easily. A real deployment would replace
 * this with credential- or SSO-based authentication.
 */
export async function POST(request: Request) {
  try {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) {
      return parsed.response;
    }

    const result = loginSchema.safeParse(parsed.body);
    if (!result.success) {
      return validationError(result.error);
    }

    const user = await db.query.agents.findFirst({
      where: eq(agents.id, result.data.agentId),
      with: { tenant: { columns: { name: true } } },
    });
    if (!user) {
      return jsonError("Unknown user", 401);
    }

    const dto: SessionUserDTO = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
      tenantName: user.tenant?.name ?? null,
    };

    const response = NextResponse.json(dto);
    response.cookies.set(SESSION_COOKIE, createSessionToken(user.id), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
