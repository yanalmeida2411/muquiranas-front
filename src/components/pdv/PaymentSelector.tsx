"use client";

import { Banknote, CreditCard, Landmark, MoreHorizontal, QrCode, Wallet } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from "@/lib/utils/labels";
import type { PaymentMethod } from "@/types/common";

const ICONS: Record<PaymentMethod, React.ElementType> = {
  CASH: Banknote,
  PIX: QrCode,
  DEBIT_CARD: Wallet,
  CREDIT_CARD: CreditCard,
  TRANSFER: Landmark,
  OTHER: MoreHorizontal,
};

interface PaymentSelectorProps {
  value: PaymentMethod | null;
  onChange: (method: PaymentMethod) => void;
  className?: string;
}

/** Botoes grandes: no balcao a escolha e no toque, nao no dropdown. */
export function PaymentSelector({ value, onChange, className }: PaymentSelectorProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Forma de pagamento"
      className={cn("grid grid-cols-3 gap-1.5", className)}
    >
      {PAYMENT_METHODS.map((method) => {
        const Icon = ICONS[method];
        const active = value === method;

        return (
          <button
            key={method}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(method)}
            className={cn(
              "flex flex-col items-center justify-center gap-1 rounded border px-1 py-2.5 text-[11px] font-medium transition-colors",
              active
                ? "border-accent bg-accent-subtle text-text-primary"
                : "border-border bg-pdv-item text-text-secondary hover:border-accent/40 hover:bg-pdv-item-hover hover:text-text-primary",
            )}
          >
            <Icon className={cn("h-4 w-4", active ? "text-accent" : "")} />
            <span className="truncate">{PAYMENT_METHOD_LABELS[method]}</span>
          </button>
        );
      })}
    </div>
  );
}
