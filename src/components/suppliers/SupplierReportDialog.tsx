"use client";

import { ReportPreviewDialog, useGeneratedAt } from "@/components/reports/ReportPreviewDialog";
import { SupplierReport } from "./SupplierReport";
import { useSettings } from "@/hooks/useSettings";
import type { Supplier, SupplierPurchase, SupplierStats } from "@/types/supplier";

interface SupplierReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier: Supplier | undefined;
  stats: SupplierStats | undefined;
  purchases: SupplierPurchase[];
  derived?: boolean;
}

/**
 * Previa do relatorio de UM fornecedor.
 *
 * A moldura (previa rolavel, botao de imprimir, congelamento do horario de
 * geracao) e a mesma dos relatorios gerais e vive em `ReportPreviewDialog` —
 * este arquivo so decide o que vai dentro da folha.
 */
export function SupplierReportDialog({
  open,
  onOpenChange,
  supplier,
  stats,
  purchases,
  derived,
}: SupplierReportDialogProps) {
  const { data: settings } = useSettings();
  const generatedAt = useGeneratedAt(open);

  if (!supplier) return null;

  return (
    <ReportPreviewDialog open={open} onOpenChange={onOpenChange} title="Relatório do fornecedor">
      <SupplierReport
        supplier={supplier}
        stats={stats}
        purchases={purchases}
        settings={settings}
        generatedAt={generatedAt}
        derived={derived}
      />
    </ReportPreviewDialog>
  );
}
