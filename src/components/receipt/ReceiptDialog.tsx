"use client";

import * as React from "react";
import { Printer } from "lucide-react";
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
import { SaleReceipt } from "./SaleReceipt";
import { useSettings } from "@/hooks/useSettings";
import type { Sale } from "@/types/sale";

interface ReceiptDialogProps {
  sale: Sale | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Previa do cupom + acao de imprimir.
 *
 * A impressao usa `window.print()` com a folha de estilo `@media print` do
 * globals.css, que esconde a aplicacao e deixa apenas `[data-print-root]`
 * visivel. Sem popup, sem servidor, sem dependencia nova: em impressora termica
 * o proprio driver do sistema resolve o resto.
 */
export function ReceiptDialog({ sale, open, onOpenChange }: ReceiptDialogProps) {
  const { data: settings } = useSettings();

  if (!sale) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* O dialogo inteiro fica escondido na impressao, exceto o cupom. */}
      <DialogContent size="sm">
        <DialogHeader data-print-no-print>
          <DialogTitle>Cupom não fiscal</DialogTitle>
          <DialogDescription>
            Prévia do que vai sair na bobina. Este comprovante não tem valor fiscal.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="bg-surface-hover">
          <SaleReceipt sale={sale} settings={settings} />
        </DialogBody>

        <DialogFooter data-print-no-print>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
          <Button variant="primary" onClick={() => window.print()}>
            <Printer />
            Imprimir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
