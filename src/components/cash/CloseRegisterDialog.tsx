"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Lock } from "lucide-react";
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
import { DifferenceCallout } from "./DifferenceCallout";
import { PaymentBreakdown } from "./PaymentBreakdown";
import { formatCurrency, roundMoney } from "@/lib/utils/currency";
import { useCloseCashRegister } from "@/hooks/useCashRegister";
import {
  closeCashRegisterSchema,
  type CloseCashRegisterFormValues,
} from "@/lib/validations/cash.schema";
import type { CashRegister } from "@/types/cash";

interface CloseRegisterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  register: CashRegister;
  onClosed?: (register: CashRegister) => void;
}

/**
 * Fechamento em dois passos: CONTAR e depois CONFERIR.
 *
 * O valor esperado fica escondido no passo 1 de proposito. Se a tela mostrasse
 * "esperado: R$ 842,50" ao lado do campo, o operador digitaria 842,50 sem
 * contar a gaveta e a conferencia viraria teatro. Ele conta primeiro; o
 * confronto vem depois, quando o numero dele ja esta registrado.
 */
export function CloseRegisterDialog({
  open,
  onOpenChange,
  register,
  onClosed,
}: CloseRegisterDialogProps) {
  const [step, setStep] = React.useState<"count" | "review">("count");
  const closeRegister = useCloseCashRegister();

  const {
    control,
    register: registerField,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CloseCashRegisterFormValues>({
    resolver: zodResolver(closeCashRegisterSchema),
    defaultValues: { countedAmount: 0, closingNotes: "" },
  });

  React.useEffect(() => {
    if (open) {
      reset({ countedAmount: 0, closingNotes: "" });
      setStep("count");
    }
  }, [open, reset]);

  const counted = watch("countedAmount");
  const expected = register.totals?.expectedAmount ?? 0;
  const difference = roundMoney(counted - expected);

  async function onSubmit(values: CloseCashRegisterFormValues) {
    // O submit do passo 1 apenas avanca: fechar caixa e irreversivel e não
    // pode acontecer no mesmo Enter que confirma a contagem.
    if (step === "count") {
      setStep("review");
      return;
    }

    try {
      const closed = await closeRegister.mutateAsync({
        id: register.id,
        payload: {
          countedAmount: values.countedAmount,
          notes: values.closingNotes || "",
        },
      });
      onClosed?.(closed);
      onOpenChange(false);
    } catch {
      // Toast ja exibido pelo hook; o operador continua no passo de conferência.
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md" hideClose={isSubmitting}>
        <DialogHeader>
          <DialogTitle>{step === "count" ? "Fechar caixa" : "Conferir fechamento"}</DialogTitle>
          <DialogDescription>
            {step === "count"
              ? "Conte o dinheiro que está na gaveta e informe o total. Não olhe o sistema antes de contar."
              : "Confira a diferença antes de confirmar. Depois de fechado, o turno não pode ser reaberto."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            {step === "count" ? (
              <>
                <Field
                  label="Valor contado na gaveta"
                  htmlFor="counted-amount"
                  required
                  error={errors.countedAmount?.message}
                  hint="Some cédulas e moedas. Cartão e Pix não entram nesta conta."
                >
                  <Controller
                    control={control}
                    name="countedAmount"
                    render={({ field }) => (
                      <MoneyInput
                        id="counted-amount"
                        autoFocus
                        className="text-lg"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        invalid={Boolean(errors.countedAmount)}
                      />
                    )}
                  />
                </Field>

                <Field
                  label="Observações do fechamento"
                  htmlFor="closing-notes"
                  error={errors.closingNotes?.message}
                >
                  <Textarea
                    id="closing-notes"
                    placeholder="Faltou trocado de R$ 2, cliente pagou a mais e não quis o troco…"
                    {...registerField("closingNotes")}
                  />
                </Field>
              </>
            ) : (
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                  Dinheiro — conferência da gaveta
                </p>
                <dl className="space-y-1.5 rounded border border-border bg-surface-hover p-3 text-sm">
                  <Row label="Valor inicial" value={formatCurrency(register.openingAmount)} />
                  <Row
                    label="Vendas em dinheiro"
                    value={`+ ${formatCurrency(register.totals?.cashSales ?? 0)}`}
                  />
                  <Row
                    label="Suprimentos"
                    value={`+ ${formatCurrency(register.totals?.supplies ?? 0)}`}
                  />
                  <Row
                    label="Sangrias"
                    value={`− ${formatCurrency(register.totals?.withdrawals ?? 0)}`}
                  />
                  <Row
                    label="Devoluções"
                    value={`− ${formatCurrency(register.totals?.refunds ?? 0)}`}
                  />
                  {register.totals?.adjustments ? (
                    <Row label="Ajustes" value={formatCurrency(register.totals.adjustments)} />
                  ) : null}

                  <div className="!mt-3 border-t border-border pt-2">
                    <Row label="Valor esperado" value={formatCurrency(expected)} strong />
                    <Row label="Valor contado" value={formatCurrency(counted)} strong />
                  </div>
                </dl>

                <DifferenceCallout difference={difference} />

                {/* As formas eletronicas nao participam da conferencia acima —
                    ninguem conta Pix na gaveta. Aparecem aqui porque o
                    fechamento e o momento em que o operador precisa saber
                    quanto o turno movimentou em CADA forma. */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                    Vendas por forma de pagamento
                  </p>
                  <PaymentBreakdown totals={register.totals} variant="rows" />
                </div>
              </div>
            )}
          </DialogBody>

          <DialogFooter>
            {step === "review" ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep("count")}
                disabled={isSubmitting}
              >
                <ArrowLeft />
                Corrigir contagem
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
            )}

            <Button
              type="submit"
              variant={step === "review" ? "danger" : "primary"}
              loading={isSubmitting}
            >
              {isSubmitting ? null : step === "review" ? <Lock /> : null}
              {step === "review" ? "Confirmar fechamento" : "Conferir"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className={strong ? "font-medium text-text-primary" : "text-text-secondary"}>{label}</dt>
      <dd
        className={`tabular ${strong ? "font-semibold text-text-primary" : "text-text-secondary"}`}
      >
        {value}
      </dd>
    </div>
  );
}
