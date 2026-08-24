"use client";

import * as React from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency, formatChange, formatQuantity } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { ATTENTION_REASON_VARIANT } from "@/lib/utils/analytics";
import type { ForgottenProducts, ProductAttentionItem } from "@/types/analytics";

interface ForgottenProductsPanelProps {
  data?: ForgottenProducts;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
}

type BucketKey = "expiringSoon" | "notSelling" | "lowStock" | "outOfStock" | "declining";

/**
 * "Produtos que precisam de atenção".
 *
 * Cinco motivos diferentes, cada um pedindo uma acao diferente do dono:
 * vencendo pede promocao, parado pede decisao, sem estoque pede compra. Por
 * isso sao abas separadas em vez de uma lista unica ordenada por severidade —
 * misturar tudo transformaria a tela em algo para "olhar", nao para agir.
 */
export function ForgottenProductsPanel({
  data,
  isLoading,
  error,
  onRetry,
}: ForgottenProductsPanelProps) {
  const buckets = React.useMemo(
    () =>
      [
        {
          key: "expiringSoon" as BucketKey,
          label: "Vencendo",
          items: data?.expiringSoon ?? [],
          empty: `Nenhum produto vence nos próximos ${data?.expiryDays ?? 30} dias.`,
        },
        {
          key: "notSelling" as BucketKey,
          label: "Sem venda",
          items: data?.notSelling ?? [],
          empty: `Todo produto ativo vendeu nos últimos ${data?.staleDays ?? 30} dias.`,
        },
        {
          key: "lowStock" as BucketKey,
          label: "Estoque baixo",
          items: data?.lowStock ?? [],
          empty: "Nenhum produto abaixo do estoque mínimo.",
        },
        {
          key: "outOfStock" as BucketKey,
          label: "Sem estoque",
          items: data?.outOfStock ?? [],
          empty: "Nenhum produto zerado.",
        },
        {
          key: "declining" as BucketKey,
          label: "Em queda",
          items: data?.declining ?? [],
          empty: "Nenhuma queda relevante de vendas no período.",
        },
      ] as const,
    [data],
  );

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>Produtos que precisam de atenção</CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">
            {data && data.totalStuckValue > 0
              ? `${formatCurrency(data.totalStuckValue)} parados em estoque`
              : "Validade, giro e estoque"}
          </p>
        </div>
      </CardHeader>

      <CardContent className="flex-1">
        {error ? (
          <QueryError error={error} onRetry={onRetry} compact />
        ) : isLoading ? (
          <Skeleton className="h-[280px] rounded" />
        ) : (
          <Tabs defaultValue="expiringSoon">
            <TabsList className="mb-3 flex-wrap">
              {buckets.map((bucket) => (
                <TabsTrigger key={bucket.key} value={bucket.key}>
                  {bucket.label}
                  {bucket.items.length > 0 ? (
                    <span className="tabular ml-1.5 text-xs text-text-muted">
                      {bucket.items.length}
                    </span>
                  ) : null}
                </TabsTrigger>
              ))}
            </TabsList>

            {buckets.map((bucket) => (
              <TabsContent key={bucket.key} value={bucket.key}>
                {bucket.items.length === 0 ? (
                  <EmptyState title="Tudo certo por aqui" description={bucket.empty} compact />
                ) : (
                  <ul className="divide-y divide-border/60">
                    {bucket.items.map((item) => (
                      <ProductRow key={`${bucket.key}-${item.productId}`} item={item} />
                    ))}
                  </ul>
                )}
              </TabsContent>
            ))}
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}

function ProductRow({ item }: { item: ProductAttentionItem }) {
  return (
    <li>
      <Link
        href={`/produtos?search=${encodeURIComponent(item.sku)}`}
        className="flex items-start justify-between gap-3 py-2.5 transition-colors hover:bg-surface-hover"
      >
        <div className="min-w-0 space-y-0.5">
          <p className="truncate text-sm font-medium text-text-primary">{item.productName}</p>
          <p className="text-xs text-text-muted">
            {item.sku}
            {item.categoryName ? ` · ${item.categoryName}` : ""}
          </p>
          <p className="text-xs text-text-secondary">{describe(item)}</p>
        </div>

        <div className="shrink-0 space-y-1 text-right">
          <Badge variant={ATTENTION_REASON_VARIANT[item.reason]}>{item.reasonLabel}</Badge>
          {item.stockValue > 0 ? (
            <p className="tabular text-xs text-text-muted">
              {formatCurrency(item.stockValue)} parados
            </p>
          ) : null}
        </div>
      </Link>
    </li>
  );
}

/** A frase que diz o que esta acontecendo com este produto especificamente. */
function describe(item: ProductAttentionItem): string {
  switch (item.reason) {
    case "EXPIRING_SOON":
      if (item.daysToExpiry === null) return "Validade próxima.";
      if (item.daysToExpiry < 0) return `Venceu há ${Math.abs(item.daysToExpiry)} dia(s).`;
      if (item.daysToExpiry === 0) return "Vence hoje.";
      return `Vence em ${item.daysToExpiry} dia(s)${
        item.expiryDate ? ` — ${formatDate(item.expiryDate)}` : ""
      }.`;

    case "NOT_SELLING":
      return item.daysWithoutSale === null
        ? "Nunca foi vendido."
        : `Sem vender há ${item.daysWithoutSale} dia(s). Estoque: ${formatQuantity(item.stockQuantity)}.`;

    case "OUT_OF_STOCK":
      return "Estoque zerado — não pode ser vendido.";

    case "LOW_STOCK":
      return `${formatQuantity(item.stockQuantity)} em estoque, mínimo ${formatQuantity(item.minStock)}.`;

    case "DECLINING":
      return item.changePercent === null
        ? "Vendas em queda."
        : `Vendas ${formatChange(item.changePercent)} vs. período anterior (${formatQuantity(
            item.previousQuantity ?? 0,
          )} → ${formatQuantity(item.currentQuantity ?? 0)}).`;
  }
}
