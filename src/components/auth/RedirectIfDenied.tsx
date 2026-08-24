"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LogoMark } from "@/components/layout/Logo";
import { useAuth } from "@/hooks/useAuth";
import type { Capability } from "@/lib/permissions";

interface RedirectIfDeniedProps {
  capability: Capability;
  children: React.ReactNode;
}

/**
 * Guarda de rota que REDIRECIONA em vez de mostrar "sem permissao".
 *
 * A diferenca para RequireCapability e o destino: aquele mostra um aviso e
 * oferece o caminho de volta, que e o certo para uma tela que o usuario abriu
 * de proposito. Este e para a rota inicial ("/"), onde o aviso seria um beco
 * sem saida — o vendedor que digitar a URL do dashboard, ou clicar em um link
 * antigo, tem que simplesmente cair no PDV, que e a tela dele.
 *
 * Isto continua sendo conveniencia de interface, nao seguranca: as rotas do
 * dashboard sao restritas ao ADMIN no backend e respondem 403 para o vendedor
 * de qualquer jeito. Ver lib/permissions.ts.
 */
export function RedirectIfDenied({ capability, children }: RedirectIfDeniedProps) {
  const router = useRouter();
  const { can, hydrated, home } = useAuth();

  const allowed = can(capability);

  React.useEffect(() => {
    // Antes da reidratacao nao da para decidir: redirecionar agora chutaria
    // "sem permissao" para quem tem permissao.
    if (!hydrated || allowed) return;
    router.replace(home);
  }, [hydrated, allowed, home, router]);

  if (!hydrated || !allowed) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <LogoMark className="h-10 w-10 animate-pulse" />
        <p className="text-sm text-text-secondary">Carregando…</p>
      </div>
    );
  }

  return <>{children}</>;
}
