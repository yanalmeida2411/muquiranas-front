"use client";

import * as React from "react";
import { ArrowRightLeft } from "lucide-react";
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
import { Field } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QuantityStepper } from "@/components/common/QuantityStepper";
import { EmptyState } from "@/components/common/EmptyState";
import { useTabs, useTransferTabItem } from "@/hooks/useTabs";
import { formatCurrency, formatQuantity } from "@/lib/utils/currency";
import { TAB_TYPE_LABELS } from "@/lib/utils/labels";
import type { Tab, TabItem } from "@/types/tab";

interface TransferItemDialogProps {
  tab: Tab;
  item: TabItem | null;
  onClose: () => void;
}

/**
 * Move um item para outra comanda aberta.
 *
 * Nao mexe no estoque: a garrafa ja saiu da geladeira quando o item foi
 * lancado. A operacao apenas troca a conta que vai pagar por ela — o caso do
 * cliente que mudou de mesa ou que vai pagar a bebida de outra pessoa.
 */
export function TransferItemDialog({ tab, item, onClose }: TransferItemDialogProps) {
  const [targetId, setTargetId] = React.useState("");
  const [quantity, setQuantity] = React.useState(1);

  const transfer = useTransferTabItem();
  // Só comandas abertas podem receber item; a própria origem sai da lista.
  const { data: openTabs, isLoading } = useTabs({ status: "OPEN", page: 1, limit: 100 });
  const targets = (openTabs?.data ?? []).filter((candidate) => candidate.id !== tab.id);

  React.useEffect(() => {
    if (!item) return;
    setTargetId("");
    setQuantity(item.quantity);
  }, [item]);

  if (!item) return null;

  // Capturado em const para o TypeScript manter o estreitamento dentro do
  // handler — `item` e prop, e a narrowing de prop nao atravessa a closure.
  const target = item;
  const partial = quantity < target.quantity;

  async function onConfirm() {
    try {
      await transfer.mutateAsync({
        id: tab.id,
        itemId: target.id,
        // Sem `quantity` o backend move a linha inteira — mandar o total
        // explicitamente daria no mesmo, mas omitir deixa a intenção clara.
        payload: partial ? { targetTabId: targetId, quantity } : { targetTabId: targetId },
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
          <DialogTitle>Transferir item</DialogTitle>
          <DialogDescription>
            O estoque não se mexe — o item apenas passa a ser cobrado em outra comanda.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <div className="rounded border border-border bg-surface-hover px-3 py-2">
            <p className="text-sm font-medium text-text-primary">{item.productName}</p>
            <p className="tabular text-xs text-text-muted">
              {formatQuantity(item.quantity)}× {formatCurrency(item.unitPrice)} ={" "}
              {formatCurrency(item.subtotal)}
            </p>
          </div>

          {targets.length === 0 && !isLoading ? (
            <EmptyState
              title="Nenhuma outra comanda aberta"
              description="Abra a comanda de destino antes de transferir o item."
              compact
            />
          ) : (
            <>
              <Field label="Comanda de destino" required>
                <Select value={targetId} onValueChange={setTargetId} disabled={isLoading}>
                  <SelectTrigger>
                    <SelectValue placeholder={isLoading ? "Carregando…" : "Escolher comanda"} />
                  </SelectTrigger>
                  <SelectContent>
                    {targets.map((candidate) => (
                      <SelectItem key={candidate.id} value={candidate.id}>
                        {candidate.label} · {TAB_TYPE_LABELS[candidate.type]} ·{" "}
                        {formatCurrency(candidate.total)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field
                label="Quantidade a transferir"
                hint={
                  partial
                    ? `${formatQuantity(item.quantity - quantity)} continua(m) nesta comanda.`
                    : "A linha inteira será movida."
                }
              >
                <QuantityStepper
                  value={quantity}
                  min={1}
                  max={item.quantity}
                  onChange={setQuantity}
                />
              </Field>
            </>
          )}
        </DialogBody>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={transfer.isPending}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            loading={transfer.isPending}
            disabled={!targetId}
            onClick={() => void onConfirm()}
          >
            {transfer.isPending ? null : <ArrowRightLeft />}
            Transferir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
