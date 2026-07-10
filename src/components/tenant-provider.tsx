"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { api } from "@/lib/api-client";
import { readTenantCookie, writeTenantCookie } from "@/lib/tenant";
import type { TenantDTO } from "@/lib/types";

interface TenantContextValue {
  /** Active tenant, or null while it is still being restored/defaulted. */
  tenantId: number | null;
  tenants: TenantDTO[];
  isLoading: boolean;
  switchTenant: (tenantId: number) => void;
}

const TenantContext = createContext<TenantContextValue | null>(null);

export function useTenant(): TenantContextValue {
  const context = useContext(TenantContext);
  if (!context) {
    throw new Error("useTenant must be used inside <TenantProvider>");
  }
  return context;
}

/**
 * Owns the active-tenant state on the client: restores it from the
 * `tenant_id` cookie, defaults to the first tenant on first visit, and
 * clears the entire query cache on switch so no data from the previous
 * tenant ever bleeds into the next one.
 */
export function TenantProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  // undefined = cookie not read yet (first client render), null = no cookie.
  const [tenantId, setTenantId] = useState<number | null | undefined>(
    undefined,
  );

  const tenantsQuery = useQuery({
    queryKey: ["tenants"],
    queryFn: api.tenants.list,
    staleTime: 5 * 60 * 1000,
  });
  const tenants = tenantsQuery.data ?? [];

  useEffect(() => {
    setTenantId(readTenantCookie());
  }, []);

  // First visit (or stale cookie pointing at a deleted tenant):
  // fall back to the first available tenant.
  useEffect(() => {
    if (tenantId === undefined || !tenantsQuery.data) {
      return;
    }
    const isValid =
      tenantId !== null && tenantsQuery.data.some((t) => t.id === tenantId);
    if (!isValid && tenantsQuery.data.length > 0) {
      const fallback = tenantsQuery.data[0].id;
      writeTenantCookie(fallback);
      setTenantId(fallback);
    }
  }, [tenantId, tenantsQuery.data]);

  const switchTenant = useCallback(
    (nextTenantId: number) => {
      setTenantId((current) => {
        if (nextTenantId === current) {
          return current;
        }
        writeTenantCookie(nextTenantId);
        return nextTenantId;
      });
      // Every server resource is tenant-scoped: reset and refetch it all.
      void queryClient.resetQueries();
    },
    [queryClient],
  );

  return (
    <TenantContext.Provider
      value={{
        tenantId: typeof tenantId === "number" ? tenantId : null,
        tenants,
        isLoading: tenantId === undefined || tenantsQuery.isLoading,
        switchTenant,
      }}
    >
      {children}
    </TenantContext.Provider>
  );
}

/**
 * Holds back tenant-scoped page content until the active tenant is known,
 * so data queries never fire without tenant context.
 */
export function TenantGate({ children }: { children: React.ReactNode }) {
  const { tenantId, isLoading, tenants } = useTenant();

  if (tenantId !== null) {
    return <>{children}</>;
  }
  if (!isLoading && tenants.length === 0) {
    return (
      <p className="py-10 text-sm text-muted-foreground">
        No tenants exist yet. Seed the database (<code>pnpm db:seed</code>) or
        create a tenant to get started.
      </p>
    );
  }
  return null;
}
