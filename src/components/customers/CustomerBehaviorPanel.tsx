"use client";

import { CalendarClock, Clock, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { Hint } from "@/components/ui/tooltip";
import { formatCurrency, formatQuantity } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { SEGMENT_DESCRIPTIONS, SEGMENT_VARIANT } from "@/lib/utils/analytics";
import type { CustomerBehavior, CustomerProductStat } from "@/types/analytics";

interface CustomerBehaviorPanelProps {
  data?: CustomerBehavior;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
}

/**
 * Perfil comportamental do cliente.
 *
 * O objetivo e responder, olhando uma tela so: quando ele vem, o que ele leva,
 * ha quanto tempo sumiu e se isso e normal para ele. Todos os numeros sao
 * agregados do backend — a tela nao calcula nada, so escolhe as palavras.
 */
export function CustomerBehaviorPanel({
  data,
  isLoading,
  error,
  onRetry,
}: CustomerBehaviorPanelProps) {
  if (error) {
    return (
      <Card>
        <QueryError error={error} onRetry={onRetry} compact />
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className="p-5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-4 h-24 rounded" />
      </Card>
    );
  }

  if (!data || data.salesCount === 0) {
    return (
      <Card>
        <EmptyState
          title="Ainda sem histórico"
          description="O perfil de consumo aparece depois da primeira compra registrada para este cliente."
          compact
        />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="min-w-0">
            <CardTitle>Perfil de consumo</CardTitle>
            <p className="mt-0.5 text-sm text-text-secondary">{describeRhythm(data)}</p>
          </div>
          <Hint label={SEGMENT_DESCRIPTIONS[data.segment]}>
            <Badge variant={SEGMENT_VARIANT[data.segment]}>{data.segmentLabel}</Badge>
          </Hint>
        </CardHeader>

        <CardContent>
          <div className="grid gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            <Fact
              icon={<Clock className="h-4 w-4" />}
              label="Horário preferido"
              value={data.preferredHourLabel || "—"}
            />
            <Fact
              icon={<CalendarClock className="h-4 w-4" />}
              label="Dia preferido"
              value={data.preferredWeekdayLabel || "—"}
            />
            <Fact
              label="Frequência média"
              value={
                data.averageIntervalDays === null
                  ? "—"
                  : `a cada ${Math.round(data.averageIntervalDays)} dias`
              }
              hint={`${data.visitCount} visita(s)`}
            />
            <Fact
              label="Valor estimado"
              value={formatCurrency(data.estimatedLifetimeValue)}
              hint="Projeção pelo ritmo atual"
            />
          </div>

          <div className="mt-3 grid gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-3">
            <Fact label="Maior compra" value={formatCurrency(data.largestSale)} />
            <Fact label="Menor compra" value={formatCurrency(data.smallestSale)} />
            <Fact label="Itens consumidos" value={formatQuantity(data.itemsBought)} />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <ProductList
          title="Produtos favoritos"
          description="O que ele mais consome, no total"
          products={data.topProducts}
          empty="Sem itens suficientes para um ranking."
        />

        <Card>
          <CardHeader>
            <CardTitle>Categorias preferidas</CardTitle>
          </CardHeader>
          <CardContent>
            {data.topCategories.length === 0 ? (
              <EmptyState title="Sem dados de categoria" compact />
            ) : (
              <ul className="space-y-2.5">
                {data.topCategories.slice(0, 5).map((category) => (
                  <li key={category.categoryId ?? category.categoryName} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate text-text-primary">{category.categoryName}</span>
                      <span className="tabular shrink-0 text-xs text-text-secondary">
                        {formatCurrency(category.revenue)} · {category.share.toFixed(0)}%
                      </span>
                    </div>
                    {/* Barra proporcional: a leitura de "o que ele mais consome"
                        e comparativa, e o numero sozinho nao mostra a proporcao. */}
                    <div className="h-1.5 overflow-hidden rounded-full bg-secondary/40">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${Math.min(100, category.share)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <ProductList
          title="Comprou recentemente"
          description="Nas últimas visitas"
          products={data.recentProducts}
          empty="Sem compras recentes."
          icon={<TrendingUp className="h-4 w-4 text-success" />}
        />

        <ProductList
          title="Deixou de comprar"
          description="Consumia antes e parou"
          products={data.droppedProducts}
          empty="Nada que ele consumia foi abandonado."
          icon={<TrendingDown className="h-4 w-4 text-warning" />}
        />
      </div>
    </div>
  );
}

/** A frase que resume o ritmo do cliente e se ele esta atrasado. */
function describeRhythm(data: CustomerBehavior): string {
  const parts: string[] = [];

  if (data.lastPurchaseAt) {
    const days = data.daysSinceLastPurchase;
    if (days === null) parts.push(`Última compra em ${formatDate(data.lastPurchaseAt)}`);
    else if (days === 0) parts.push("Comprou hoje");
    else parts.push(`Última compra há ${days} dia(s)`);
  }

  if (data.averageIntervalDays !== null && data.daysSinceLastPurchase !== null) {
    const expected = Math.round(data.averageIntervalDays);
    if (data.daysSinceLastPurchase > expected * 1.5) {
      parts.push(`costuma voltar a cada ${expected} dias — está atrasado`);
    } else {
      parts.push(`costuma voltar a cada ${expected} dias`);
    }
  }

  return parts.join(" · ") || "Sem histórico suficiente para um padrão.";
}

function Fact({
  icon,
  label,
  value,
  hint,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="bg-surface p-3">
      <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-text-muted">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold text-text-primary">{value}</p>
      {hint ? <p className="text-xs text-text-muted">{hint}</p> : null}
    </div>
  );
}

function ProductList({
  title,
  description,
  products,
  empty,
  icon,
}: {
  title: string;
  description: string;
  products: CustomerProductStat[];
  empty: string;
  icon?: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2">
            {icon}
            {title}
          </CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">{description}</p>
        </div>
      </CardHeader>
      <CardContent>
        {products.length === 0 ? (
          <EmptyState title={empty} compact />
        ) : (
          <ol className="space-y-2.5">
            {products.slice(0, 5).map((product, index) => (
              <li
                key={product.productId}
                className="flex items-baseline justify-between gap-3 text-sm"
              >
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="tabular w-4 shrink-0 text-xs text-text-muted">{index + 1}.</span>
                  <span className="truncate text-text-primary">{product.productName}</span>
                </span>
                <span className="tabular shrink-0 text-xs text-text-secondary">
                  {formatQuantity(product.quantity)}× · {formatCurrency(product.total)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
