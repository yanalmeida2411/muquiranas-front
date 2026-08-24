"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { useChartTheme } from "@/components/charts/useChartTheme";
import { formatCurrency, formatInteger } from "@/lib/utils/currency";
import { WEEKDAY_SHORT } from "@/lib/utils/analytics";
import type { Heatmap, HeatmapCell } from "@/types/analytics";

interface MovementHeatmapProps {
  data?: Heatmap;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
}

/** Chave da celula na matriz 7x24. */
const cellKey = (weekday: number, hour: number) => weekday * 24 + hour;

/**
 * Mapa de movimento: dia da semana x hora.
 *
 * O backend manda so as celulas com movimento (array plano) — 168 zeros seriam
 * desperdicio de rede. A matriz e montada aqui.
 *
 * As horas exibidas sao recortadas ao intervalo em que o bar realmente opera.
 * Mostrar 00h–23h num bar que abre as 17h gastaria dois tercos da largura com
 * celulas vazias e espremeria justamente a faixa que interessa.
 */
export function MovementHeatmap({ data, isLoading, error, onRetry }: MovementHeatmapProps) {
  const chart = useChartTheme();
  const grid = React.useMemo(() => {
    const map = new Map<number, HeatmapCell>();
    for (const cell of data?.cells ?? []) {
      map.set(cellKey(cell.weekday, cell.hour), cell);
    }
    return map;
  }, [data]);

  const hours = React.useMemo(() => {
    const active = (data?.cells ?? []).map((cell) => cell.hour);
    if (active.length === 0) return [] as number[];
    // Uma hora de folga de cada lado ajuda a enxergar onde o movimento começa
    // e onde termina, em vez de cortar exatamente na primeira venda.
    const min = Math.max(0, Math.min(...active) - 1);
    const max = Math.min(23, Math.max(...active) + 1);
    return Array.from({ length: max - min + 1 }, (_, index) => min + index);
  }, [data]);

  const hasData = (data?.cells.length ?? 0) > 0;

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>Mapa de movimento</CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">
            {data?.peakLabel
              ? `Período mais movimentado: ${data.peakLabel}`
              : "Cruzamento de dia da semana e hora"}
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
          <div className="space-y-3">
            {/* A tabela rola sozinha em telas estreitas; a pagina nao rola na horizontal. */}
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-[2px] text-xs">
                <caption className="sr-only">
                  Quantidade de vendas por dia da semana e hora do dia
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="w-10">
                      <span className="sr-only">Dia da semana</span>
                    </th>
                    {hours.map((hour) => (
                      <th
                        key={hour}
                        scope="col"
                        className="pb-1 text-center font-medium text-text-muted"
                      >
                        {hour}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {WEEKDAY_SHORT.map((label, weekday) => (
                    <tr key={weekday}>
                      <th
                        scope="row"
                        className="pr-2 text-right font-medium uppercase text-text-muted"
                      >
                        {label}
                      </th>
                      {hours.map((hour) => {
                        const cell = grid.get(cellKey(weekday, hour));
                        const intensity = cell?.intensity ?? 0;
                        return (
                          <td key={hour} className="p-0">
                            <div
                              // O `title` e o tooltip: numa grade de 168 celulas
                              // o nativo do navegador acerta a posicao melhor do
                              // que um popover custom, e funciona no teclado.
                              title={
                                cell
                                  ? `${label}, ${hour}h — ${formatInteger(cell.salesCount)} venda(s), ${formatCurrency(cell.revenue)}`
                                  : `${label}, ${hour}h — sem vendas`
                              }
                              className="h-7 w-full min-w-[22px] rounded-[3px] transition-transform hover:scale-110"
                              style={{
                                backgroundColor: cell
                                  ? chart.step(intensity)
                                  : chart.sequentialEmpty,
                              }}
                            >
                              <span className="sr-only">
                                {cell
                                  ? `${cell.salesCount} vendas, ${formatCurrency(cell.revenue)}`
                                  : "sem vendas"}
                              </span>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Legend maxSales={data?.maxSales ?? 0} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Legenda da rampa sequencial: o leitor precisa saber o que a cor mede. */
function Legend({ maxSales }: { maxSales: number }) {
  // A legenda desenha a propria rampa, entao le a mesma paleta do mapa.
  const chart = useChartTheme();

  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted">
      <span className="flex items-center gap-1.5">
        <span
          className="h-3 w-3 rounded-[3px]"
          style={{ backgroundColor: chart.sequentialEmpty }}
          aria-hidden="true"
        />
        sem vendas
      </span>

      <span className="flex items-center gap-1.5">
        <span>menos</span>
        <span className="flex gap-[2px]" aria-hidden="true">
          {chart.sequential.map((color) => (
            <span
              key={color}
              className="h-3 w-4 rounded-[3px]"
              style={{ backgroundColor: color }}
            />
          ))}
        </span>
        <span>mais</span>
      </span>

      {maxSales > 0 ? (
        <span className="tabular">pico: {formatInteger(maxSales)} vendas em uma hora</span>
      ) : null}
    </div>
  );
}
