"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { Eye, History } from "lucide-react";
import { DataTable } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { DateRangePicker } from "@/components/common/DateRangePicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils/cn";
import { formatCurrency, formatInteger } from "@/lib/utils/currency";
import { formatDate, formatTime } from "@/lib/utils/date";
import { CASH_STATUS_LABELS } from "@/lib/utils/labels";
import { aggregateCashBreakdowns, cashBreakdown } from "@/lib/cash/breakdown";
import { useCashRegisters } from "@/hooks/useCashRegister";
import { usePeriodRange } from "@/hooks/usePeriodRange";
import { useUsers } from "@/hooks/useUsers";
import type { CashRegister, CashRegisterStatus } from "@/types/cash";

/**
 * Historico administrativo dos caixas — abertos e fechados.
 *
 * A tabela e larga de proposito: a pergunta que o ADMIN faz aqui quase nunca e
 * "quanto vendeu?" e sim "quanto entrou em CADA forma?". Juntar Pix e cartao
 * numa coluna "eletronico" economizaria espaco e destruiria exatamente a
 * resposta que a tela existe para dar — entao a tabela rola na horizontal e as
 * quatro colunas ficam.
 *
 * O rodape soma a PAGINA visivel, e diz isso: somar o periodo inteiro exigiria
 * um endpoint de agregacao que o backend ainda nao expoe, e apresentar a soma
 * de 10 turnos como se fosse a do mes seria pior do que nao somar.
 */
export function CashHistory() {
  const router = useRouter();
  const [page, setPage] = React.useState(1);
  const [status, setStatus] = React.useState<CashRegisterStatus | "all">("all");
  const [userId, setUserId] = React.useState<string>("all");
  const { range, setRange, params: periodParams } = usePeriodRange(null);

  React.useEffect(() => {
    setPage(1);
  }, [status, userId, periodParams.startDate, periodParams.endDate]);

  const { data, isLoading, isError, error, refetch } = useCashRegisters({
    page,
    limit: 10,
    ...periodParams,
    status: status === "all" ? undefined : status,
    userId: userId === "all" ? undefined : userId,
  });

  // A lista de operadores alimenta o filtro "quanto esse vendedor vendeu?".
  // Falha em silencio: sem ela o filtro some, o resto da tela continua de pe.
  const users = useUsers({ page: 1, limit: 100 });

  const rows = React.useMemo(() => data?.data ?? [], [data]);
  const pageTotals = React.useMemo(
    () => aggregateCashBreakdowns(rows.map((item) => item.totals)),
    [rows],
  );

  const columns = React.useMemo<ColumnDef<CashRegister, unknown>[]>(
    () => [
      {
        accessorKey: "registerNumber",
        header: "Caixa",
        cell: ({ row }) => (
          <span className="tabular font-medium text-text-primary">
            #{row.original.registerNumber}
          </span>
        ),
      },
      {
        accessorKey: "user",
        header: "Operador",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-text-secondary">
            {row.original.user?.name ?? "—"}
          </span>
        ),
      },
      {
        accessorKey: "openedAt",
        header: "Abertura",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap text-text-secondary">
            {formatDate(row.original.openedAt)}
            <span className="ml-1 text-text-muted">{formatTime(row.original.openedAt)}</span>
          </span>
        ),
      },
      {
        accessorKey: "closedAt",
        header: "Fechamento",
        cell: ({ row }) =>
          row.original.closedAt ? (
            <span className="tabular whitespace-nowrap text-text-secondary">
              {formatDate(row.original.closedAt)}
              <span className="ml-1 text-text-muted">{formatTime(row.original.closedAt)}</span>
            </span>
          ) : (
            <span className="text-text-muted">—</span>
          ),
      },
      {
        id: "status",
        header: "Status",
        enableSorting: false,
        cell: ({ row }) => (
          <Badge variant={row.original.status === "OPEN" ? "accent" : "neutral"}>
            {CASH_STATUS_LABELS[row.original.status]}
          </Badge>
        ),
      },
      {
        id: "openingAmount",
        header: () => <span className="block text-right">Inicial</span>,
        enableSorting: false,
        cell: ({ row }) => <Money value={row.original.openingAmount} muted />,
      },
      {
        id: "cash",
        header: () => <span className="block text-right">Dinheiro</span>,
        enableSorting: false,
        cell: ({ row }) => <Money value={cashBreakdown(row.original.totals).cash} />,
      },
      {
        id: "pix",
        header: () => <span className="block text-right">Pix</span>,
        enableSorting: false,
        cell: ({ row }) => <Money value={cashBreakdown(row.original.totals).pix} />,
      },
      {
        id: "credit",
        header: () => <span className="block text-right">Crédito</span>,
        enableSorting: false,
        cell: ({ row }) => <Money value={cashBreakdown(row.original.totals).credit} />,
      },
      {
        id: "debit",
        header: () => <span className="block text-right">Débito</span>,
        enableSorting: false,
        cell: ({ row }) => <Money value={cashBreakdown(row.original.totals).debit} />,
      },
      {
        id: "total",
        header: () => <span className="block text-right">Total</span>,
        enableSorting: false,
        cell: ({ row }) => (
          <span className="tabular block whitespace-nowrap text-right font-medium text-text-primary">
            {formatCurrency(cashBreakdown(row.original.totals).total)}
          </span>
        ),
      },
      {
        id: "salesCount",
        header: () => <span className="block text-right">Vendas</span>,
        enableSorting: false,
        cell: ({ row }) => (
          <span className="tabular block text-right text-text-secondary">
            {formatInteger(row.original.totals?.salesCount ?? 0)}
          </span>
        ),
      },
      {
        accessorKey: "countedAmount",
        header: () => <span className="block text-right">Informado</span>,
        cell: ({ row }) => (
          <span className="tabular block whitespace-nowrap text-right text-text-secondary">
            {row.original.countedAmount === null ? "—" : formatCurrency(row.original.countedAmount)}
          </span>
        ),
      },
      {
        accessorKey: "difference",
        header: () => <span className="block text-right">Diferença</span>,
        cell: ({ row }) => {
          const difference = row.original.difference;
          if (difference === null) {
            return <span className="block text-right text-text-muted">—</span>;
          }
          return (
            <span
              className={cn(
                "tabular block whitespace-nowrap text-right font-medium",
                difference === 0 ? "text-success" : difference > 0 ? "text-warning" : "text-danger",
              )}
            >
              {difference === 0
                ? formatCurrency(0)
                : `${difference > 0 ? "+" : "−"} ${formatCurrency(Math.abs(difference))}`}
            </span>
          );
        },
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        size: 48,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Ver detalhes do caixa #${row.original.registerNumber}`}
              onClick={(event) => {
                event.stopPropagation();
                router.push(`/caixa/${row.original.id}`);
              }}
            >
              <Eye />
            </Button>
          </div>
        ),
      },
    ],
    [router],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 px-4">
        <Select
          value={status}
          onValueChange={(value) => setStatus(value as CashRegisterStatus | "all")}
        >
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os caixas</SelectItem>
            <SelectItem value="OPEN">Abertos</SelectItem>
            <SelectItem value="CLOSED">Fechados</SelectItem>
            <SelectItem value="CANCELLED">Cancelados</SelectItem>
          </SelectContent>
        </Select>

        <Select value={userId} onValueChange={setUserId}>
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue placeholder="Operador" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os operadores</SelectItem>
            {(users.data?.data ?? []).map((user) => (
              <SelectItem key={user.id} value={user.id}>
                {user.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <DateRangePicker value={range} onChange={setRange} />
      </div>

      {isError ? (
        <QueryError error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={rows}
            isLoading={isLoading}
            skeletonRows={5}
            onRowClick={(item) => router.push(`/caixa/${item.id}`)}
            emptyState={
              <EmptyState
                icon={<History />}
                title="Nenhum caixa neste filtro"
                description="Ajuste o status, o operador ou o período para ver outros turnos."
                compact
              />
            }
          />

          {rows.length > 0 ? (
            <div className="flex flex-wrap items-center justify-end gap-x-6 gap-y-1 border-t border-border px-4 py-3 text-xs">
              <span className="mr-auto text-text-muted">Soma dos caixas nesta página</span>
              {pageTotals.methods.map((method) => (
                <span key={method.method} className="text-text-secondary">
                  {method.label}:{" "}
                  <strong className="tabular font-medium text-text-primary">
                    {method.amount === null ? "—" : formatCurrency(method.amount)}
                  </strong>
                </span>
              ))}
              <span className="text-text-secondary">
                Total:{" "}
                <strong className="tabular font-semibold text-text-primary">
                  {formatCurrency(pageTotals.total)}
                </strong>
              </span>
            </div>
          ) : null}

          <Pagination meta={data?.meta} onPageChange={setPage} itemLabel="caixas" />
        </>
      )}
    </div>
  );
}

/** Valor monetario alinhado a direita; "—" quando o backend nao informa. */
function Money({ value, muted }: { value: number | null; muted?: boolean }) {
  return (
    <span
      className={cn(
        "tabular block whitespace-nowrap text-right",
        value === null ? "text-text-muted" : muted ? "text-text-muted" : "text-text-secondary",
      )}
    >
      {value === null ? "—" : formatCurrency(value)}
    </span>
  );
}
