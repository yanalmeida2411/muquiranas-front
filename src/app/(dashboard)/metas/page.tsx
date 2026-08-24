"use client";

import * as React from "react";
import { Info, Plus, Target } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { RequireCapability } from "@/components/auth/RequireCapability";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { GoalForm } from "@/components/goals/GoalForm";
import { GoalCard } from "@/components/goals/GoalCard";
import { GoalHistoryList } from "@/components/goals/GoalHistoryList";
import { GoalOutcomeDialog } from "@/components/goals/GoalOutcomeDialog";
import { useClearGoalOutcome, useDeleteGoal, useGoalBoard, type GoalEntry } from "@/hooks/useGoals";
import { useTabParam } from "@/hooks/useTabParam";
import { formatInteger } from "@/lib/utils/currency";
import { goalDisplayName } from "@/lib/goals/derive";
import type { Goal, GoalOutcome } from "@/types/goal";

export default function MetasPage() {
  return (
    <RequireCapability capability="goals.manage">
      <React.Suspense fallback={null}>
        <MetasContent />
      </React.Suspense>
    </RequireCapability>
  );
}

const METAS_TABS = ["andamento", "historico"] as const;

function MetasContent() {
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Goal | null>(null);
  const [deleting, setDeleting] = React.useState<Goal | null>(null);
  const [reopening, setReopening] = React.useState<Goal | null>(null);
  const [outcomeTarget, setOutcomeTarget] = React.useState<{
    entry: GoalEntry;
    outcome: GoalOutcome;
  } | null>(null);

  const [tab, setTab] = useTabParam("aba", "andamento", METAS_TABS);

  const board = useGoalBoard();
  const deleteGoal = useDeleteGoal();
  const clearOutcome = useClearGoalOutcome();

  function openNew() {
    setEditing(null);
    setFormOpen(true);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Metas"
        description="Defina o objetivo, acompanhe o progresso e registre o resultado quando a janela fechar."
        actions={
          <Button variant="primary" onClick={openNew}>
            <Plus />
            Nova meta
          </Button>
        }
      />

      {board.managementFieldsMissing ? <ManagementPendingNotice /> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Em andamento"
          value={formatInteger(board.active.length)}
          loading={board.isLoading}
        />
        <MetricCard
          label="Atingidas"
          value={formatInteger(board.summary.achieved)}
          loading={board.isLoading}
        />
        <MetricCard
          label="Não atingidas"
          value={formatInteger(board.summary.missed)}
          loading={board.isLoading}
        />
        <MetricCard
          label="Taxa de sucesso"
          value={board.summary.total === 0 ? "—" : `${board.summary.successRate.toFixed(0)}%`}
          hint={
            board.summary.total === 0
              ? "Nenhuma meta encerrada ainda"
              : `${board.summary.total} meta(s) encerrada(s)`
          }
          loading={board.isLoading}
        />
      </div>

      {board.isError ? (
        <Card>
          <QueryError error={board.error} onRetry={board.refetch} />
        </Card>
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="andamento">
              Em andamento
              {board.active.length > 0 ? (
                <span className="tabular ml-1.5 text-text-muted">{board.active.length}</span>
              ) : null}
            </TabsTrigger>
            <TabsTrigger value="historico">
              Histórico
              {board.history.length > 0 ? (
                <span className="tabular ml-1.5 text-text-muted">{board.history.length}</span>
              ) : null}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="andamento" className="mt-4">
            {board.isLoading ? (
              <div className="grid gap-4 xl:grid-cols-2">
                <Skeleton className="h-44 rounded-lg" />
                <Skeleton className="h-44 rounded-lg" />
              </div>
            ) : board.active.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<Target />}
                  title="Nenhuma meta em andamento"
                  description="Crie uma meta de faturamento, lucro ou quantidade de vendas para acompanhar o ritmo do período."
                  action={
                    <Button variant="primary" onClick={openNew}>
                      <Plus />
                      Nova meta
                    </Button>
                  }
                />
              </Card>
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {board.active.map((entry) => (
                  <GoalCard
                    key={entry.goal.id}
                    entry={entry}
                    onEdit={() => {
                      setEditing(entry.goal);
                      setFormOpen(true);
                    }}
                    onMarkAchieved={() => setOutcomeTarget({ entry, outcome: "ACHIEVED" })}
                    onMarkMissed={() => setOutcomeTarget({ entry, outcome: "MISSED" })}
                    onRemove={() => setDeleting(entry.goal)}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="historico" className="mt-4">
            <Card className="overflow-hidden">
              {board.isLoading ? (
                <div className="space-y-2 p-4">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-14 rounded" />
                  ))}
                </div>
              ) : (
                <GoalHistoryList
                  entries={board.history}
                  onReopen={(entry) => setReopening(entry.goal)}
                />
              )}
            </Card>
          </TabsContent>
        </Tabs>
      )}

      <GoalForm open={formOpen} onOpenChange={setFormOpen} goal={editing} />

      <GoalOutcomeDialog
        open={Boolean(outcomeTarget)}
        onOpenChange={(open) => !open && setOutcomeTarget(null)}
        goal={outcomeTarget?.entry.goal ?? null}
        outcome={outcomeTarget?.outcome ?? "ACHIEVED"}
        realized={outcomeTarget?.entry.realized ?? null}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Remover meta?"
        description="O acompanhamento desta meta deixa de aparecer no dashboard e no histórico. As vendas não são afetadas."
        confirmLabel="Remover"
        loading={deleteGoal.isPending}
        onConfirm={async () => {
          if (!deleting) return;
          await deleteGoal.mutateAsync(deleting.id).catch(() => undefined);
          setDeleting(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(reopening)}
        onOpenChange={(open) => !open && setReopening(null)}
        title={reopening ? `Reabrir "${goalDisplayName(reopening)}"?` : "Reabrir meta?"}
        description="O encerramento manual é descartado e o resultado volta a ser calculado pelo sistema, a partir do movimento da janela."
        confirmLabel="Reabrir"
        loading={clearOutcome.isPending}
        onConfirm={async () => {
          if (!reopening) return;
          await clearOutcome.mutateAsync(reopening.id).catch(() => undefined);
          setReopening(null);
        }}
      />
    </div>
  );
}

/**
 * As metas funcionam sem os campos de gestao — o resultado e apurado da janela,
 * pelo movimento real. O que ainda nao existe e a persistencia de nome,
 * responsavel e encerramento manual. Dizer isso e melhor do que deixar o
 * administrador marcar "atingida" e ver o erro genErico do servidor.
 */
function ManagementPendingNotice() {
  return (
    <Card className="border-warning/25 bg-warning-subtle/40">
      <CardContent className="flex gap-3 px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
        <div className="space-y-1 text-sm">
          <p className="font-medium text-text-primary">
            Resultado apurado do movimento real; encerramento manual ainda pendente
          </p>
          <p className="text-text-secondary">
            O progresso e o histórico desta tela vêm do movimento do bar na janela de cada meta —
            são números reais. Já <strong>nome</strong>, <strong>responsável</strong> e o
            encerramento manual (“marcar como atingida / não atingida”) dependem dos campos e
            endpoints descritos em{" "}
            <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs">
              CONTRACT-DELTA-METAS.md
            </code>
            , ainda não publicados pelo backend.
          </p>
          <p className="text-xs text-text-muted">
            Enquanto isso, a descrição é gravada nas observações da meta, e o resultado continua
            sendo calculado automaticamente ao fim de cada janela.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
