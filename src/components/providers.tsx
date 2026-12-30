"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import { Toaster } from "@/components/ui/toaster";
import { BiometricLock } from "@/components/security/biometric-lock";
import type { User } from "@/types";

/**
 * App-wide providers: TanStack Query, auth bootstrap (calls /auth/me once
 * and mirrors the session into the Zustand store) and the toast viewport.
 */

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
        },
      }),
  );
  const setUser = useAuthStore((s) => s.setUser);
  const setLoading = useAuthStore((s) => s.setLoading);

  useEffect(() => {
    let alive = true;
    api
      .get<{ user: User }>("/auth/me")
      .then((data) => {
        if (alive) setUser(data.user);
      })
      .catch(() => {
        if (alive) setUser(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [setUser, setLoading]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <BiometricLock />
      <Toaster />
    </QueryClientProvider>
  );
}
