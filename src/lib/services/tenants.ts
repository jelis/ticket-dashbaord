import { asc, eq } from "drizzle-orm";
import type { NextResponse } from "next/server";

import { db } from "@/db";
import { tenants, type Tenant } from "@/db/schema";
import { jsonError } from "@/lib/api-utils";
import {
  parseTenantId,
  TENANT_COOKIE,
  TENANT_HEADER,
  tenantIdFromCookieHeader,
} from "@/lib/tenant";

export function listTenants(): Promise<Tenant[]> {
  return db.query.tenants.findMany({ orderBy: [asc(tenants.name)] });
}

type ResolvedTenant =
  | { ok: true; tenantId: number }
  | { ok: false; response: NextResponse };

function tenantIdFromRequest(request: Request): number | null {
  const fromHeader = parseTenantId(request.headers.get(TENANT_HEADER));
  if (fromHeader !== null) {
    return fromHeader;
  }
  return tenantIdFromCookieHeader(request.headers.get("cookie"));
}

/**
 * Resolves the tenant an API request operates in: the `x-tenant-id`
 * header wins (explicit API clients), otherwise the `tenant_id` cookie
 * set by the dashboard's tenant switcher. Requests without a valid,
 * existing tenant are rejected so no query ever runs unscoped.
 */
export async function resolveTenant(
  request: Request,
): Promise<ResolvedTenant> {
  const tenantId = tenantIdFromRequest(request);
  if (tenantId === null) {
    return {
      ok: false,
      response: jsonError(
        `Missing tenant context: provide the "${TENANT_HEADER}" header or the "${TENANT_COOKIE}" cookie`,
        400,
      ),
    };
  }

  const rows = await db
    .select({ id: tenants.id })
    .from(tenants)
    .where(eq(tenants.id, tenantId))
    .limit(1);
  if (rows.length === 0) {
    return {
      ok: false,
      response: jsonError(`Tenant ${tenantId} does not exist`, 404),
    };
  }

  return { ok: true, tenantId };
}
