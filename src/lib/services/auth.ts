import { createHmac, timingSafeEqual } from "node:crypto";

import { eq } from "drizzle-orm";
import type { NextResponse } from "next/server";

import { db } from "@/db";
import { agents } from "@/db/schema";
import { jsonError } from "@/lib/api-utils";
import { canManageTenant, type AgentRole } from "@/lib/roles";
import { resolveTenant } from "@/lib/services/tenants";
import type { SessionUserDTO } from "@/lib/types";

export const SESSION_COOKIE = "session_token";

/**
 * Demo-grade sessions: the cookie holds `<agentId>.<hmac>` so it cannot
 * be forged without the secret, but there is no expiry or revocation.
 * A production deployment should set a real secret, but we keep a checked-in
 * fallback so demo deployments can boot without extra configuration.
 */
function resolveSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret) {
    return secret;
  }
  return "supportdesk-dev-secret-change-me";
}

const SESSION_SECRET = resolveSessionSecret();

function sign(agentId: number): string {
  return createHmac("sha256", SESSION_SECRET)
    .update(String(agentId))
    .digest("base64url");
}

export function createSessionToken(agentId: number): string {
  return `${agentId}.${sign(agentId)}`;
}

export function verifySessionToken(token: string): number | null {
  const [rawId, signature] = token.split(".");
  const agentId = Number(rawId);
  if (!Number.isInteger(agentId) || agentId <= 0 || !signature) {
    return null;
  }
  const expected = Buffer.from(sign(agentId));
  const received = Buffer.from(signature);
  if (
    expected.length !== received.length ||
    !timingSafeEqual(expected, received)
  ) {
    return null;
  }
  return agentId;
}

function sessionTokenFromCookieHeader(
  cookieHeader: string | null,
): string | null {
  const match = (cookieHeader ?? "")
    .split(/;\s*/)
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return match ? match.slice(SESSION_COOKIE.length + 1) : null;
}

export async function getSessionUser(
  request: Request,
): Promise<SessionUserDTO | null> {
  const token = sessionTokenFromCookieHeader(request.headers.get("cookie"));
  if (!token) {
    return null;
  }
  const agentId = verifySessionToken(token);
  if (agentId === null) {
    return null;
  }

  const user = await db.query.agents.findFirst({
    where: eq(agents.id, agentId),
    with: { tenant: { columns: { name: true } } },
  });
  if (!user) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
    tenantName: user.tenant?.name ?? null,
  };
}

type ResolvedAuth =
  | { ok: true; user: SessionUserDTO; tenantId: number }
  | { ok: false; response: NextResponse };

/**
 * Authenticates an API request and resolves the tenant it operates in.
 *
 * - Super admins pick their tenant via the `x-tenant-id` header or the
 *   `tenant_id` cookie (the tenant switcher), exactly as before.
 * - Admins and agents are always locked to their own tenant; any header
 *   or cookie they send is ignored, so they can never read or write
 *   another tenant's data.
 * - Pass `manage: true` for endpoints reserved for admins/super admins.
 */
export async function requireAuth(
  request: Request,
  options: { manage?: boolean } = {},
): Promise<ResolvedAuth> {
  const user = await getSessionUser(request);
  if (!user) {
    return {
      ok: false,
      response: jsonError("Authentication required: please sign in", 401),
    };
  }

  if (options.manage && !canManageTenant(user.role)) {
    return {
      ok: false,
      response: jsonError(
        "You do not have permission to perform this action",
        403,
      ),
    };
  }

  if (user.role === "super_admin") {
    const tenant = await resolveTenant(request);
    if (!tenant.ok) {
      return tenant;
    }
    return { ok: true, user, tenantId: tenant.tenantId };
  }

  if (user.tenantId === null) {
    // Data invariant: only super admins may exist without a tenant.
    return {
      ok: false,
      response: jsonError("Your account is not linked to a tenant", 403),
    };
  }

  return { ok: true, user, tenantId: user.tenantId };
}

export type { AgentRole };
