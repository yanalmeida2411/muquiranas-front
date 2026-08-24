"use client";

import Link from "next/link";
import { ShieldOff } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/EmptyState";
import { useAuth } from "@/hooks/useAuth";
import type { Capability } from "@/lib/permissions";

interface RequireCapabilityProps {
  capability: Capability;
  children: React.ReactNode;
}

/**
 * Guarda de tela por perfil.
 *
 * Isto e cortesia, nao seguranca: alguem que digite a URL direto ve esta
 * mensagem em vez de uma tela quebrada de 403, mas quem garante a regra e o
 * backend, que recusa a chamada de qualquer jeito. Nunca colocar aqui uma
 * verificacao que o servidor nao faca tambem.
 */
export function RequireCapability({ capability, children }: RequireCapabilityProps) {
  const { can, hydrated, home } = useAuth();

  // Antes da reidratacao nao da para decidir — mostrar o bloqueio agora faria
  // a tela piscar "sem permissao" para quem tem permissao.
  if (!hydrated) return null;

  if (!can(capability)) {
    return (
      <Card>
        <EmptyState
          icon={<ShieldOff />}
          title="Sem permissão para esta área"
          description="Seu perfil não tem acesso a esta tela. Se você precisa dela, peça a um administrador."
          action={
            <Button variant="secondary" asChild>
              {/* Volta para a tela inicial DO PERFIL: oferecer o dashboard a
                  quem acabou de ser barrado nele seria um beco sem saida. */}
              <Link href={home}>Voltar para o início</Link>
            </Button>
          }
        />
      </Card>
    );
  }

  return <>{children}</>;
}
