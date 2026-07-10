"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect } from "react";

import { api, ApiError } from "@/lib/api-client";
import { canCreateTicket, canManageTenant } from "@/lib/roles";
import type { SessionUserDTO } from "@/lib/types";

interface AuthContextValue {
  /** Signed-in user, or null while the session is still loading. */
  user: SessionUserDTO | null;
  isLoading: boolean;
  /** True for admins and super admins: may manage tickets and agents. */
  canManage: boolean;
  /** True for any role that may create tickets. */
  canCreateTicket: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
}

/**
 * Loads the session from `/api/auth/me` and redirects signed-out
 * visitors to the login screen. Children render only once a session
 * exists, so no tenant- or role-dependent query ever fires without one.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const meQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: api.auth.me,
    staleTime: 5 * 60 * 1000,
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.status === 401) &&
      failureCount < 1,
  });

  const signedOut =
    meQuery.error instanceof ApiError && meQuery.error.status === 401;

  useEffect(() => {
    if (signedOut) {
      router.replace("/login");
    }
  }, [signedOut, router]);

  const logout = useCallback(async () => {
    await api.auth.logout();
    queryClient.clear();
    router.replace("/login");
  }, [queryClient, router]);

  const user = meQuery.data ?? null;

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading: meQuery.isPending,
        canManage: user !== null && canManageTenant(user.role),
        canCreateTicket: user !== null && canCreateTicket(user.role),
        logout,
      }}
    >
      {user !== null ? children : null}
    </AuthContext.Provider>
  );
}
