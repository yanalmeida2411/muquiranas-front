"use client";

import * as React from "react";
import { Eye } from "lucide-react";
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
import { QueryError } from "@/components/common/QueryError";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { SuppliersReport } from "./SuppliersReport";
import { ReportPreviewDialog, useGeneratedAt } from "./ReportPreviewDialog";
import { useSupplierDirectory } from "@/hooks/useSuppliers";
import { useSettings } from "@/hooks/useSettings";

const ALL = "__all__";
const MAX_SUPPLIERS = 100;

type StatusFilter = typeof ALL | "active" | "inactive";

const STATUS_LABELS: Record<StatusFilter, string> = {
  [ALL]: "Todos",
  active: "Somente ativos",
  inactive: "Somente inativos",
};

interface SuppliersReportLauncherProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Filtros e previa do relatorio geral de fornecedores.
 *
 * Nao tem recorte de periodo, e isso e proposital: o relatorio responde "de
 * quem o bar compra e quanto ja gastou com cada um", que e um acumulado do
 * cadastro inteiro. Um recorte de datas transformaria "total comprado" em
 * "total comprado naquele mes" e faria o numero da folha divergir do numero da
 * tela do fornecedor — sem que nada na folha explicasse por que.
 */
export function SuppliersReportLauncher({ open, onOpenChange }: SuppliersReportLauncherProps) {
  const [status, setStatus] = React.useState<StatusFilter>(ALL);
  const [preview, setPreview] = React.useState(false);

  const generatedAt = useGeneratedAt(preview);
  const { data: settings } = useSettings();

  const directory = useSupplierDirectory({
    page: 1,
    limit: MAX_SUPPLIERS,
    ...(status === ALL ? {} : { status }),
  });

  const filterLabel = status === ALL ? "Todos os fornecedores" : STATUS_LABELS[status];

  return (
    <>
      <Dialog open={open && !preview} onOpenChange={(next) => !next && onOpenChange(false)}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Relatório de Fornecedores</DialogTitle>
            <DialogDescription>
              Escolha o recorte. A prévia mostra a folha antes de imprimir.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-4">
            <Field label="Situação">
              <Select value={status} onValueChange={(value) => setStatus(value as StatusFilter)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{STATUS_LABELS[ALL]}</SelectItem>
                  <SelectItem value="active">{STATUS_LABELS.active}</SelectItem>
                  <SelectItem value="inactive">{STATUS_LABELS.inactive}</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <p className="text-sm text-text-secondary">
              O relatório considera todo o cadastro, sem recorte de data. O extrato de compras de um
              fornecedor específico fica na tela dele.
            </p>
          </DialogBody>

          <DialogFooter>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={() => setPreview(true)}>
              <Eye />
              Visualizar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ReportPreviewDialog
        open={preview}
        onOpenChange={(next) => {
          setPreview(next);
          if (!next) onOpenChange(false);
        }}
        title="Relatório de fornecedores"
        isLoading={directory.isLoading}
      >
        {directory.isError ? (
          <QueryError error={directory.error} onRetry={directory.refetch} />
        ) : directory.isLoading ? (
          <LoadingSpinner />
        ) : (
          <SuppliersReport
            suppliers={directory.suppliers}
            filterLabel={filterLabel}
            settings={settings}
            generatedAt={generatedAt}
            derived={directory.mode === "derived"}
          />
        )}
      </ReportPreviewDialog>
    </>
  );
}
