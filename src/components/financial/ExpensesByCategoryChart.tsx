"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { useChartTheme } from "@/components/charts/useChartTheme";
import { formatCurrency, formatPercent } from "@/lib/utils/currency";
import { EXPENSE_CATEGORY_LABELS } from "@/lib/utils/labels";
import type { ExpenseByCategory } from "@/types/dashboard";

interface ExpensesByCategoryChartProps {
  data: ExpenseByCategory[];
  isLoading?: boolean;
}

/**
 * Barras rankeadas de uma unica medida — cada linha e rotulada,
 * entao a identidade nao depende da cor.
 */
export function ExpensesByCategoryChart({ data, isLoading }: ExpensesByCategoryChartProps) {
  const chart = useChartTheme();
  const sorted = [...data].sort((a, b) => b.amount - a.amount);
  const max = sorted[0]?.amount ?? 0;

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Despesas por categoria</CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">Onde o dinheiro está saindo</p>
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
          <EmptyState title="Nenhuma despesa no período" compact />
        ) : (
          <ul className="space-y-3">
            {sorted.map((entry) => (
              <li key={entry.category}>
                <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate text-text-primary">
                    {EXPENSE_CATEGORY_LABELS[entry.category]}
                  </span>
                  <span className="tabular shrink-0 text-text-secondary">
                    {formatCurrency(entry.amount)}
                    <span className="ml-2 text-text-muted">{formatPercent(entry.percentage)}</span>
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-[4px] bg-surface-hover">
                  <div
                    className="h-full rounded-[4px]"
                    style={{
                      width: max > 0 ? `${Math.max((entry.amount / max) * 100, 2)}%` : "0%",
                      backgroundColor: chart.series.s2,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
