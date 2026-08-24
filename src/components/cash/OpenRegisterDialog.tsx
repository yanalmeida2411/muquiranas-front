"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Unlock } from "lucide-react";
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
import { MoneyInput } from "@/components/common/MoneyInput";
import { useOpenCashRegister } from "@/hooks/useCashRegister";
import {
  openCashRegisterSchema,
  type OpenCashRegisterFormValues,
} from "@/lib/validations/cash.schema";
import type { CashRegister } from "@/types/cash";

interface OpenRegisterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpened?: (register: CashRegister) => void;
}

export function OpenRegisterDialog({ open, onOpenChange, onOpened }: OpenRegisterDialogProps) {
  const openRegister = useOpenCashRegister();

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OpenCashRegisterFormValues>({
    resolver: zodResolver(openCashRegisterSchema),
    defaultValues: { openingAmount: 0, notes: "" },
  });

  React.useEffect(() => {
    if (open) reset({ openingAmount: 0, notes: "" });
  }, [open, reset]);

  async function onSubmit(values: OpenCashRegisterFormValues) {
    try {
      const created = await openRegister.mutateAsync({
        openingAmount: values.openingAmount,
        notes: values.notes || "",
      });
      onOpened?.(created);
      onOpenChange(false);
    } catch {
      // O hook ja mostrou o toast — inclusive o 409 de "ja existe caixa aberto".
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Abrir caixa</DialogTitle>
          <DialogDescription>
            Informe o troco que está na gaveta agora. É a partir dele que o valor esperado do
            fechamento é calculado.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            <Field
              label="Valor inicial"
              htmlFor="opening-amount"
              required
              error={errors.openingAmount?.message}
              hint="Pode ser zero se o turno começa sem troco."
            >
              <Controller
                control={control}
                name="openingAmount"
                render={({ field }) => (
                  <MoneyInput
                    id="opening-amount"
                    autoFocus
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    invalid={Boolean(errors.openingAmount)}
                  />
                )}
              />
            </Field>

            <Field label="Observações" htmlFor="opening-notes" error={errors.notes?.message}>
              <Textarea
                id="opening-notes"
                placeholder="Turno da noite, conferido com o Paulo…"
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
            <Button type="submit" variant="primary" loading={isSubmitting}>
              {isSubmitting ? null : <Unlock />}
              Abrir caixa
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
