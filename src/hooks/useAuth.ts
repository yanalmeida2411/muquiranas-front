"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import { tokenStorage } from "@/lib/api/token";
import { canOperateRegister, homeFor, userCan, type Capability } from "@/lib/permissions";
import type { LoginRequest } from "@/types/user";

export function useAuth() {
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const hydrated = useAuthStore((state) => state.hydrated);
  const loginAction = useAuthStore((state) => state.login);
  const logoutAction = useAuthStore((state) => state.logout);
  const router = useRouter();
  const queryClient = useQueryClient();

  const login = useCallback(
    async (credentials: LoginRequest) => {
      const loggedUser = await loginAction(credentials);
      queryClient.clear();
      return loggedUser;
    },
    [loginAction, queryClient],
  );

  const logout = useCallback(async () => {
    await logoutAction();
    queryClient.clear();
    router.replace("/login");
  }, [logoutAction, queryClient, router]);

  /**
   * Reporta se o usuario logado pode executar a acao — cargo mais o ajuste
   * individual que o administrador tenha feito para ele.
   *
   * Serve para ESCONDER controles, nao para autorizar: a barreira real e o
   * backend, que responde 403. Ver lib/permissions.ts.
   */
  const can = useCallback((capability: Capability) => userCan(user, capability), [user]);

  /**
   * Se o usuario logado pode operar ESTE turno de caixa (fechar, lancar
   * sangria, ver o extrato). Complementa `can("cash.close")`, que responde so
   * pelo perfil: o vendedor fecha o caixa dele, nunca o de outro operador.
   * Mesma regra que o backend aplica — ver lib/permissions.ts.
   */
  const canOperateCash = useCallback(
    (ownerId: string | undefined) => canOperateRegister(user?.role, user?.id, ownerId),
    [user?.role, user?.id],
  );

  return {
    user,
    status,
    hydrated,
    isAuthenticated: status === "authenticated",
    /*
     * `isAdmin` foi removido daqui de proposito.
     *
     * Com dois cargos, "e admin?" e "pode isso?" eram a mesma pergunta. Com
     * cinco, deixaram de ser: as telas de caixa perguntavam `role === "ADMIN"`
     * para decidir quem enxerga turno alheio, e isso trancava o gerente para
     * fora de uma tela que o backend libera para ele. Quem responde por
     * permissao aqui e `can(capability)`; quem responde por turno e
     * `canOperateCash(ownerId)`.
     */
    can,
    canOperateCash,
    /** Rota inicial do usuario: dashboard para quem ve o dashboard, PDV para o resto. */
    home: homeFor(user),
    login,
    logout,
  };
}

/**
 * Protege as rotas do dashboard.
 * Espera a reidratacao do localStorage antes de decidir — sem isso o app
 * chutaria "nao autenticado" no primeiro paint e piscaria a tela de login.
 */
export function useRequireAuth() {
  const router = useRouter();
  const status = useAuthStore((state) => state.status);
  const hydrated = useAuthStore((state) => state.hydrated);
  const refreshSession = useAuthStore((state) => state.refreshSession);

  useEffect(() => {
    if (!hydrated) return;
    if (!tokenStorage.getAccess()) {
      router.replace("/login");
      return;
    }
    // Confirma com a API que o token ainda vale.
    void refreshSession();
  }, [hydrated, router, refreshSession]);

  return { status, hydrated, isReady: hydrated && status === "authenticated" };
}
