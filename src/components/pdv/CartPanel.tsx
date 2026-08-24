"use client";

import * as React from "react";
import { Percent, ShoppingCart, StickyNote, Tag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/common/EmptyState";
import { KeyHint } from "@/components/common/KeyHint";
import { CartLine } from "./CartLine";
import { CustomerSelector } from "./CustomerSelector";
import { ParticipantsSelector } from "./ParticipantsSelector";
import { PaymentSelector } from "./PaymentSelector";
import { DiscountPopover } from "./DiscountPopover";
import { formatCurrency } from "@/lib/utils/currency";
import { usePDVStore, selectItemCount } from "@/store/pdvStore";
import { cn } from "@/lib/utils/cn";

interface CartPanelProps {
  customerPickerOpen: boolean;
  onCustomerPickerOpenChange: (open: boolean) => void;
  onFinish: () => void;
  onRequestClear: () => void;
  finishing: boolean;
}

export function CartPanel({
  customerPickerOpen,
  onCustomerPickerOpenChange,
  onFinish,
  onRequestClear,
  finishing,
}: CartPanelProps) {
  const items = usePDVStore((state) => state.items);
  const itemCount = usePDVStore(selectItemCount);
  const customerId = usePDVStore((state) => state.customerId);
  const customerName = usePDVStore((state) => state.customerName);
  const participants = usePDVStore((state) => state.participants);
  const paymentMethod = usePDVStore((state) => state.paymentMethod);
  const discount = usePDVStore((state) => state.discount);
  const discountType = usePDVStore((state) => state.discountType);
  const notes = usePDVStore((state) => state.notes);
  const subtotal = usePDVStore((state) => state.subtotal);
  const totalDiscount = usePDVStore((state) => state.totalDiscount);
  const total = usePDVStore((state) => state.total);
  const lastTouchedId = usePDVStore((state) => state.lastTouchedId);

  const setCustomer = usePDVStore((state) => state.setCustomer);
  const addParticipant = usePDVStore((state) => state.addParticipant);
  const removeParticipant = usePDVStore((state) => state.removeParticipant);
  const setPaymentMethod = usePDVStore((state) => state.setPaymentMethod);
  const setDiscount = usePDVStore((state) => state.setDiscount);
  const setNotes = usePDVStore((state) => state.setNotes);
  const updateQuantity = usePDVStore((state) => state.updateQuantity);
  const updateItemDiscount = usePDVStore((state) => state.updateItemDiscount);
  const removeItem = usePDVStore((state) => state.removeItem);
  const clearLastTouched = usePDVStore((state) => state.clearLastTouched);

  const [notesOpen, setNotesOpen] = React.useState(false);
  const listRef = React.useRef<HTMLUListElement>(null);

  // Rola para o item recem-adicionado e apaga o destaque depois da animacao.
  React.useEffect(() => {
    if (!lastTouchedId) return;
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    const timer = setTimeout(clearLastTouched, 700);
    return () => clearTimeout(timer);
  }, [lastTouchedId, clearLastTouched]);

  const empty = items.length === 0;
  const canFinish = !empty && paymentMethod !== null;

  return (
    <div className="flex h-full flex-col rounded-lg border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-4 w-4 text-text-secondary" />
          <h2 className="text-sm font-semibold text-text-primary">
            Carrinho
            {itemCount > 0 ? (
              <span className="ml-1.5 text-text-muted">
                · {itemCount} {itemCount === 1 ? "item" : "itens"}
              </span>
            ) : null}
          </h2>
        </div>

        {!empty ? (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onRequestClear}
            aria-label="Limpar carrinho"
            className="hover:bg-danger/10 hover:text-danger"
          >
            <Trash2 />
          </Button>
        ) : null}
      </div>

      {empty ? (
        <div className="flex flex-1 items-center justify-center">
          <EmptyState
            icon={<ShoppingCart />}
            title="Carrinho vazio"
            description="Busque um produto ou passe o código de barras para começar."
            compact
          />
        </div>
      ) : (
        /* `min-h-[9rem]` e o piso que impede a lista de ser espremida a nada
           quando os controles abaixo crescem numa tela baixa — era assim que os
           itens apareciam cortados. */
        <ul ref={listRef} className="min-h-[9rem] flex-1 space-y-2 overflow-y-auto p-3">
          {items.map((item) => (
            <CartLine
              key={item.productId}
              item={item}
              justTouched={item.productId === lastTouchedId}
              onQuantityChange={(quantity) => updateQuantity(item.productId, quantity)}
              onDiscountChange={(value, type) => updateItemDiscount(item.productId, value, type)}
              onRemove={() => removeItem(item.productId)}
            />
          ))}
        </ul>
      )}

      {/* Bloco de opcoes da venda. Pode ENCOLHER e rolar sozinho quando a tela e
          baixa (`min-h-0` + `overflow-y-auto`), em vez de empurrar a lista de
          itens para fora da area visivel. */}
      <div className="flex min-h-0 shrink flex-col gap-3 overflow-y-auto border-t border-border p-3">
        <CustomerSelector
          customerId={customerId}
          customerName={customerName}
          onSelect={setCustomer}
          open={customerPickerOpen}
          onOpenChange={onCustomerPickerOpenChange}
        />

        <ParticipantsSelector
          customerId={customerId}
          customerName={customerName}
          participants={participants}
          onAdd={addParticipant}
          onRemove={removeParticipant}
        />

        <PaymentSelector value={paymentMethod} onChange={setPaymentMethod} />

        <div>
          <button
            type="button"
            onClick={() => setNotesOpen((value) => !value)}
            className="flex items-center gap-1.5 text-xs text-text-secondary transition-colors hover:text-text-primary"
            aria-expanded={notesOpen}
          >
            <StickyNote className="h-3.5 w-3.5" />
            Observação {notes ? "· preenchida" : "(opcional)"}
          </button>
          {notesOpen ? (
            <Textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Ex: mesa 4, entrega, troco para 100..."
              className="mt-2 min-h-[56px] bg-pdv-item text-sm"
              maxLength={300}
            />
          ) : null}
        </div>
      </div>

      {/* Resumo + acao principal ficam FORA da area rolavel: o total da venda e o
          botao de finalizar precisam estar sempre visiveis, custe o que custar
          em altura. */}
      <div className="shrink-0 space-y-3 border-t border-border p-3">
        <div className="space-y-1.5 rounded border border-border bg-pdv-item p-3 text-sm">
          <div className="flex items-center justify-between text-text-secondary">
            <span>Subtotal</span>
            <span className="tabular">{formatCurrency(subtotal)}</span>
          </div>

          <div className="flex items-center justify-between">
            <DiscountPopover
              base={subtotal}
              discount={discount}
              discountType={discountType}
              onApply={setDiscount}
              title="Desconto na venda"
              trigger={
                <button
                  type="button"
                  disabled={empty}
                  className={cn(
                    "inline-flex items-center gap-1 text-text-secondary transition-colors hover:text-text-primary disabled:opacity-40",
                    totalDiscount > 0 && "text-success hover:text-success",
                  )}
                >
                  {discountType === "PERCENT" ? (
                    <Percent className="h-3.5 w-3.5" />
                  ) : (
                    <Tag className="h-3.5 w-3.5" />
                  )}
                  Desconto
                </button>
              }
            />
            <span className={cn("tabular", totalDiscount > 0 ? "text-success" : "text-text-muted")}>
              {totalDiscount > 0 ? `−${formatCurrency(totalDiscount)}` : formatCurrency(0)}
            </span>
          </div>

          <div className="flex items-baseline justify-between border-t border-border pt-2">
            <span className="font-medium text-text-primary">Total</span>
            <span className="tabular whitespace-nowrap text-2xl font-bold text-text-primary">
              {formatCurrency(total)}
            </span>
          </div>
        </div>

        <Button
          variant="success"
          size="xl"
          className="w-full"
          disabled={!canFinish}
          loading={finishing}
          onClick={onFinish}
          title={
            empty
              ? "Adicione ao menos um produto"
              : !paymentMethod
                ? "Selecione a forma de pagamento"
                : undefined
          }
        >
          FINALIZAR VENDA
          <KeyHint className="border-accent-fg/30 bg-accent-fg/15 text-accent-fg/80">F12</KeyHint>
        </Button>
      </div>
    </div>
  );
}
