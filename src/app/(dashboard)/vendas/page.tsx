"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { Download, Eye, Receipt } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { SearchInput } from "@/components/common/SearchInput";
import { DateRangePicker } from "@/components/common/DateRangePicker";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { SaleStatusBadge } from "@/components/common/StatusBadge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSales } from "@/hooks/useSales";
import { useGenerateReport } from "@/hooks/useReports";
import { useDebounce } from "@/hooks/useDebounce";
import { usePeriodRange } from "@/hooks/usePeriodRange";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDateTime } from "@/lib/utils/date";
import { formatSaleNumber } from "@/lib/utils/masks";
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS, UNKNOWN_CUSTOMER } from "@/lib/utils/labels";
import type { PaymentMethod } from "@/types/common";
import type { Sale, SaleStatus } from "@/types/sale";

export default function VendasPage() {
  const router = useRouter();
  const { range, setRange, params: periodParams } = usePeriodRange("month");

  const [search, setSearch] = React.useState("");
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod | "all">("all");
  const [status, setStatus] = React.useState<SaleStatus | "all">("all");
  const [page, setPage] = React.useState(1);

  const debouncedSearch = useDebounce(search, 300);
  const generateReport = useGenerateReport();

  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch, paymentMethod, status, periodParams.startDate, periodParams.endDate]);

  // O backend filtra por numero da venda, nao por texto livre.
  const saleNumber = /^\d+$/.test(debouncedSearch.replace("#", ""))
    ? Number(debouncedSearch.replace("#", ""))
    : undefined;

  const { data, isLoading, isError, error, refetch } = useSales({
    page,
    limit: 20,
    ...periodParams,
    saleNumber,
    paymentMethod: paymentMethod === "all" ? undefined : paymentMethod,
    status: status === "all" ? undefined : status,
  });

  const columns = React.useMemo<ColumnDef<Sale, unknown>[]>(
    () => [
      {
        accessorKey: "saleNumber",
        header: "Nº",
        size: 80,
        cell: ({ row }) => (
          <span className="tabular font-mono text-xs text-text-primary">
            {formatSaleNumber(row.original.saleNumber)}
          </span>
        ),
      },
      {
        accessorKey: "createdAt",
        header: "Data/Hora",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap">
            {formatDateTime(row.original.createdAt)}
          </span>
        ),
      },
      {
        id: "customer",
        header: "Cliente",
        enableSorting: false,
        cell: ({ row }) => (
          <span className={row.original.customer ? "text-text-primary" : "italic text-text-muted"}>
            {row.original.customer?.name ?? UNKNOWN_CUSTOMER}
          </span>
        ),
      },
      {
        id: "payment",
        header: "Pagamento",
        enableSorting: false,
        cell: ({ row }) => (
          <Badge variant="outline">{PAYMENT_METHOD_LABELS[row.original.paymentMethod]}</Badge>
        ),
      },
      {
        id: "status",
        header: "Status",
        enableSorting: false,
        cell: ({ row }) => <SaleStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "total",
        header: "Total",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap font-medium text-text-primary">
            {formatCurrency(row.original.total)}
          </span>
        ),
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
              aria-label={`Ver venda ${formatSaleNumber(row.original.saleNumber)}`}
              onClick={(event) => {
                event.stopPropagation();
                router.push(`/vendas/${row.original.id}`);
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
    <div className="space-y-6">
      <PageHeader
        title="Vendas"
        description="Histórico completo — nenhuma venda é apagada, apenas cancelada."
        actions={
          <Button
            variant="secondary"
            loading={generateReport.isPending}
            onClick={() =>
              generateReport.mutate({
                key: "sales",
                params: {
                  ...periodParams,
                  paymentMethod: paymentMethod === "all" ? undefined : paymentMethod,
                },
              })
            }
          >
            {generateReport.isPending ? null : <Download />}
            Exportar PDF
          </Button>
        }
        toolbar={
          <>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar pelo nº da venda..."
              className="w-full sm:w-64"
            />

            <DateRangePicker value={range} onChange={setRange} />

            <Select
              value={paymentMethod}
              onValueChange={(value) => setPaymentMethod(value as PaymentMethod | "all")}
            >
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder="Pagamento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos pagamentos</SelectItem>
                {PAYMENT_METHODS.map((method) => (
                  <SelectItem key={method} value={method}>
                    {PAYMENT_METHOD_LABELS[method]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={status}
              onValueChange={(value) => setStatus(value as SaleStatus | "all")}
            >
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos status</SelectItem>
                <SelectItem value="COMPLETED">Concluídas</SelectItem>
                <SelectItem value="CANCELLED">Canceladas</SelectItem>
                <SelectItem value="PENDING">Pendentes</SelectItem>
              </SelectContent>
            </Select>
          </>
        }
      />

      <Card className="overflow-hidden">
        {isError ? (
          <QueryError error={error} onRetry={() => void refetch()} />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={data?.data ?? []}
              isLoading={isLoading}
              onRowClick={(sale) => router.push(`/vendas/${sale.id}`)}
              rowClassName={(sale) => (sale.status === "CANCELLED" ? "opacity-60" : undefined)}
              emptyState={
                <EmptyState
                  icon={<Receipt />}
                  title="Nenhuma venda no período"
                  description="Ajuste o período ou os filtros para ver outros resultados."
                />
              }
            />
            <Pagination meta={data?.meta} onPageChange={setPage} itemLabel="vendas" />
          </>
        )}
      </Card>
    </div>
  );
}
