"use client";

import { Link2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { formatInteger } from "@/lib/utils/currency";
import type { ProductPairs } from "@/types/analytics";

interface ProductPairsPanelProps {
  data?: ProductPairs;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
}

/**
 * Produtos comprados juntos.
 *
 * Analise simples de coocorrencia, nao regra de associacao completa. Dois
 * numeros acompanham cada dupla porque sozinhos eles enganam:
 *
 * - `supportPercent` — que fatia das vendas tem a dupla. Suporte alto significa
 *   que o padrao acontece com frequencia.
 * - `confidencePercent` — de quem levou A, quantos levaram B. Confianca alta com
 *   suporte baixo e uma coincidencia de poucas vendas, nao um padrao.
 *
 * A leitura util e quando os dois sao altos ao mesmo tempo.
 */
export function ProductPairsPanel({ data, isLoading, error, onRetry }: ProductPairsPanelProps) {
  const pairs = data?.pairs ?? [];

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-text-muted" />
            Comprados juntos
          </CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">
            Base para combos, promoções e sugestão no PDV
          </p>
        </div>
      </CardHeader>

      <CardContent className="flex-1">
        {error ? (
          <QueryError error={error} onRetry={onRetry} compact />
        ) : isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-16 rounded" />
            ))}
          </div>
        ) : pairs.length === 0 ? (
          <EmptyState
            title="Nenhum par relevante no período"
            description="É preciso um volume mínimo de vendas com mais de um item para o padrão aparecer."
            compact
          />
        ) : (
          <ul className="divide-y divide-border/60">
            {pairs.map((pair) => (
              <li
                key={`${pair.productAId}-${pair.productBId}`}
                className="space-y-1 py-2.5 first:pt-0"
              >
                <p className="text-sm text-text-primary">{pair.suggestion}</p>
                <p className="tabular text-xs text-text-muted">
                  {formatInteger(pair.togetherCount)} venda(s) juntos ·{" "}
                  {pair.supportPercent.toFixed(1).replace(".", ",")}% das vendas ·{" "}
                  {pair.confidencePercent.toFixed(0)}% de quem leva{" "}
                  <span className="text-text-secondary">{pair.productAName}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
