"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDownLeft, ArrowUpRight, Scale } from "lucide-react";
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
import { Field } from "@/components/ui/field";
import { MoneyInput } from "@/components/common/MoneyInput";
import { formatCurrency } from "@/lib/utils/currency";
import { useCashMovement } from "@/hooks/useCashRegister";
import {
  cashAdjustmentSchema,
  cashMovementSchema,
  type CashMovementFormValues,
} from "@/lib/validations/cash.schema";
import type { CashRegister, ManualCashMovementType } from "@/types/cash";

interface CashMovementDialogProps {
  kind: ManualCashMovementType | null;
  register: CashRegister;
  onClose: () => void;
}

const COPY: Record<
  ManualCashMovementType,
  { title: string; description: string; action: string; icon: React.ReactNode; hint: string }
> = {
  WITHDRAWAL: {
    title: "Registrar sangria",
    description:
      "Retirada de dinheiro da gaveta — depósito, pagamento de fornecedor, transferência para o cofre.",
    action: "Registrar sangria",
    icon: <ArrowUpRight />,
    hint: "Não pode passar do dinheiro disponível na gaveta.",
  },
  SUPPLY: {
    title: "Registrar suprimento",
    description: "Entrada de dinheiro na gaveta que não veio de venda — reforço de troco.",
    action: "Registrar suprimento",
    icon: <ArrowDownLeft />,
    hint: "Some ao valor esperado do fechamento.",
  },
  ADJUSTMENT: {
    title: "Registrar ajuste",
    description:
      "Correção manual do saldo. Use apenas quando um lançamento anterior estiver comprovadamente errado.",
    action: "Registrar ajuste",
    icon: <Scale />,
    hint: "Aceita valor negativo para corrigir para baixo.",
  },
};

export function CashMovementDialog({ kind, register, onClose }: CashMovementDialogProps) {
  const addMovement = useCashMovement();

  const isAdjustment = kind === "ADJUSTMENT";
  const available = register.totals?.expectedAmount ?? 0;

  const {
    control,
    register: registerField,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CashMovementFormValues>({
    resolver: zodResolver(isAdjustment ? cashAdjustmentSchema : cashMovementSchema),
    defaultValues: { amount: 0, reason: "" },
  });

  React.useEffect(() => {
    if (kind) reset({ amount: 0, reason: "" });
  }, [kind, reset]);

  if (!kind) return null;
  const copy = COPY[kind];
  // Capturado em const para o TypeScript manter o estreitamento dentro do
  // handler — `kind` e prop, e a narrowing de prop nao atravessa a closure.
  const movementType = kind;

  async function onSubmit(values: CashMovementFormValues) {
    // Barrado aqui antes de ir para a rede porque o operador consegue ler o
    // porque na hora. O backend recusa de novo — esta e a conveniencia, nao a regra.
    if (movementType === "WITHDRAWAL" && values.amount > available) {
      setError("amount", {
        type: "manual",
        message: `A gaveta tem ${formatCurrency(available)}. Não dá para sangrar mais que isso.`,
      });
      return;
    }

    try {
      await addMovement.mutateAsync({
        id: register.id,
        payload: { type: movementType, amount: values.amount, reason: values.reason },
      });
      onClose();
    } catch {
      // Toast ja exibido pelo hook.
    }
  }

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            <div className="flex items-center justify-between rounded border border-border bg-surface-hover px-3 py-2 text-sm">
              <span className="text-text-secondary">Dinheiro na gaveta</span>
              <span className="tabular font-semibold text-text-primary">
                {formatCurrency(available)}
              </span>
            </div>

            <Field
              label="Valor"
              htmlFor="movement-amount"
              required
              error={errors.amount?.message}
              hint={copy.hint}
            >
              <Controller
                control={control}
                name="amount"
                render={({ field }) => (
                  <MoneyInput
                    id="movement-amount"
                    autoFocus
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    invalid={Boolean(errors.amount)}
                  />
                )}
              />
            </Field>

            <Field label="Motivo" htmlFor="movement-reason" required error={errors.reason?.message}>
              <Input
                id="movement-reason"
                placeholder={
                  kind === "WITHDRAWAL"
                    ? "Depósito no banco"
                    : kind === "SUPPLY"
                      ? "Reforço de troco"
                      : "Correção de lançamento duplicado"
                }
                invalid={Boolean(errors.reason)}
                {...registerField("reason")}
              />
            </Field>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={isSubmitting}>
              {isSubmitting ? null : copy.icon}
              {copy.action}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
