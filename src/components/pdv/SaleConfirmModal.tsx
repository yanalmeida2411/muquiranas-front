"use client";

import { CheckCircle2, Users } from "lucide-react";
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
import { KeyHint } from "@/components/common/KeyHint";
import { formatCurrency } from "@/lib/utils/currency";
import { PAYMENT_METHOD_LABELS, UNKNOWN_CUSTOMER } from "@/lib/utils/labels";
import type { CartItem, CartParticipant } from "@/store/pdvStore";
import type { PaymentMethod } from "@/types/common";

interface SaleConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CartItem[];
  customerName: string | null;
  participants: CartParticipant[];
  paymentMethod: PaymentMethod;
  subtotal: number;
  totalDiscount: number;
  total: number;
  notes: string;
  loading: boolean;
  onConfirm: () => void;
}

export function SaleConfirmModal({
  open,
  onOpenChange,
  items,
  customerName,
  participants,
  paymentMethod,
  subtotal,
  totalDiscount,
  total,
  notes,
  loading,
  onConfirm,
}: SaleConfirmModalProps) {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>Confirmar venda</DialogTitle>
          <DialogDescription>
            Confira o resumo antes de registrar. O valor final é calculado pelo servidor.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-text-muted">Cliente</dt>
              <dd className="truncate text-text-primary">{customerName ?? UNKNOWN_CUSTOMER}</dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">Pagamento</dt>
              <dd className="text-text-primary">{PAYMENT_METHOD_LABELS[paymentMethod]}</dd>
            </div>
          </dl>

          {/* Venda compartilhada: o operador confirma quem divide ANTES de
              registrar. Depois de fechada, mexer nos participantes exigiria
              cancelar a venda e refazer — os pontos ja terao sido rateados. */}
          {participants.length > 0 ? (
            <div className="rounded-lg border border-accent/30 bg-accent-subtle px-3 py-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-accent">
                <Users className="h-3.5 w-3.5" />
                Venda compartilhada · {participants.length + 1} clientes
              </p>
              <p className="mt-1 text-sm text-text-primary">
                {[customerName, ...participants.map((participant) => participant.name)]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Os pontos do Clube são divididos entre eles — a venda continua sendo uma só.
              </p>
            </div>
          ) : null}

          <div className="rounded-lg border border-border">
            <div className="max-h-56 overflow-y-auto">
              <table className="w-full text-sm">
                <tbody>
                  {items.map((item) => (
                    <tr key={item.productId} className="border-b border-border/50 last:border-0">
                      <td className="px-3 py-2">
                        <span className="block truncate text-text-primary">{item.name}</span>
                        <span className="tabular text-xs text-text-muted">
                          {item.quantity} × {formatCurrency(item.unitPrice)}
                        </span>
                      </td>
                      <td className="tabular px-3 py-2 text-right text-text-primary">
                        {formatCurrency(item.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {notes ? (
            <div>
              <p className="text-xs text-text-muted">Observação</p>
              <p className="text-sm text-text-secondary">{notes}</p>
            </div>
          ) : null}

          <div className="space-y-1.5 rounded-lg bg-surface-hover p-3 text-sm">
            <div className="flex justify-between text-text-secondary">
              <span>
                Subtotal · {itemCount} {itemCount === 1 ? "item" : "itens"}
              </span>
              <span className="tabular">{formatCurrency(subtotal)}</span>
            </div>
            {totalDiscount > 0 ? (
              <div className="flex justify-between text-success">
                <span>Desconto</span>
                <span className="tabular">−{formatCurrency(totalDiscount)}</span>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between border-t border-border pt-1.5 text-text-primary">
              <span className="font-medium">Total</span>
              <span className="tabular text-xl font-semibold">{formatCurrency(total)}</span>
            </div>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={loading}>
            Voltar
          </Button>
          <Button variant="success" size="lg" onClick={onConfirm} loading={loading}>
            {loading ? null : <CheckCircle2 />}
            Confirmar venda
            {loading ? null : (
              <KeyHint className="ml-1 border-success-fg/30 bg-success-fg/15 text-success-fg/80">
                F12
              </KeyHint>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
