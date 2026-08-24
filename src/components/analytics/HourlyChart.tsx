"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { ChartTooltip, type RechartsTooltipProps } from "@/components/charts/ChartTooltip";
import { useChartTheme } from "@/components/charts/useChartTheme";
import { formatCurrency, formatCurrencyCompact, formatInteger } from "@/lib/utils/currency";
import type { HourPoint, SalesByHour } from "@/types/analytics";

interface HourlyChartProps {
  data?: SalesByHour;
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
  return function renderTooltip({ active, payload }: RechartsTooltipProps<HourPoint>) {
    if (!active || !payload?.length) return null;
    const point = payload[0].payload;

    return (
      <ChartTooltip
        title={point.label}
        rows={[
          { label: "Faturamento", value: formatCurrency(point.revenue), color },
          { label: "Vendas", value: formatInteger(point.salesCount) },
          { label: "Clientes", value: formatInteger(point.customerCount) },
          { label: "Ticket médio", value: formatCurrency(point.averageTicket) },
        ]}
      />
    );
  };
}

/**
 * Faturamento por hora do dia.
 *
 * Uma medida rankeada, entao uma cor so: a identidade de cada barra vem do
 * rotulo do eixo, nao da cor. Pintar cada hora de uma cor gastaria o canal de
 * identidade re-codificando o que a altura ja mostra.
 */
export function HourlyChart({ data, isLoading, error, onRetry }: HourlyChartProps) {
  const chart = useChartTheme();
  const points = data?.points ?? [];
  const hasData = points.some((point) => point.revenue > 0);

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>Movimento por hora</CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">
            {data?.peakHour
              ? `Pico às ${data.peakHour.label} · ${formatCurrency(data.peakHour.revenue)}`
              : "Faturamento por hora do dia"}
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
                <XAxis dataKey="label" {...chart.axis} minTickGap={8} />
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
                  dataKey="revenue"
                  fill={chart.single}
                  // Cantos arredondados so na ponta de dados; a base fica
                  // ancorada no eixo.
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
