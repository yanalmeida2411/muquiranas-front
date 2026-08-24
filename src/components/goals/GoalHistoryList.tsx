"use client";

import { CheckCircle2, RotateCcw, Target, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/EmptyState";
import { cn } from "@/lib/utils/cn";
import { goalDisplayName } from "@/lib/goals/derive";
import { formatCurrency, formatInteger } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import {
  GOAL_METRIC_LABELS,
  GOAL_OUTCOME_LABELS,
  GOAL_OUTCOME_SOURCE_LABELS,
  GOAL_OUTCOME_VARIANT,
  isMoneyMetric,
} from "@/lib/utils/analytics";
import type { GoalEntry } from "@/hooks/useGoals";
import type { GoalOutcome } from "@/types/goal";

interface GoalHistoryListProps {
  entries: GoalEntry[];
  /** Só as encerradas manualmente podem ser reabertas. */
  onReopen: (entry: GoalEntry) => void;
}

/**
 * Historico de metas — o que bateu e o que nao bateu.
 *
 * Cada linha carrega objetivo, resultado alcancado, percentual, periodo e a
 * data de conclusao; quando a meta foi encerrada no braco, tambem o motivo.
 * Sem o resultado ao lado do alvo, "nao atingida" nao permite comparar nada:
 * perder por 2% e perder por 60% sao problemas diferentes.
 */
export function GoalHistoryList({ entries, onReopen }: GoalHistoryListProps) {
  if (entries.length === 0) {
    return (
      <EmptyState
        icon={<Target />}
        title="Nenhuma meta encerrada ainda"
        description="Quando uma janela terminar — ou quando você encerrar uma meta manualmente — ela aparece aqui com o resultado alcançado."
        compact
      />
    );
  }

  return (
    <ul className="divide-y divide-border/60">
      {entries.map((entry) => (
        <HistoryRow key={entry.goal.id} entry={entry} onReopen={() => onReopen(entry)} />
      ))}
    </ul>
  );
}

function HistoryRow({ entry, onReopen }: { entry: GoalEntry; onReopen: () => void }) {
  const { goal, resolution } = entry;
  const outcome = resolution.outcome as GoalOutcome;
  const achieved = outcome === "ACHIEVED";
  const money = isMoneyMetric(goal.metric);
  const format = (value: number) => (money ? formatCurrency(value) : formatInteger(value));

  const percent = resolution.percent;
  const manual = resolution.source === "MANUAL";

  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-3 px-4 py-3.5">
      <span
        className={cn(
          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
          achieved ? "bg-success-subtle text-success" : "bg-danger-subtle text-danger",
        )}
        aria-hidden="true"
      >
        {achieved ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
      </span>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium text-text-primary">{goalDisplayName(goal)}</p>
          <Badge variant={GOAL_OUTCOME_VARIANT[outcome]}>{GOAL_OUTCOME_LABELS[outcome]}</Badge>
        </div>

        <p className="text-xs text-text-muted">
          {GOAL_METRIC_LABELS[goal.metric]} · {formatDate(goal.startDate)} –{" "}
          {formatDate(goal.endDate)}
          {resolution.at ? ` · concluída em ${formatDate(resolution.at)}` : ""}
          {resolution.source ? ` · ${GOAL_OUTCOME_SOURCE_LABELS[resolution.source]}` : ""}
          {goal.ownerName ? ` · ${goal.ownerName}` : ""}
        </p>

        {resolution.notes ? (
          <p className="text-xs italic text-text-secondary">“{resolution.notes}”</p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-4">
        <div className="text-right">
          <p className="tabular text-sm font-semibold text-text-primary">
            {resolution.value === null ? "—" : format(resolution.value)}
            <span className="font-normal text-text-muted"> / {format(goal.targetValue)}</span>
          </p>
          <p className={cn("tabular text-xs", achieved ? "text-success" : "text-danger")}>
            {percent === null
              ? "resultado não apurado"
              : `${percent.toFixed(1).replace(".", ",")}%`}
          </p>
        </div>

        {/* Reabrir so faz sentido para o que uma pessoa fechou: o encerramento
            automatico volta sozinho se o dado mudar. */}
        {manual ? (
          <Button variant="ghost" size="icon-sm" aria-label="Reabrir meta" onClick={onReopen}>
            <RotateCcw />
          </Button>
        ) : null}
      </div>
    </li>
  );
}
