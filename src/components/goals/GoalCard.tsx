"use client";

import {
  CalendarRange,
  CheckCircle2,
  MoreHorizontal,
  Pencil,
  Trash2,
  User,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { GoalProgressBar } from "@/components/analytics/GoalProgressBar";
import { goalDisplayName } from "@/lib/goals/derive";
import { formatDate } from "@/lib/utils/date";
import { GOAL_METRIC_LABELS, GOAL_STATUS_VARIANT } from "@/lib/utils/analytics";
import type { GoalEntry } from "@/hooks/useGoals";

interface GoalCardProps {
  entry: GoalEntry;
  onEdit: () => void;
  onMarkAchieved: () => void;
  onMarkMissed: () => void;
  onRemove: () => void;
}

/**
 * Uma meta em andamento.
 *
 * O cabecalho responde "que meta e essa e ate quando"; o corpo responde "como
 * ela esta". As duas acoes de encerramento ficam no menu, e nao como botoes
 * soltos: encerrar meta e decisao ocasional, e um botao permanente ao lado do
 * progresso convida a fechar a meta antes da hora.
 */
export function GoalCard({ entry, onEdit, onMarkAchieved, onMarkMissed, onRemove }: GoalCardProps) {
  const { goal, progress } = entry;
  const description = goal.description ?? goal.notes ?? "";

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle className="truncate">{goalDisplayName(goal)}</CardTitle>

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
            <span className="inline-flex items-center gap-1">
              <CalendarRange className="h-3.5 w-3.5 text-text-muted" />
              {formatDate(goal.startDate)} – {formatDate(goal.endDate)}
            </span>
            <span className="text-text-muted">{GOAL_METRIC_LABELS[goal.metric]}</span>
            {goal.ownerName ? (
              <span className="inline-flex items-center gap-1">
                <User className="h-3.5 w-3.5 text-text-muted" />
                {goal.ownerName}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {progress ? (
            <Badge variant={GOAL_STATUS_VARIANT[progress.status]}>{progress.statusLabel}</Badge>
          ) : null}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Ações de ${goalDisplayName(goal)}`}
              >
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={onEdit}>
                <Pencil />
                Editar
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onMarkAchieved}>
                <CheckCircle2 />
                Marcar como atingida
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onMarkMissed}>
                <XCircle />
                Marcar como não atingida
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem destructive onSelect={onRemove}>
                <Trash2 />
                Remover
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        {description ? (
          <p className="line-clamp-2 text-sm text-text-secondary">{description}</p>
        ) : null}

        {progress ? (
          <GoalProgressBar progress={progress} compact />
        ) : (
          // Sem progresso apurado a tela nao inventa uma barra em zero — isso
          // faria uma meta ainda sem dado parecer uma meta indo mal.
          <p className="text-sm text-text-muted">
            {entry.isLoadingResult
              ? "Apurando o realizado desta janela…"
              : "Ainda sem movimento apurado para esta janela."}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
