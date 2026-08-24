"use client";

import { ArrowDown, ArrowUp, CalendarRange, Minus, Sparkles, TriangleAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryError } from "@/components/common/QueryError";
import { EmptyState } from "@/components/common/EmptyState";
import { DateRangePicker } from "@/components/common/DateRangePicker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils/cn";
import { formatCurrency, formatChange, formatInteger } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { COMPARISON_MODES } from "@/lib/utils/analytics";
import {
  describeChange,
  lengthMismatch,
  SELECTED_CUSTOM,
  type Window,
} from "@/lib/analytics/comparison";
import type { DateRange } from "@/lib/utils/date";
import type { Comparison, MetricComparison } from "@/types/analytics";

interface ComparisonPanelProps {
  data?: Comparison;
  mode: string;
  onModeChange: (mode: string) => void;
  /** Janela de comparação escolhida a dedo — só no modo de período livre. */
  compareRange: DateRange | null;
  onCompareRangeChange: (range: DateRange | null) => void;
  previousWindow: Window | null;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
}

/**
 * Comparacao de periodos lado a lado.
 *
 * O seletor de modo manda em QUAIS janelas entram na conta. Os dois primeiros
 * modos seguem o periodo selecionado no topo da pagina — antes, o painel
 * ignorava esse filtro e comparava janelas de calendario fixas, o que colocava
 * uma comparacao de agosto inteiro ao lado de uma projecao de meio mes. Ver
 * `lib/analytics/comparison.ts`.
 */
export function ComparisonPanel({
  data,
  mode,
  onModeChange,
  compareRange,
  onCompareRangeChange,
  previousWindow,
  isLoading,
  error,
  onRetry,
}: ComparisonPanelProps) {
  const isCustom = mode === SELECTED_CUSTOM;
  const needsRange = isCustom && !previousWindow;

  const mismatch = data ? lengthMismatch(data.currentPeriod, data.previousPeriod) : null;

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex-wrap">
        <div className="min-w-0">
          <CardTitle>Comparação de períodos</CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">
            {data ? (
              <>
                <span className="tabular">
                  {formatDate(data.currentPeriod.startDate)} –{" "}
                  {formatDate(data.currentPeriod.endDate)}
                </span>{" "}
                <span className="text-text-muted">vs.</span>{" "}
                <span className="tabular">
                  {formatDate(data.previousPeriod.startDate)} –{" "}
                  {formatDate(data.previousPeriod.endDate)}
                </span>
              </>
            ) : (
              "Escolha o recorte"
            )}
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Select value={mode} onValueChange={onModeChange}>
            <SelectTrigger className="w-full sm:w-64">
              <SelectValue placeholder="Comparar" />
            </SelectTrigger>
            <SelectContent>
              {COMPARISON_MODES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {isCustom ? (
            <DateRangePicker
              value={compareRange}
              onChange={onCompareRangeChange}
              className="w-full sm:w-auto"
            />
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        {/* Comparar 15 dias com 31 e legitimo, mas ai a variacao fala de
            calendario e nao de desempenho. Dizer isso e obrigacao da tela. */}
        {mismatch !== null && data ? (
          <p className="flex items-start gap-2 rounded border border-warning/30 bg-warning-subtle/50 px-3 py-2 text-xs text-text-secondary">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
            <span>
              As janelas têm durações diferentes — a de comparação tem{" "}
              <strong className="text-text-primary">{mismatch} dia(s)</strong>. Parte da variação
              vem do tamanho do período, não do movimento do bar.
            </span>
          </p>
        ) : null}

        {error ? (
          <QueryError error={error} onRetry={onRetry} compact />
        ) : needsRange ? (
          <EmptyState
            icon={<CalendarRange />}
            title="Escolha o período de comparação"
            description="Selecione a segunda janela ao lado. A comparação usa exatamente as datas escolhidas, mesmo que os dois períodos tenham tamanhos diferentes."
            compact
          />
        ) : isLoading || !data ? (
          <div className="grid gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="bg-surface p-4">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="mt-2 h-6 w-32" />
                <Skeleton className="mt-2 h-3 w-20" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
            <Metric label="Faturamento" metric={data.revenue} format={formatCurrency} />
            <Metric label="Lucro" metric={data.profit} format={formatCurrency} />
            <Metric label="Ticket médio" metric={data.averageTicket} format={formatCurrency} />
            <Metric label="Vendas" metric={data.salesCount} format={formatInteger} />
            <Metric label="Clientes" metric={data.customers} format={formatInteger} />
            <Metric label="Itens vendidos" metric={data.itemsSold} format={formatInteger} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Metric({
  label,
  metric,
  format,
}: {
  label: string;
  metric: MetricComparison;
  format: (value: number) => string;
}) {
  const change = describeChange(metric);

  // "novo" e "sem movimento" NAO sao variacao percentual: o periodo anterior
  // zerado nao tem como virar porcentagem, e imprimir "0,0%" ali fazia um
  // periodo inaugural parecer um periodo estagnado.
  const Icon =
    change.kind === "up" || change.kind === "new"
      ? ArrowUp
      : change.kind === "down" || change.kind === "gone"
        ? ArrowDown
        : Minus;

  const tone =
    change.kind === "up" || change.kind === "new"
      ? "text-success"
      : change.kind === "down" || change.kind === "gone"
        ? "text-danger"
        : "text-text-muted";

  return (
    <div className="bg-surface p-4">
      <p className="text-xs uppercase tracking-wide text-text-muted">{label}</p>
      <p className="tabular mt-1 text-2xl font-bold text-text-primary">{format(metric.current)}</p>

      <p className={cn("mt-1.5 flex flex-wrap items-center gap-1 text-xs", tone)}>
        {change.kind === "new" ? (
          <>
            <Sparkles className="h-3 w-3" />
            <span>sem base anterior</span>
          </>
        ) : change.kind === "empty" ? (
          <span>sem movimento nos dois períodos</span>
        ) : (
          <>
            <Icon className="h-3 w-3" />
            <span className="tabular">{formatChange(change.percent ?? 0)}</span>
          </>
        )}
        {/* O valor anterior fica visivel: sem ele, "+12%" nao diz de quanto para quanto. */}
        {change.kind === "empty" ? null : (
          <span className="text-text-muted">de {format(metric.previous)}</span>
        )}
      </p>
    </div>
  );
}
