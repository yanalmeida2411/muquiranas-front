"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, XCircle } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/ui/field";
import { useSetGoalOutcome } from "@/hooks/useGoals";
import { goalOutcomeSchema, type GoalOutcomeFormValues } from "@/lib/validations/goal.schema";
import { goalDisplayName, percentOf } from "@/lib/goals/derive";
import { formatCurrency, formatInteger } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { isMoneyMetric } from "@/lib/utils/analytics";
import type { Goal, GoalOutcome } from "@/types/goal";

interface GoalOutcomeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal: Goal | null;
  outcome: GoalOutcome;
  /** Realizado apurado na janela. `null` quando nao foi possivel apurar. */
  realized: number | null;
}

/**
 * Encerramento manual de uma meta.
 *
 * O sistema ja calcula sozinho se a meta bateu — comparando o realizado da
 * janela com o alvo. Este dialogo existe para o caso que a aritmetica nao
 * enxerga: o evento que foi cancelado, a meta que perdeu o sentido no meio do
 * mes, a venda que entrou por fora do sistema. Por isso a decisao manual VENCE
 * o calculo, e por isso "nao atingida" exige um motivo: um historico de metas
 * perdidas sem explicacao nao serve para comparar desempenho depois.
 */
export function GoalOutcomeDialog({
  open,
  onOpenChange,
  goal,
  outcome,
  realized,
}: GoalOutcomeDialogProps) {
  const setOutcome = useSetGoalOutcome();
  const achieved = outcome === "ACHIEVED";

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GoalOutcomeFormValues>({
    resolver: zodResolver(goalOutcomeSchema),
    defaultValues: { outcome, notes: "" },
  });

  React.useEffect(() => {
    if (open) reset({ outcome, notes: "" });
  }, [open, outcome, reset]);

  if (!goal) return null;

  const money = isMoneyMetric(goal.metric);
  const format = (value: number) => (money ? formatCurrency(value) : formatInteger(value));
  const percent = realized === null ? null : percentOf(realized, goal.targetValue);

  async function submit(values: GoalOutcomeFormValues) {
    if (!goal) return;
    try {
      await setOutcome.mutateAsync({
        id: goal.id,
        payload: {
          outcome,
          notes: values.notes || undefined,
          // Congela o realizado no encerramento: sem isso, uma venda lancada
          // com atraso reescreveria o resultado de uma meta ja encerrada.
          value: realized ?? undefined,
        },
      });
      onOpenChange(false);
    } catch {
      // Toast ja exibido pelo hook.
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>
            {achieved ? "Marcar como atingida" : "Marcar como não atingida"}
          </DialogTitle>
          <DialogDescription>
            {goalDisplayName(goal)} · {formatDate(goal.startDate)} – {formatDate(goal.endDate)}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(submit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            <dl className="space-y-1.5 rounded border border-border bg-surface-hover p-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-text-secondary">Objetivo</dt>
                <dd className="tabular font-medium text-text-primary">
                  {format(goal.targetValue)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-text-secondary">Realizado apurado</dt>
                <dd className="tabular font-medium text-text-primary">
                  {realized === null ? "—" : format(realized)}
                </dd>
              </div>
              {percent !== null ? (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-text-secondary">Percentual</dt>
                  <dd className="tabular font-medium text-text-primary">
                    {percent.toFixed(1).replace(".", ",")}%
                  </dd>
                </div>
              ) : null}
            </dl>

            <p className="text-xs text-text-muted">
              {achieved
                ? "O resultado apurado fica registrado no histórico como o alcançado nesta janela."
                : "O motivo aparece no histórico ao lado do resultado — é o que permite comparar desempenho depois."}
            </p>

            <Field
              label={achieved ? "Observação" : "Motivo"}
              htmlFor="goal-outcome-notes"
              required={!achieved}
              error={errors.notes?.message}
            >
              <Textarea
                id="goal-outcome-notes"
                autoFocus
                placeholder={
                  achieved
                    ? "Bateu na última semana, puxada pelo show de sábado."
                    : "Duas semanas de chuva e o feriado caiu na segunda."
                }
                {...register("notes")}
              />
            </Field>
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button type="submit" variant={achieved ? "success" : "danger"} loading={isSubmitting}>
              {isSubmitting ? null : achieved ? <CheckCircle2 /> : <XCircle />}
              {achieved ? "Confirmar meta atingida" : "Confirmar não atingida"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
