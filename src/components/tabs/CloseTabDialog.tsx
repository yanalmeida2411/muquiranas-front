"use client";

import * as React from "react";
import { CheckCircle2, Percent, Tag } from "lucide-react";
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
import { Segmented } from "@/components/ui/segmented";
import { MoneyInput } from "@/components/common/MoneyInput";
import { PaymentSelector } from "@/components/pdv/PaymentSelector";
import { useCloseTab } from "@/hooks/useTabs";
import { resolveDiscount } from "@/store/pdvStore";
import { formatCurrency } from "@/lib/utils/currency";
import type { DiscountType, PaymentMethod } from "@/types/common";
import type { Tab } from "@/types/tab";

interface CloseTabDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tab: Tab;
  /** Taxa de serviço sugerida — normalmente 10%. */
  defaultServiceFeePercent?: number;
  onClosed?: () => void;
}

export function CloseTabDialog({
  open,
  onOpenChange,
  tab,
  defaultServiceFeePercent = 10,
  onClosed,
}: CloseTabDialogProps) {
  const closeTab = useCloseTab();

  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod | null>(null);
  const [discount, setDiscount] = React.useState(0);
  const [discountType, setDiscountType] = React.useState<DiscountType>("FIXED");
  const [serviceFeePercent, setServiceFeePercent] = React.useState(defaultServiceFeePercent);
  const [applyServiceFee, setApplyServiceFee] = React.useState(true);

  React.useEffect(() => {
    if (!open) return;
    setPaymentMethod(null);
    setDiscount(0);
    setDiscountType("FIXED");
    setServiceFeePercent(defaultServiceFeePercent);
    setApplyServiceFee(true);
  }, [open, defaultServiceFeePercent]);

  // Preview local; o valor oficial vem na resposta do fechamento.
  const discountAmount = resolveDiscount(tab.subtotal, discount, discountType);
  const base = tab.subtotal - discountAmount;
  const serviceFee = applyServiceFee ? (base * serviceFeePercent) / 100 : 0;
  const total = base + serviceFee;

  async function handleClose() {
    if (!paymentMethod) return;
    try {
      await closeTab.mutateAsync({
        id: tab.id,
        payload: {
          paymentMethod,
          discount: discount || undefined,
          discountType: discount ? discountType : undefined,
          serviceFeePercent: applyServiceFee ? serviceFeePercent : 0,
        },
      });
      onOpenChange(false);
      onClosed?.();
    } catch {
      // Toast ja exibido pelo hook.
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>Fechar {tab.label}</DialogTitle>
          <DialogDescription>
            O fechamento gera uma venda. O estoque já foi baixado no lançamento dos itens.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <Field label="Forma de pagamento" required>
            <PaymentSelector value={paymentMethod} onChange={setPaymentMethod} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Desconto">
              <div className="flex items-center gap-2">
                {discountType === "FIXED" ? (
                  <MoneyInput value={discount} onChange={setDiscount} />
                ) : (
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    value={discount || ""}
                    onChange={(event) => setDiscount(Number(event.target.value) || 0)}
                    className="tabular"
                    placeholder="0"
                    suffix={<span className="text-xs">%</span>}
                  />
                )}
                <Segmented
                  size="sm"
                  aria-label="Tipo de desconto"
                  value={discountType}
                  onChange={setDiscountType}
                  options={[
                    { value: "FIXED", label: "R$", icon: <Tag /> },
                    { value: "PERCENT", label: "%", icon: <Percent /> },
                  ]}
                />
              </div>
            </Field>

            <Field label="Taxa de serviço" hint="Aplicada sobre o valor após o desconto.">
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  value={applyServiceFee ? serviceFeePercent : 0}
                  disabled={!applyServiceFee}
                  onChange={(event) => setServiceFeePercent(Number(event.target.value) || 0)}
                  className="tabular"
                  suffix={<span className="text-xs">%</span>}
                />
                <Segmented
                  size="sm"
                  aria-label="Cobrar taxa de serviço"
                  value={applyServiceFee ? "on" : "off"}
                  onChange={(value) => setApplyServiceFee(value === "on")}
                  options={[
                    { value: "on", label: "Cobrar" },
                    { value: "off", label: "Isentar" },
                  ]}
                />
              </div>
            </Field>
          </div>

          <div className="space-y-1.5 rounded-lg bg-surface-hover p-3 text-sm">
            <div className="flex justify-between text-text-secondary">
              <span>
                Subtotal · {tab.itemCount} {tab.itemCount === 1 ? "item" : "itens"}
              </span>
              <span className="tabular">{formatCurrency(tab.subtotal)}</span>
            </div>
            {discountAmount > 0 ? (
              <div className="flex justify-between text-success">
                <span>Desconto</span>
                <span className="tabular">−{formatCurrency(discountAmount)}</span>
              </div>
            ) : null}
            {serviceFee > 0 ? (
              <div className="flex justify-between text-text-secondary">
                <span>Taxa de serviço ({serviceFeePercent}%)</span>
                <span className="tabular">+{formatCurrency(serviceFee)}</span>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between border-t border-border pt-1.5">
              <span className="font-medium text-text-primary">Total</span>
              <span className="tabular text-2xl font-bold text-text-primary">
                {formatCurrency(total)}
              </span>
            </div>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={closeTab.isPending}>
            Voltar
          </Button>
          <Button
            variant="success"
            size="lg"
            onClick={handleClose}
            loading={closeTab.isPending}
            disabled={!paymentMethod || tab.itemCount === 0}
            title={!paymentMethod ? "Selecione a forma de pagamento" : undefined}
          >
            {closeTab.isPending ? null : <CheckCircle2 />}
            Fechar e registrar venda
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
