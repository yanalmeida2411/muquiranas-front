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

interface ReportPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** A folha em si — normalmente um `<PrintableReport>`. */
  children: React.ReactNode;
  /** Bloqueia a impressao enquanto os dados ainda estao chegando. */
  isLoading?: boolean;
}

/**
 * Previa de uma folha A4 + acao de imprimir/salvar em PDF.
 *
 * Mesmo caminho do cupom da venda: `window.print()` com a folha `@media print`
 * do globals.css, que desmonta este dialogo e deixa so a raiz do relatorio na
 * pagina. No dialogo de impressao o operador escolhe a impressora ou "Salvar
 * como PDF" — que e como o PDF sai, com texto selecionavel e sem biblioteca
 * nova no bundle.
 *
 * A previa mostra a folha inteira, rolando: o que ele ve aqui e exatamente o
 * que vai para o papel, cabecalho da empresa incluido.
 */
export function ReportPreviewDialog({
  open,
  onOpenChange,
  title,
  children,
  isLoading,
}: ReportPreviewDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl" className="max-h-[94vh]">
        <DialogHeader data-print-no-print>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Prévia do que vai para a folha A4. Em “Imprimir”, escolha a impressora ou{" "}
            <strong className="text-text-primary">Salvar como PDF</strong>.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="bg-surface-hover">{children}</DialogBody>

        <DialogFooter data-print-no-print>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
          <Button variant="primary" onClick={() => window.print()} disabled={isLoading}>
            <Printer />
            Imprimir / Salvar PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Congela o momento da geracao na abertura do dialogo.
 *
 * Com `new Date()` no corpo do componente, o horario impresso mudaria a cada
 * render enquanto o operador confere a previa — e o papel sairia com um horario
 * diferente do que ele viu na tela.
 */
export function useGeneratedAt(open: boolean): Date {
  const [generatedAt, setGeneratedAt] = React.useState(() => new Date());

  React.useEffect(() => {
    if (open) setGeneratedAt(new Date());
  }, [open]);

  return generatedAt;
}
