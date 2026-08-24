"use client";

import { Info, TrendingDown, TrendingUp, Minus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryError } from "@/components/common/QueryError";
import { Hint } from "@/components/ui/tooltip";
import { GoalProgressBar } from "./GoalProgressBar";
import { cn } from "@/lib/utils/cn";
import { formatCurrency, formatChange, formatInteger } from "@/lib/utils/currency";
import type { Projection } from "@/types/analytics";

interface ProjectionCardProps {
  data?: Projection;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
}

const METHOD_EXPLANATION: Record<string, string> = {
  WEEKDAY_WEIGHTED:
    "Cada dia restante é estimado pelo desempenho histórico daquele dia da semana. Uma sexta pesa como sexta, não como média.",
  DAILY_AVERAGE:
    "Média diária do período aplicada aos dias que faltam. É o método usado quando ainda não há histórico suficiente para pesar por dia da semana.",
};

/**
 * Projecao de fechamento do periodo.
 *
 * O vocabulario aqui e deliberado: "projecao", "estimativa", "tendencia" —
 * nunca "vai vender". O card sempre mostra o metodo e a confianca junto do
 * numero, porque uma projecao sem qualificador vira promessa na cabeca de quem
 * le, e ninguem deve tomar decisao de compra achando que o numero e certeza.
 */
export function ProjectionCard({ data, isLoading, error, onRetry }: ProjectionCardProps) {
  if (error) {
    return (
      <Card>
        <QueryError error={error} onRetry={onRetry} compact />
      </Card>
    );
  }

  if (isLoading || !data) {
    return (
      <Card className="p-5">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="mt-3 h-10 w-48" />
        <Skeleton className="mt-4 h-3 w-full" />
      </Card>
    );
  }

  const TrendIcon =
    data.trendDirection === "UP"
      ? TrendingUp
      : data.trendDirection === "DOWN"
        ? TrendingDown
        : Minus;

  return (
    <Card>
      <CardHeader>
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2">
            Projeção do período
            <Hint label={METHOD_EXPLANATION[data.method] ?? "Estimativa baseada no histórico."}>
              <span className="text-text-muted">
                <Info className="h-3.5 w-3.5" />
                <span className="sr-only">Como a projeção é calculada</span>
              </span>
            </Hint>
          </CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">
            {data.daysElapsed} de {data.daysTotal} dias · faltam {data.daysRemaining}
          </p>
        </div>

        <Badge
          variant={
            data.confidence >= 0.7 ? "success" : data.confidence >= 0.4 ? "warning" : "neutral"
          }
        >
          Confiança {data.confidenceLabel}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-text-muted">Realizado até agora</p>
            <p className="tabular mt-1 text-2xl font-bold text-text-primary">
              {formatCurrency(data.currentRevenue)}
            </p>
            <p className="mt-0.5 text-xs text-text-muted">
              {formatInteger(data.currentSales)} venda(s)
            </p>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wide text-text-muted">
              Estimativa de fechamento
            </p>
            {/* Tracejado e o sinal visual de "isto ainda nao aconteceu". */}
            <p className="tabular mt-1 border-b border-dashed border-border pb-0.5 text-2xl font-bold text-text-primary">
              {formatCurrency(data.projectedRevenue)}
            </p>
            <p
              className={cn(
                "mt-0.5 flex items-center gap-1 text-xs",
                data.trendDirection === "UP" && "text-success",
                data.trendDirection === "DOWN" && "text-danger",
                data.trendDirection === "STABLE" && "text-text-muted",
              )}
            >
              <TrendIcon className="h-3 w-3" />
              <span className="tabular">{formatChange(data.changePercent)}</span>
              <span className="text-text-muted">vs. período anterior</span>
            </p>
          </div>
        </div>

        <p className="text-xs text-text-muted">
          Média de {formatCurrency(data.dailyAverage)} por dia.{" "}
          {METHOD_EXPLANATION[data.method] ?? ""}
        </p>

        {data.goal ? (
          <div className="border-t border-border pt-4">
            <GoalProgressBar progress={data.goal} />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
