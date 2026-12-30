"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/types";

interface AuthState {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  isAdmin: () => boolean;
}

/** Global auth state (JWT lives in HttpOnly cookies; this is the mirror). */
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      loading: true,
      setUser: (user) => set({ user }),
      setLoading: (loading) => set({ loading }),
      isAdmin: () => {
        const role = get().user?.role;
        return role !== null && role !== undefined && role !== "USER";
      },
    }),
    { name: "travelsaver-auth", partialize: (s) => ({ user: s.user }) },
  ),
);
