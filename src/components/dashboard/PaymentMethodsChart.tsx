"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { useChartTheme } from "@/components/charts/useChartTheme";
import { formatCurrency, formatInteger, formatPercent } from "@/lib/utils/currency";
import { PAYMENT_METHOD_LABELS } from "@/lib/utils/labels";
import type { PaymentMethodStat } from "@/types/dashboard";

interface PaymentMethodsChartProps {
  stats: PaymentMethodStat[];
  isLoading?: boolean;
}

/**
 * Barras rankeadas de uma unica medida.
 * Cada linha carrega o proprio rotulo, entao a identidade nunca depende da cor —
 * por isso uma cor so, em vez de seis hues competindo.
 */
export function PaymentMethodsChart({ stats, isLoading }: PaymentMethodsChartProps) {
  const chart = useChartTheme();
  const sorted = [...stats].sort((a, b) => b.total - a.total);
  const max = sorted[0]?.total ?? 0;

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Formas de pagamento</CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">Participação no faturamento</p>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-9 rounded" />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <EmptyState title="Nenhum pagamento no período" compact />
        ) : (
          <ul className="space-y-3">
            {sorted.map((stat) => (
              <li key={stat.paymentMethod}>
                <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate text-text-primary">
                    {PAYMENT_METHOD_LABELS[stat.paymentMethod]}
                  </span>
                  <span className="tabular shrink-0 text-text-secondary">
                    {formatCurrency(stat.total)}
                    <span className="ml-2 text-text-muted">{formatPercent(stat.percentage)}</span>
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div
                    className="h-2 flex-1 overflow-hidden rounded-[4px] bg-surface-hover"
                    role="img"
                    aria-label={`${PAYMENT_METHOD_LABELS[stat.paymentMethod]}: ${formatPercent(stat.percentage)} do faturamento`}
                  >
                    <div
                      className="h-full rounded-[4px]"
                      style={{
                        width: max > 0 ? `${Math.max((stat.total / max) * 100, 2)}%` : "0%",
                        backgroundColor: chart.single,
                      }}
                    />
                  </div>
                  <span className="tabular w-16 shrink-0 text-right text-xs text-text-muted">
                    {formatInteger(stat.salesCount)} {stat.salesCount === 1 ? "venda" : "vendas"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
