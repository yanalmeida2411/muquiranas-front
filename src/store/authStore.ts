"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { authApi } from "@/lib/api/auth";
import { tokenStorage } from "@/lib/api/token";
import type { LoginRequest, User } from "@/types/user";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthState {
  user: User | null;
  status: AuthStatus;
  /** Vira true quando o localStorage terminou de reidratar o store. */
  hydrated: boolean;

  login: (credentials: LoginRequest) => Promise<User>;
  logout: (options?: { callApi?: boolean }) => Promise<void>;
  setUser: (user: User | null) => void;
  /** Revalida a sessao contra a API no boot do app. */
  refreshSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      status: "loading",
      hydrated: false,

      async login(credentials) {
        const result = await authApi.login(credentials);
        tokenStorage.set(result.accessToken, result.refreshToken);
        set({ user: result.user, status: "authenticated" });
        return result.user;
      },

      async logout({ callApi = true } = {}) {
        if (callApi && tokenStorage.getAccess()) {
          // Falha no logout do servidor nao pode impedir a saida local.
          await authApi.logout().catch(() => undefined);
        }
        tokenStorage.clear();
        set({ user: null, status: "unauthenticated" });
      },

      setUser(user) {
        set({ user, status: user ? "authenticated" : "unauthenticated" });
      },

      async refreshSession() {
        if (!tokenStorage.getAccess()) {
          set({ user: null, status: "unauthenticated" });
          return;
        }
        try {
          const user = await authApi.me();
          set({ user, status: "authenticated" });
        } catch {
          // O client ja limpou o token e disparou o handler de 401.
          tokenStorage.clear();
          set({ user: null, status: "unauthenticated" });
        }
      },
    }),
    {
      name: "muquiranas.auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ user: state.user }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        state.hydrated = true;
        // O token e a fonte da verdade: sem token, o user em cache nao vale.
        state.status = tokenStorage.getAccess() && state.user ? "authenticated" : "unauthenticated";
      },
    },
  ),
);

export const selectUser = (state: AuthState) => state.user;
export const selectIsAuthenticated = (state: AuthState) => state.status === "authenticated";
