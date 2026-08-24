"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Target } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MoneyInput } from "@/components/common/MoneyInput";
import { useUpdateGoal, useUpsertGoal } from "@/hooks/useGoals";
import { useUsers } from "@/hooks/useUsers";
import { useAuth } from "@/hooks/useAuth";
import { goalSchema, type GoalFormValues } from "@/lib/validations/goal.schema";
import {
  GOAL_METRICS,
  GOAL_METRIC_LABELS,
  GOAL_PERIODS,
  GOAL_PERIOD_LABELS,
  isMoneyMetric,
} from "@/lib/utils/analytics";
import { toApiDate } from "@/lib/utils/date";
import type { Goal } from "@/types/goal";

interface GoalFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal?: Goal | null;
}

/** Valor "sem responsável" no Select — string vazia nao e aceita pelo Radix. */
const NO_OWNER = "__none__";

const EMPTY: GoalFormValues = {
  name: "",
  description: "",
  period: "MONTHLY",
  metric: "REVENUE",
  targetValue: 0,
  referenceDate: "",
  startDate: "",
  endDate: "",
  ownerId: "",
};

export function GoalForm({ open, onOpenChange, goal }: GoalFormProps) {
  const upsertGoal = useUpsertGoal();
  const updateGoal = useUpdateGoal();
  const { can } = useAuth();

  // A lista de responsaveis so existe para quem administra usuarios: sem essa
  // permissao o GET /users responde 403, e um campo que sempre falha e pior do
  // que um campo ausente.
  const canPickOwner = can("users.manage");
  const users = useUsers({ page: 1, limit: 100, status: "active" });

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<GoalFormValues>({
    resolver: zodResolver(goalSchema),
    defaultValues: EMPTY,
  });

  React.useEffect(() => {
    if (!open) return;
    reset(
      goal
        ? {
            name: goal.name ?? "",
            // Meta antiga guardava a descricao em `notes`; ler os dois nessa
            // ordem faz o texto continuar aparecendo depois que o backend
            // publicar o campo proprio.
            description: goal.description ?? goal.notes ?? "",
            period: goal.period,
            metric: goal.metric,
            targetValue: goal.targetValue,
            referenceDate: goal.referenceDate,
            startDate: goal.startDate,
            endDate: goal.endDate,
            ownerId: goal.ownerId ?? "",
          }
        : {
            ...EMPTY,
            // Hoje: a janela é derivada dela pelo backend.
            referenceDate: toApiDate(new Date()) ?? "",
          },
    );
  }, [open, goal, reset]);

  const metric = watch("metric");
  const period = watch("period");
  const money = isMoneyMetric(metric);
  const isCustom = period === "CUSTOM";
  const isEditing = Boolean(goal);

  async function onSubmit(values: GoalFormValues) {
    const payload = {
      period: values.period,
      metric: values.metric,
      targetValue: values.targetValue,
      name: values.name || undefined,
      description: values.description || undefined,
      // A descricao vai TAMBEM em `notes`, que o backend ja persiste hoje.
      // Enquanto o campo proprio nao existe, o texto sobrevive; quando existir,
      // os dois carregam a mesma coisa e a leitura prefere `description`.
      notes: values.description || undefined,
      ownerId: values.ownerId || undefined,
      ...(isCustom
        ? { startDate: values.startDate, endDate: values.endDate }
        : { referenceDate: values.referenceDate || undefined }),
    };

    try {
      // Editar uma meta de janela livre precisa de id: duas campanhas podem
      // dividir o mesmo mes, e aí o upsert por periodo+metrica nao sabe qual
      // delas mudar.
      if (goal) await updateGoal.mutateAsync({ id: goal.id, payload });
      else await upsertGoal.mutateAsync(payload);
      onOpenChange(false);
    } catch {
      // Toast ja exibido pelo hook.
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar meta" : "Nova meta"}</DialogTitle>
          <DialogDescription>
            {isCustom
              ? "Período livre: a meta vale exatamente entre as duas datas informadas."
              : "Nos períodos fixos existe uma meta por combinação de período, métrica e janela — salvar sobre uma existente substitui a anterior."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            <Field
              label="Nome da meta"
              htmlFor="goal-name"
              error={errors.name?.message}
              hint="Como o time se refere a ela. Em branco, a tela usa o tipo e o período."
            >
              <Input
                id="goal-name"
                autoFocus
                placeholder="Setembro do sertanejo"
                invalid={Boolean(errors.name)}
                {...register("name")}
              />
            </Field>

            <Field label="Descrição" htmlFor="goal-description" error={errors.description?.message}>
              <Textarea
                id="goal-description"
                placeholder="O que essa meta representa e por que ela existe."
                {...register("description")}
              />
            </Field>

            <Field label="Período">
              <Controller
                control={control}
                name="period"
                render={({ field }) => (
                  <Segmented
                    aria-label="Período da meta"
                    value={field.value}
                    onChange={field.onChange}
                    options={GOAL_PERIODS.map((item) => ({
                      value: item,
                      label: GOAL_PERIOD_LABELS[item],
                    }))}
                  />
                )}
              />
            </Field>

            <Field label="Tipo da meta">
              <Controller
                control={control}
                name="metric"
                render={({ field }) => (
                  <Segmented
                    aria-label="Tipo da meta"
                    value={field.value}
                    onChange={field.onChange}
                    options={GOAL_METRICS.map((item) => ({
                      value: item,
                      label: GOAL_METRIC_LABELS[item],
                    }))}
                  />
                )}
              />
            </Field>

            <Field
              label={money ? "Valor objetivo" : "Quantidade objetivo"}
              htmlFor="goal-target"
              required
              error={errors.targetValue?.message}
            >
              <Controller
                control={control}
                name="targetValue"
                render={({ field }) =>
                  // Meta de contagem nao e dinheiro: campo numerico simples,
                  // sem mascara de moeda.
                  money ? (
                    <MoneyInput
                      id="goal-target"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      invalid={Boolean(errors.targetValue)}
                    />
                  ) : (
                    <Input
                      id="goal-target"
                      type="number"
                      min={1}
                      step={1}
                      className="tabular"
                      value={field.value || ""}
                      onChange={(event) => field.onChange(Number(event.target.value))}
                      onBlur={field.onBlur}
                      invalid={Boolean(errors.targetValue)}
                    />
                  )
                }
              />
            </Field>

            {isCustom ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Início do período"
                  htmlFor="goal-start"
                  required
                  error={errors.startDate?.message}
                >
                  <Input
                    id="goal-start"
                    type="date"
                    invalid={Boolean(errors.startDate)}
                    {...register("startDate")}
                  />
                </Field>
                <Field
                  label="Fim do período"
                  htmlFor="goal-end"
                  required
                  error={errors.endDate?.message}
                >
                  <Input
                    id="goal-end"
                    type="date"
                    invalid={Boolean(errors.endDate)}
                    {...register("endDate")}
                  />
                </Field>
              </div>
            ) : (
              <Field
                label="Janela"
                htmlFor="goal-reference"
                error={errors.referenceDate?.message}
                hint="Qualquer dia dentro do período. O sistema ajusta para o início da janela."
              >
                <Input id="goal-reference" type="date" {...register("referenceDate")} />
              </Field>
            )}

            {canPickOwner ? (
              <Field
                label="Responsável"
                error={errors.ownerId?.message}
                hint="Quem responde por esta meta. Opcional."
              >
                <Controller
                  control={control}
                  name="ownerId"
                  render={({ field }) => (
                    <Select
                      value={field.value || NO_OWNER}
                      onValueChange={(value) => field.onChange(value === NO_OWNER ? "" : value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sem responsável" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NO_OWNER}>Sem responsável</SelectItem>
                        {(users.data?.data ?? []).map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
            ) : null}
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
            <Button type="submit" variant="primary" loading={isSubmitting}>
              {isSubmitting ? null : <Target />}
              Salvar meta
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
