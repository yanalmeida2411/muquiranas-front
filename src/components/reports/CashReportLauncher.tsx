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
import { CashRegistersReport } from "./CashRegistersReport";
import { ReportPreviewDialog, useGeneratedAt } from "./ReportPreviewDialog";
import { useCashRegisters } from "@/hooks/useCashRegister";
import { useUsers } from "@/hooks/useUsers";
import { useSettings } from "@/hooks/useSettings";
import { CASH_STATUS_LABELS } from "@/lib/utils/labels";
import { formatRangeLabel, type DateRange } from "@/lib/utils/date";
import type { CashRegisterStatus } from "@/types/cash";

/** Radix nao aceita SelectItem com value="" — daí o sentinela. */
const ALL = "__all__";

/**
 * Teto de turnos lidos.
 *
 * 100 e o limite por pagina do backend, e tambem o que cabe num relatorio que
 * alguem le: sao mais de tres meses de operacao diaria. Um recorte maior que
 * isso e uma pergunta de analytics, nao de relatorio impresso.
 */
const MAX_REGISTERS = 100;

interface CashReportLauncherProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  range: DateRange | null;
  params: { startDate?: string; endDate?: string };
}

/**
 * Filtros e previa do relatorio geral de caixas.
 *
 * Dois dialogos em sequencia, e nao um so: primeiro o recorte, depois a folha.
 * Juntar os dois faria a previa recarregar a cada mudanca de filtro — e o
 * operador veria a folha piscar enquanto ainda esta decidindo o que quer.
 */
export function CashReportLauncher({ open, onOpenChange, range, params }: CashReportLauncherProps) {
  const [status, setStatus] = React.useState<CashRegisterStatus | typeof ALL>(ALL);
  const [userId, setUserId] = React.useState<string>(ALL);
  const [preview, setPreview] = React.useState(false);

  const generatedAt = useGeneratedAt(preview);
  const { data: settings } = useSettings();

  // A lista de operadores so e buscada quando o dialogo de filtros abre.
  const { data: users } = useUsers({ page: 1, limit: 100 });

  const registers = useCashRegisters(
    {
      page: 1,
      limit: MAX_REGISTERS,
      ...params,
      ...(status === ALL ? {} : { status }),
      ...(userId === ALL ? {} : { userId }),
    },
    preview,
  );

  const filterLabel = [
    formatRangeLabel(range),
    status === ALL ? null : CASH_STATUS_LABELS[status],
    userId === ALL ? null : (users?.data.find((user) => user.id === userId)?.name ?? null),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <Dialog open={open && !preview} onOpenChange={(next) => !next && onOpenChange(false)}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Relatório de Caixas</DialogTitle>
            <DialogDescription>
              Escolha o recorte. A prévia mostra a folha antes de imprimir.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-4">
            <Field label="Período" hint="Alterado no seletor do topo da página">
              <div className="flex h-[38px] items-center rounded border border-border bg-surface-hover px-3 text-sm text-text-primary">
                <span className="tabular">{formatRangeLabel(range)}</span>
              </div>
            </Field>

            <Field label="Situação">
              <Select
                value={status}
                onValueChange={(value) => setStatus(value as CashRegisterStatus | typeof ALL)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Todos os turnos</SelectItem>
                  <SelectItem value="OPEN">{CASH_STATUS_LABELS.OPEN}</SelectItem>
                  <SelectItem value="CLOSED">{CASH_STATUS_LABELS.CLOSED}</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Responsável">
              <Select value={userId} onValueChange={setUserId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Todos os operadores</SelectItem>
                  {(users?.data ?? []).map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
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
        title="Relatório de caixas"
        isLoading={registers.isLoading}
      >
        {registers.isError ? (
          <QueryError error={registers.error} onRetry={() => void registers.refetch()} />
        ) : registers.isLoading ? (
          <LoadingSpinner />
        ) : (
          <CashRegistersReport
            registers={registers.data?.data ?? []}
            filterLabel={filterLabel}
            settings={settings}
            generatedAt={generatedAt}
          />
        )}
      </ReportPreviewDialog>
    </>
  );
}
