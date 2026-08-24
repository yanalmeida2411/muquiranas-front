"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import { formatCurrency, formatInteger } from "@/lib/utils/currency";
import {
  GOAL_METRIC_LABELS,
  GOAL_PERIOD_LABELS,
  GOAL_STATUS_VARIANT,
  isMoneyMetric,
} from "@/lib/utils/analytics";
import type { GoalProgress } from "@/types/goal";

interface GoalProgressBarProps {
  progress: GoalProgress;
  /** Esconde o cabecalho quando o contexto ja diz de que meta se trata. */
  compact?: boolean;
  className?: string;
}

/**
 * Barra de progresso de uma meta.
 *
 * Mostra DOIS valores na mesma barra: o preenchimento solido e o que ja foi
 * realizado; o marcador tracejado e onde a projecao indica que a janela vai
 * fechar. Ver os dois juntos e o que responde "estou no ritmo?" — so o
 * percentual atual nao responde, porque 50% no dia 10 e otimo e 50% no dia 28
 * e problema.
 *
 * O trio "realizado / objetivo / quanto falta" fica sempre visivel, inclusive
 * na versao compacta: e a leitura que o operador procura primeiro, e escondê-la
 * atras do cabecalho fazia o card de meta mostrar so uma porcentagem solta.
 */
export function GoalProgressBar({ progress, compact, className }: GoalProgressBarProps) {
  const { goal, status, statusLabel } = progress;
  const money = isMoneyMetric(goal.metric);
  const format = (value: number) => (money ? formatCurrency(value) : formatInteger(value));

  // A barra satura em 100%; o numero acima continua contando a verdade.
  const currentWidth = Math.min(100, Math.max(0, progress.percent));
  const projectedLeft = Math.min(100, Math.max(0, progress.projectedPercent));
  const reached = status === "ACHIEVED";
  const missed = status === "MISSED";

  return (
    <div className={cn("space-y-2", className)}>
      {compact ? null : (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-medium text-text-primary">
            Meta {GOAL_PERIOD_LABELS[goal.period].toLowerCase()} · {GOAL_METRIC_LABELS[goal.metric]}
          </p>
          <Badge variant={GOAL_STATUS_VARIANT[status]}>{statusLabel}</Badge>
        </div>
      )}

      {/* Realizado x objetivo em destaque: e a pergunta que o card responde. */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="tabular text-xl font-bold leading-none text-text-primary">
          {format(progress.currentValue)}
          <span className="text-sm font-medium text-text-muted">
            {" "}
            / {format(progress.targetValue)}
          </span>
        </p>
        <p
          className={cn(
            "tabular text-sm font-semibold",
            reached ? "text-success" : missed ? "text-danger" : "text-text-primary",
          )}
        >
          {progress.percent.toFixed(1).replace(".", ",")}% concluído
        </p>
      </div>

      <div className="space-y-1">
        <div
          className="relative h-2.5 w-full overflow-hidden rounded-full bg-secondary/40"
          role="progressbar"
          aria-valuenow={Math.round(progress.percent)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progresso da meta: ${Math.round(progress.percent)}%`}
        >
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-500",
              reached ? "bg-success" : missed ? "bg-danger" : "bg-accent",
            )}
            style={{ width: `${currentWidth}%` }}
          />

          {/* Marcador da projecao — so aparece enquanto a janela esta aberta e a
              estimativa diz algo diferente do que ja foi realizado. */}
          {progress.daysRemaining > 0 && projectedLeft > currentWidth ? (
            <span
              className="absolute inset-y-0 w-0.5 bg-text-secondary/70"
              style={{ left: `${projectedLeft}%` }}
              aria-hidden="true"
              title={`Projeção: ${format(progress.projectedValue)}`}
            />
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs">
          {reached ? (
            <span className="font-medium text-success">Meta atingida</span>
          ) : (
            <span className="text-text-secondary">
              Faltam <span className="tabular font-medium">{format(progress.remaining)}</span>
            </span>
          )}

          {progress.daysRemaining > 0 ? (
            <span className="text-text-muted">
              {format(progress.requiredDailyAverage)}/dia em {progress.daysRemaining} dia(s)
            </span>
          ) : (
            <span className="text-text-muted">Janela encerrada</span>
          )}
        </div>

        {progress.daysRemaining > 0 && !reached ? (
          <p className="text-xs text-text-muted">
            A projeção indica fechamento em {format(progress.projectedValue)} —{" "}
            {progress.projectedPercent >= 100 ? "acima" : "abaixo"} da meta (
            {progress.projectedPercent.toFixed(1).replace(".", ",")}%).
          </p>
        ) : null}
      </div>
    </div>
  );
}
