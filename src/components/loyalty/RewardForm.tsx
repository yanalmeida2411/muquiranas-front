"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Segmented } from "@/components/ui/segmented";
import { MoneyInput } from "@/components/common/MoneyInput";
import { ProductPicker } from "./ProductPicker";
import { useCreateReward, useUpdateReward } from "@/hooks/useLoyalty";
import { rewardSchema, type RewardFormValues } from "@/lib/validations/reward.schema";
import { REWARD_TYPES, REWARD_TYPE_LABELS } from "@/lib/utils/loyalty";
import { ApiError } from "@/lib/api/errors";
import type { Reward } from "@/types/loyalty";

interface RewardFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reward?: Reward | null;
}

const EMPTY: RewardFormValues = {
  name: "",
  description: "",
  type: "CUSTOM",
  pointsCost: 100,
  productId: null,
  discountValue: 0,
  hasStockLimit: false,
  stock: 0,
  isActive: true,
};

export function RewardForm({ open, onOpenChange, reward }: RewardFormProps) {
  const createReward = useCreateReward();
  const updateReward = useUpdateReward();
  const isEditing = Boolean(reward);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RewardFormValues>({
    resolver: zodResolver(rewardSchema),
    defaultValues: EMPTY,
  });

  React.useEffect(() => {
    if (!open) return;
    reset(
      reward
        ? {
            name: reward.name,
            description: reward.description,
            type: reward.type,
            pointsCost: reward.pointsCost,
            productId: reward.productId,
            discountValue: reward.discountValue,
            hasStockLimit: reward.stock !== null,
            stock: reward.stock ?? 0,
            isActive: reward.isActive,
          }
        : EMPTY,
    );
  }, [open, reward, reset]);

  const type = watch("type");
  const hasStockLimit = watch("hasStockLimit");

  async function onSubmit(values: RewardFormValues) {
    const payload = {
      name: values.name,
      description: values.description || "",
      type: values.type,
      pointsCost: values.pointsCost,
      // Só viaja o alvo que o tipo escolhido usa — mandar os dois confundiria
      // a validação do backend, que exige o campo certo por tipo.
      productId: values.type === "PRODUCT" ? values.productId : null,
      discountValue: values.type === "DISCOUNT" ? values.discountValue : 0,
      stock: values.hasStockLimit ? values.stock : null,
    };

    try {
      if (reward) {
        await updateReward.mutateAsync({
          id: reward.id,
          payload: { ...payload, isActive: values.isActive },
        });
      } else {
        await createReward.mutateAsync(payload);
      }
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiError) {
        for (const [field, message] of Object.entries(error.fieldErrors())) {
          setError(field as keyof RewardFormValues, { type: "server", message });
        }
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar recompensa" : "Nova recompensa"}</DialogTitle>
          <DialogDescription>
            O que o cliente pode trocar pelos pontos acumulados.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            <Field label="Nome" htmlFor="reward-name" required error={errors.name?.message}>
              <Input
                id="reward-name"
                autoFocus
                placeholder="Chopp grátis"
                invalid={Boolean(errors.name)}
                {...register("name")}
              />
            </Field>

            <Field label="Tipo">
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Segmented
                    aria-label="Tipo de recompensa"
                    value={field.value}
                    onChange={field.onChange}
                    options={REWARD_TYPES.map((item) => ({
                      value: item,
                      label: REWARD_TYPE_LABELS[item],
                    }))}
                  />
                )}
              />
            </Field>

            {type === "PRODUCT" ? (
              <Field
                label="Produto"
                required
                error={errors.productId?.message}
                hint="O cliente leva este item do catálogo."
              >
                <Controller
                  control={control}
                  name="productId"
                  render={({ field }) => (
                    <ProductPicker value={field.value} onChange={field.onChange} />
                  )}
                />
              </Field>
            ) : null}

            {type === "DISCOUNT" ? (
              <Field
                label="Valor do desconto"
                htmlFor="reward-discount"
                required
                error={errors.discountValue?.message}
              >
                <Controller
                  control={control}
                  name="discountValue"
                  render={({ field }) => (
                    <MoneyInput
                      id="reward-discount"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      invalid={Boolean(errors.discountValue)}
                    />
                  )}
                />
              </Field>
            ) : null}

            <Field
              label="Custo em pontos"
              htmlFor="reward-points"
              required
              error={errors.pointsCost?.message}
            >
              <Controller
                control={control}
                name="pointsCost"
                render={({ field }) => (
                  <Input
                    id="reward-points"
                    type="number"
                    min={1}
                    step={1}
                    className="tabular"
                    value={field.value || ""}
                    onChange={(event) => field.onChange(Number(event.target.value))}
                    onBlur={field.onBlur}
                    invalid={Boolean(errors.pointsCost)}
                  />
                )}
              />
            </Field>

            <Field
              label="Descrição"
              htmlFor="reward-description"
              error={errors.description?.message}
            >
              <Textarea id="reward-description" {...register("description")} />
            </Field>

            <div className="space-y-3 rounded border border-border p-3">
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <Label htmlFor="reward-limit">Limitar quantidade</Label>
                  <p className="text-xs text-text-secondary">
                    Desligado, a recompensa pode ser resgatada quantas vezes for.
                  </p>
                </div>
                <Controller
                  control={control}
                  name="hasStockLimit"
                  render={({ field }) => (
                    <Switch
                      id="reward-limit"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
              </div>

              {hasStockLimit ? (
                <Controller
                  control={control}
                  name="stock"
                  render={({ field }) => (
                    <Input
                      type="number"
                      min={0}
                      step={1}
                      className="tabular"
                      aria-label="Quantidade disponível"
                      value={field.value}
                      onChange={(event) => field.onChange(Number(event.target.value))}
                      onBlur={field.onBlur}
                    />
                  )}
                />
              ) : null}
            </div>

            {isEditing ? (
              <div className="flex items-center justify-between rounded border border-border p-3">
                <Label htmlFor="reward-active">Recompensa ativa</Label>
                <Controller
                  control={control}
                  name="isActive"
                  render={({ field }) => (
                    <Switch
                      id="reward-active"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
              </div>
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
              {isSubmitting ? null : <Save />}
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
