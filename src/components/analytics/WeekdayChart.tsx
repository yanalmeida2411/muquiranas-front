"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { ChartTooltip, type RechartsTooltipProps } from "@/components/charts/ChartTooltip";
import { useChartTheme } from "@/components/charts/useChartTheme";
import { formatCurrency, formatCurrencyCompact, formatInteger } from "@/lib/utils/currency";
import { WEEKDAY_SHORT } from "@/lib/utils/analytics";
import type { SalesByWeekday, WeekdayPoint } from "@/types/analytics";

interface WeekdayChartProps {
  data?: SalesByWeekday;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
}

/**
 * O marcador colorido do tooltip tem de ser a MESMA cor da serie desenhada, e
 * essa cor agora depende do tema. Dai a fabrica: o componente injeta o valor
 * que o `useChartTheme` devolveu.
 */
function makeTooltip(color: string) {
  return function renderTooltip({ active, payload }: RechartsTooltipProps<WeekdayPoint>) {
    if (!active || !payload?.length) return null;
    const point = payload[0].payload;

    return (
      <ChartTooltip
        title={point.label}
        rows={[
          {
            label: "Média por dia",
            value: formatCurrency(point.averageRevenuePerDay),
            color,
          },
          { label: "Total no período", value: formatCurrency(point.revenue) },
          { label: "Vendas", value: formatInteger(point.salesCount) },
          { label: "Dias observados", value: formatInteger(point.daysObserved) },
        ]}
      />
    );
  };
}

/**
 * Faturamento por dia da semana.
 *
 * A barra mede a MEDIA POR DIA, nao o total. Um periodo de 30 dias costuma
 * cobrir cinco sextas e quatro segundas; comparar os totais faria a sexta
 * parecer melhor do que ela e. `daysObserved` vem do backend justamente para
 * essa normalizacao, e o total continua no tooltip para quem quiser o bruto.
 */
export function WeekdayChart({ data, isLoading, error, onRetry }: WeekdayChartProps) {
  const chart = useChartTheme();
  const points = data?.points ?? [];
  const hasData = points.some((point) => point.revenue > 0);

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>Movimento por dia da semana</CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">
            {data?.bestDay
              ? `Melhor dia: ${data.bestDay.label} · média de ${formatCurrency(data.bestDay.averageRevenuePerDay)}`
              : "Média de faturamento por dia"}
          </p>
        </div>
      </CardHeader>

      <CardContent className="flex-1">
        {error ? (
          <QueryError error={error} onRetry={onRetry} compact />
        ) : isLoading ? (
          <Skeleton className="h-[260px] rounded" />
        ) : !hasData ? (
          <EmptyState title="Nenhuma venda no período" compact />
        ) : (
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={chart.ink.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="weekday"
                  {...chart.axis}
                  tickFormatter={(value: number) => WEEKDAY_SHORT[value] ?? ""}
                />
                <YAxis
                  {...chart.axis}
                  width={64}
                  tickFormatter={(value: number) => formatCurrencyCompact(value)}
                />
                <Tooltip
                  content={makeTooltip(chart.single) as never}
                  cursor={{ fill: chart.ink.grid, fillOpacity: 0.4 }}
                />
                <Bar
                  dataKey="averageRevenuePerDay"
                  fill={chart.single}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
