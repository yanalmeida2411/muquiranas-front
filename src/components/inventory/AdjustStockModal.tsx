"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDownRight, ArrowUpRight, Save } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAdjustStock } from "@/hooks/useInventory";
import { adjustStockSchema, type AdjustStockFormValues } from "@/lib/validations/inventory.schema";
import { MANUAL_MOVEMENT_TYPES, MOVEMENT_TYPE_LABELS, isInboundMovement } from "@/lib/utils/labels";
import { formatQuantity } from "@/lib/utils/currency";
import { cn } from "@/lib/utils/cn";
import type { ManualMovementType } from "@/types/inventory";
import type { Product } from "@/types/product";

interface AdjustStockModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
}

export function AdjustStockModal({ open, onOpenChange, product }: AdjustStockModalProps) {
  const adjustStock = useAdjustStock();

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<AdjustStockFormValues>({
    resolver: zodResolver(adjustStockSchema),
    defaultValues: { type: "ENTRY", quantity: 1, reason: "", notes: "" },
  });

  React.useEffect(() => {
    if (open) reset({ type: "ENTRY", quantity: 1, reason: "", notes: "" });
  }, [open, reset]);

  const type = watch("type");
  const quantity = watch("quantity");
  const inbound = isInboundMovement(type);

  // Preview do saldo resultante — o backend recusa se ficar negativo.
  const current = product?.stockQuantity ?? 0;
  const projected = inbound ? current + (quantity || 0) : current - (quantity || 0);
  const wouldGoNegative = projected < 0;

  async function onSubmit(values: AdjustStockFormValues) {
    if (!product) return;
    try {
      await adjustStock.mutateAsync({
        productId: product.id,
        type: values.type as ManualMovementType,
        quantity: values.quantity,
        reason: values.reason,
        notes: values.notes || "",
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
          <DialogTitle>Movimentar estoque</DialogTitle>
          <DialogDescription>{product?.name}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            <Field label="Tipo de movimentação" error={errors.type?.message}>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MANUAL_MOVEMENT_TYPES.map((movementType) => (
                        <SelectItem key={movementType} value={movementType}>
                          {MOVEMENT_TYPE_LABELS[movementType]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>

            <Field label="Quantidade" htmlFor="quantity" required error={errors.quantity?.message}>
              <Input
                id="quantity"
                type="number"
                min={0}
                step="any"
                className="tabular"
                invalid={Boolean(errors.quantity)}
                {...register("quantity", { valueAsNumber: true })}
              />
            </Field>

            <div
              className={cn(
                "flex items-center justify-between rounded border px-3 py-2.5 text-sm",
                wouldGoNegative
                  ? "border-danger/30 bg-danger-subtle"
                  : "border-border bg-surface-hover",
              )}
            >
              <span className="flex items-center gap-1.5 text-text-secondary">
                {inbound ? (
                  <ArrowUpRight className="h-4 w-4 text-success" />
                ) : (
                  <ArrowDownRight className="h-4 w-4 text-warning" />
                )}
                Estoque resultante
              </span>
              <span className="tabular font-medium">
                <span className="text-text-muted">{formatQuantity(current)}</span>
                <span className="mx-1.5 text-text-muted">→</span>
                <span className={wouldGoNegative ? "text-danger" : "text-text-primary"}>
                  {formatQuantity(projected)}
                </span>
              </span>
            </div>

            {wouldGoNegative ? (
              <p className="text-xs text-danger" role="alert">
                O estoque não pode ficar negativo. Reduza a quantidade.
              </p>
            ) : null}

            <Field label="Motivo" htmlFor="reason" required error={errors.reason?.message}>
              <Input
                id="reason"
                placeholder="Ex: recebimento do fornecedor, quebra, contagem..."
                invalid={Boolean(errors.reason)}
                {...register("reason")}
              />
            </Field>

            <Field label="Observações" htmlFor="notes" error={errors.notes?.message}>
              <Textarea id="notes" {...register("notes")} />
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
            <Button
              type="submit"
              variant="primary"
              loading={isSubmitting}
              disabled={wouldGoNegative}
            >
              {isSubmitting ? null : <Save />}
              Registrar movimentação
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
