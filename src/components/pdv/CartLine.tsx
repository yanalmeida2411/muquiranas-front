"use client";

import { Pencil, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { QuantityStepper } from "@/components/common/QuantityStepper";
import { DiscountPopover } from "./DiscountPopover";
import { formatCurrency } from "@/lib/utils/currency";
import { allowsFractionalQuantity } from "@/lib/utils/labels";
import type { CartItem } from "@/store/pdvStore";
import type { DiscountType } from "@/types/common";

interface CartLineProps {
  item: CartItem;
  onQuantityChange: (quantity: number) => void;
  onDiscountChange: (discount: number, type: DiscountType) => void;
  onRemove: () => void;
  /** Anima a linha recem-tocada para dar retorno visual imediato. */
  justTouched?: boolean;
}

/**
 * Uma linha do carrinho.
 *
 * A leitura durante a venda e sempre a mesma: PRODUTO, QUANTIDADE, PREÇO
 * UNITARIO, SUBTOTAL, ACOES — nessa ordem, e nenhum deles pode sumir.
 *
 * Por isso:
 * - o nome quebra em ate duas linhas (`line-clamp-2` + `break-words`) em vez de
 *   ser cortado no meio da palavra: "Caipirinha de Maracujá com Vodka Premium"
 *   precisa ser reconhecivel, e um `truncate` de uma linha esconde justamente o
 *   que diferencia dois produtos parecidos;
 * - a segunda linha usa `flex-wrap`, entao numa coluna estreita o subtotal desce
 *   para uma linha propria em vez de espremer o stepper;
 * - todo bloco que pode crescer tem `min-w-0` e todo bloco fixo tem `shrink-0`.
 *   Sem isso o flex estoura a largura do painel e nasce o scroll horizontal.
 */
export function CartLine({
  item,
  onQuantityChange,
  onDiscountChange,
  onRemove,
  justTouched,
}: CartLineProps) {
  const fractional = allowsFractionalQuantity(item.unit);
  const atStockLimit = item.availableStock > 0 && item.quantity >= item.availableStock;
  const hasDiscount = item.discountAmount > 0;

  return (
    <li
      className={cn(
        "rounded-lg border border-border/70 bg-pdv-item p-3 transition-colors",
        justTouched && "animate-slide-in-right border-accent/40",
      )}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p
            className="line-clamp-2 break-words text-sm font-medium leading-snug text-text-primary"
            title={item.name}
          >
            {item.name}
          </p>
          <p className="truncate font-mono text-[11px] text-text-muted">{item.sku}</p>
        </div>

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onRemove}
          aria-label={`Remover ${item.name} do carrinho`}
          className="-mr-1 -mt-1 shrink-0 hover:bg-danger/10 hover:text-danger"
        >
          <X />
        </Button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-2">
        <QuantityStepper
          value={item.quantity}
          onChange={onQuantityChange}
          max={item.availableStock > 0 ? item.availableStock : undefined}
          allowDecimal={fractional}
          step={fractional ? 0.1 : 1}
          size="sm"
          label={`Quantidade de ${item.name}`}
          className="shrink-0"
        />

        <span className="tabular whitespace-nowrap text-xs text-text-muted">
          × {formatCurrency(item.unitPrice)}
        </span>

        {/* `ml-auto` empurra o par subtotal + desconto para a direita quando cabe
            na mesma linha, e vira uma linha propria quando nao cabe. */}
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <span className="tabular whitespace-nowrap text-sm font-semibold text-text-primary">
            {formatCurrency(item.subtotal)}
          </span>

          <DiscountPopover
            base={item.unitPrice * item.quantity}
            discount={item.discount}
            discountType={item.discountType}
            onApply={onDiscountChange}
            title="Desconto no item"
            trigger={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Desconto em ${item.name}`}
                className={cn("shrink-0", hasDiscount && "text-accent")}
              >
                <Pencil />
              </Button>
            }
          />
        </div>
      </div>

      {/* Rodape condicional: so aparece quando ha algo a dizer, para nao gastar
          altura em todas as linhas de um carrinho cheio. */}
      {hasDiscount || atStockLimit ? (
        <div className="mt-2 flex items-baseline justify-between gap-2 border-t border-border/50 pt-2 text-xs">
          <span className="truncate text-text-muted">
            {atStockLimit ? "Limite do estoque" : ""}
          </span>
          {hasDiscount ? (
            <span className="tabular whitespace-nowrap text-success">
              −{formatCurrency(item.discountAmount)} de desconto
            </span>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
