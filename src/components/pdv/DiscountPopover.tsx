"use client";

import * as React from "react";
import { Percent, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Segmented } from "@/components/ui/segmented";
import { Label } from "@/components/ui/label";
import { MoneyInput } from "@/components/common/MoneyInput";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils/currency";
import { resolveDiscount } from "@/store/pdvStore";
import type { DiscountType } from "@/types/common";

interface DiscountPopoverProps {
  /** Valor sobre o qual o desconto incide — usado no preview. */
  base: number;
  discount: number;
  discountType: DiscountType;
  onApply: (discount: number, type: DiscountType) => void;
  trigger: React.ReactNode;
  title?: string;
}

/** Editor de desconto em valor ou percentual, com preview do resultado. */
export function DiscountPopover({
  base,
  discount,
  discountType,
  onApply,
  trigger,
  title = "Desconto",
}: DiscountPopoverProps) {
  const [open, setOpen] = React.useState(false);
  const [type, setType] = React.useState<DiscountType>(discountType);
  const [value, setValue] = React.useState(discount);

  React.useEffect(() => {
    if (open) {
      setType(discountType);
      setValue(discount);
    }
  }, [open, discount, discountType]);

  const amount = resolveDiscount(base, value, type);
  const exceeds = type === "FIXED" ? value > base : value > 100;

  function apply() {
    onApply(value, type);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent className="w-64 p-3" align="end">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>{title}</Label>
            <Segmented
              size="sm"
              aria-label="Tipo de desconto"
              value={type}
              onChange={(next) => setType(next)}
              options={[
                { value: "FIXED", label: "R$", icon: <Tag /> },
                { value: "PERCENT", label: "%", icon: <Percent /> },
              ]}
            />
          </div>

          {type === "FIXED" ? (
            <MoneyInput value={value} onChange={setValue} autoFocus />
          ) : (
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step="0.1"
              value={value || ""}
              onChange={(event) => setValue(Number(event.target.value) || 0)}
              placeholder="0"
              className="tabular"
              suffix={<span className="text-xs">%</span>}
              autoFocus
            />
          )}

          <div className="flex items-center justify-between rounded bg-surface-hover px-2.5 py-2 text-xs">
            <span className="text-text-secondary">Desconto aplicado</span>
            <span className="tabular font-medium text-text-primary">−{formatCurrency(amount)}</span>
          </div>

          {exceeds ? (
            <p className="text-xs text-warning">
              Valor acima do limite — será ajustado para {formatCurrency(amount)}.
            </p>
          ) : null}

          <div className="flex gap-2">
            <Button size="sm" variant="primary" className="flex-1" onClick={apply}>
              Aplicar
            </Button>
            {discount > 0 ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  onApply(0, "FIXED");
                  setOpen(false);
                }}
              >
                Remover
              </Button>
            ) : null}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
