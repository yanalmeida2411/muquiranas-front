"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { ChartTooltip, type RechartsTooltipProps } from "@/components/charts/ChartTooltip";
import { useChartTheme } from "@/components/charts/useChartTheme";
import { formatCurrency, formatCurrencyCompact, formatInteger } from "@/lib/utils/currency";
import type { ChartPeriod, SalesChartPoint } from "@/types/dashboard";

interface SalesChartProps {
  points: SalesChartPoint[];
  period: ChartPeriod;
  onPeriodChange: (period: ChartPeriod) => void;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
}

/**
 * O marcador colorido do tooltip tem de ser a MESMA cor da serie desenhada, e
 * essa cor agora depende do tema. Dai a fabrica: o componente injeta o valor
 * que o `useChartTheme` devolveu, em vez de a funcao de modulo ler uma
 * constante que so valia para a superficie clara.
 */
function makeTooltip(color: string) {
  return function renderTooltip({ active, payload }: RechartsTooltipProps<SalesChartPoint>) {
    if (!active || !payload?.length) return null;
    const point = payload[0].payload;

    return (
      <ChartTooltip
        title={point.label}
        rows={[
          { label: "Faturamento", value: formatCurrency(point.revenue), color },
          { label: "Vendas", value: formatInteger(point.salesCount) },
        ]}
      />
    );
  };
}

/** Serie unica: sem legenda — o titulo do card ja nomeia a medida. */
export function SalesChart({
  points,
  period,
  onPeriodChange,
  isLoading,
  error,
  onRetry,
}: SalesChartProps) {
  const chart = useChartTheme();
  const hasData = points.some((point) => point.revenue > 0);

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div>
          <CardTitle>Faturamento no período</CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">Vendas concluídas</p>
        </div>
        <Segmented
          size="sm"
          aria-label="Agrupamento do gráfico"
          value={period}
          onChange={onPeriodChange}
          options={[
            { value: "day", label: "Dia" },
            { value: "week", label: "Semana" },
            { value: "month", label: "Mês" },
          ]}
        />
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
              <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={chart.single} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={chart.single} stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid stroke={chart.ink.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" {...chart.axis} minTickGap={16} />
                <YAxis
                  {...chart.axis}
                  width={64}
                  tickFormatter={(value: number) => formatCurrencyCompact(value)}
                />
                <Tooltip
                  content={makeTooltip(chart.single) as never}
                  cursor={{ stroke: chart.ink.axis, strokeWidth: 1 }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke={chart.single}
                  strokeWidth={2}
                  fill="url(#revenue-fill)"
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: chart.surface }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
