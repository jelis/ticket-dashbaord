import { NextResponse } from "next/server";

import { handleUnexpectedError, jsonError } from "@/lib/api-utils";
import { getSessionUser } from "@/lib/services/auth";
import { listTenants } from "@/lib/services/tenants";
import type { TenantDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Powers the tenant switcher: super admins see every tenant, everyone
 * else only the tenant they belong to.
 */
export async function GET(request: Request) {
  try {
    const user = await getSessionUser(request);
    if (!user) {
      return jsonError("Authentication required: please sign in", 401);
    }

    const rows = await listTenants();
    const visible =
      user.role === "super_admin"
        ? rows
        : rows.filter((row) => row.id === user.tenantId);

    const dtos: TenantDTO[] = visible.map((row) => ({
      id: row.id,
      name: row.name,
    }));
    return NextResponse.json(dtos);
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
