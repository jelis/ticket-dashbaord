/**
 * Shared tenant-context constants and helpers (safe on server and client).
 *
 * The active tenant travels with every request either as the
 * `x-tenant-id` header (set by the API client / external callers) or as
 * the `tenant_id` cookie (set by the dashboard's tenant switcher).
 */
export const TENANT_HEADER = "x-tenant-id";
export const TENANT_COOKIE = "tenant_id";

export function parseTenantId(raw: string | null | undefined): number | null {
  if (!raw) {
    return null;
  }
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : null;
}

export function tenantIdFromCookieHeader(
  cookieHeader: string | null,
): number | null {
  const match = (cookieHeader ?? "")
    .split(/;\s*/)
    .find((part) => part.startsWith(`${TENANT_COOKIE}=`));
  return parseTenantId(match?.slice(TENANT_COOKIE.length + 1));
}

/** Reads the active tenant from `document.cookie` (client only). */
export function readTenantCookie(): number | null {
  if (typeof document === "undefined") {
    return null;
  }
  return tenantIdFromCookieHeader(document.cookie);
}

/** Persists the active tenant for one year (client only). */
export function writeTenantCookie(tenantId: number) {
  document.cookie = `${TENANT_COOKIE}=${tenantId}; path=/; max-age=31536000; samesite=lax`;
}
