"use client";

import { AlertTriangle, Ban, PackageX, Plus } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatCurrency } from "@/lib/utils/currency";
import { daysToExpiry, stockStatusOf } from "@/lib/utils/product";
import { Badge } from "@/components/ui/badge";
import { UNAVAILABLE_LABELS, unavailableReason } from "./productAvailability";
import type { Product } from "@/types/product";

interface ProductResultCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  /** Quantidade ja no carrinho — mostrada como contador no canto. */
  inCart?: number;
  /** Primeiro resultado: e o que o Enter adiciona. */
  highlighted?: boolean;
}

export function ProductResultCard({
  product,
  onSelect,
  inCart = 0,
  highlighted,
}: ProductResultCardProps) {
  const reason = unavailableReason(product);
  const disabled = reason !== null;
  const lowStock = !disabled && stockStatusOf(product) === "LOW";

  const remainingDays = daysToExpiry(product);
  const expiringSoon = !disabled && remainingDays !== null && remainingDays <= 30;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(product)}
      aria-label={`Adicionar ${product.name}`}
      className={cn(
        "group relative flex w-full flex-col gap-2 rounded-lg border p-3 text-left transition-all",
        disabled
          ? "cursor-not-allowed border-border/60 bg-pdv-item/40 opacity-55"
          : "border-border bg-pdv-item hover:border-accent/50 hover:bg-pdv-item-hover active:scale-[0.99]",
        highlighted && !disabled && "border-accent/60 ring-1 ring-accent/30",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="line-clamp-2 text-sm font-medium leading-snug text-text-primary">
          {product.name}
        </p>
        {inCart > 0 ? (
          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-accent px-1.5 text-[10px] font-semibold tabular-nums text-accent-fg">
            {inCart}
          </span>
        ) : null}
      </div>

      <p className="font-mono text-[11px] text-text-muted">{product.sku}</p>

      <div className="mt-auto flex items-end justify-between gap-2">
        <span className="tabular text-base font-semibold text-text-primary">
          {formatCurrency(product.salePrice)}
        </span>

        {disabled ? (
          <Badge variant={reason === "expired" ? "danger" : "neutral"}>
            {reason === "expired" ? <Ban /> : reason === "out-of-stock" ? <PackageX /> : null}
            {UNAVAILABLE_LABELS[reason]}
          </Badge>
        ) : (
          <span
            className={cn(
              "tabular text-xs",
              lowStock ? "font-medium text-warning" : "text-text-secondary",
            )}
          >
            {product.stockQuantity} {product.unit.toLowerCase()}
          </span>
        )}
      </div>

      {expiringSoon ? (
        <span className="flex items-center gap-1 text-[10px] text-warning">
          <AlertTriangle className="h-3 w-3" />
          Vence em {remainingDays} {remainingDays === 1 ? "dia" : "dias"}
        </span>
      ) : null}

      {!disabled ? (
        <span
          className="pointer-events-none absolute right-2 top-2 opacity-0 transition-opacity group-hover:opacity-100"
          aria-hidden="true"
        >
          <Plus className="h-3.5 w-3.5 text-accent" />
        </span>
      ) : null}
    </button>
  );
}
