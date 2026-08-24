"use client";

import { Construction } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ApiError } from "@/lib/api/errors";
import { QueryError } from "@/components/common/QueryError";

/**
 * O modulo de comandas foi especificado pelo front (ver
 * Muquiranas/CONTRACT-DELTA-COMANDAS.md) e ainda nao existe no backend.
 * Enquanto /tabs responder 404, esta tela explica o estado em vez de
 * mostrar um erro generico que pareceria bug.
 */
export function isModuleMissing(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.status === 501);
}

export function TabsModulePending({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  if (!isModuleMissing(error)) {
    return <QueryError error={error} onRetry={onRetry} />;
  }

  return (
    <Card className="border-warning/25 bg-warning-subtle/40">
      <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-warning-subtle text-warning">
          <Construction className="h-6 w-6" />
        </span>

        <div className="max-w-md space-y-1.5">
          <h2 className="text-base font-semibold text-text-primary">
            Comandas ainda não disponíveis
          </h2>
          <p className="text-sm text-text-secondary">
            As telas de comanda estão prontas, mas os endpoints{" "}
            <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs">/api/v1/tabs</code>{" "}
            ainda não foram publicados pelo backend.
          </p>
          <p className="text-sm text-text-muted">
            A especificação completa está em{" "}
            <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs">
              CONTRACT-DELTA-COMANDAS.md
            </code>
            , na raiz do monorepo.
          </p>
        </div>

        <p className="text-xs text-text-muted">
          Enquanto isso, a venda direta pelo PDV funciona normalmente.
        </p>
      </CardContent>
    </Card>
  );
}
