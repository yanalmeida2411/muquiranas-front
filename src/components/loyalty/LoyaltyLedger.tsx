"use client";

import * as React from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Coins } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { useLoyaltyTransactions } from "@/hooks/useLoyalty";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/date";
import {
  LOYALTY_TRANSACTION_LABELS,
  formatPointsShort,
  formatPointsSigned,
} from "@/lib/utils/loyalty";
import type { LoyaltyTransaction, LoyaltyTransactionType } from "@/types/loyalty";

interface LoyaltyLedgerProps {
  /** Sem cliente, mostra o extrato do programa inteiro. */
  customerId?: string;
  /** Esconde a coluna de saldo quando o extrato e de varios clientes. */
  showBalance?: boolean;
  limit?: number;
}

const TYPE_VARIANT: Record<LoyaltyTransactionType, "success" | "warning" | "neutral" | "danger"> = {
  EARN: "success",
  REDEEM: "warning",
  EXPIRE: "neutral",
  REVERSE: "danger",
  ADJUSTMENT: "neutral",
};

/** Extrato de pontos: cada linha e um lancamento com o saldo resultante. */
export function LoyaltyLedger({ customerId, showBalance, limit = 20 }: LoyaltyLedgerProps) {
  const [page, setPage] = React.useState(1);
  const { data, isLoading, isError, error, refetch } = useLoyaltyTransactions({
    page,
    limit,
    customerId,
  });

  const columns = React.useMemo<ColumnDef<LoyaltyTransaction, unknown>[]>(() => {
    const base: ColumnDef<LoyaltyTransaction, unknown>[] = [
      {
        accessorKey: "createdAt",
        header: "Quando",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap text-text-secondary">
            {formatDateTime(row.original.createdAt)}
          </span>
        ),
      },
      {
        accessorKey: "type",
        header: "Movimento",
        enableSorting: false,
        cell: ({ row }) => (
          <Badge variant={TYPE_VARIANT[row.original.type]}>
            {LOYALTY_TRANSACTION_LABELS[row.original.type]}
          </Badge>
        ),
      },
      {
        accessorKey: "description",
        header: "Detalhe",
        enableSorting: false,
        cell: ({ row }) => {
          const description = row.original.description || "—";
          return row.original.saleId ? (
            <Link
              href={`/vendas/${row.original.saleId}`}
              className="text-text-secondary hover:underline"
            >
              {description}
            </Link>
          ) : (
            <span className="block max-w-[280px] truncate text-text-secondary">{description}</span>
          );
        },
      },
      {
        accessorKey: "points",
        header: () => <span className="block text-right">Pontos</span>,
        cell: ({ row }) => (
          <span
            className={cn(
              "tabular block whitespace-nowrap text-right font-medium",
              row.original.points > 0 ? "text-success" : "text-danger",
            )}
          >
            {formatPointsSigned(row.original.points)}
          </span>
        ),
      },
    ];

    if (showBalance) {
      base.push({
        accessorKey: "balanceAfter",
        header: () => <span className="block text-right">Saldo</span>,
        cell: ({ row }) => (
          <span className="tabular block whitespace-nowrap text-right text-text-secondary">
            {formatPointsShort(row.original.balanceAfter)}
          </span>
        ),
      });
    }

    return base;
  }, [showBalance]);

  if (isError) {
    return (
      <Card>
        <QueryError error={error} onRetry={() => void refetch()} />
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <DataTable
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        emptyState={
          <EmptyState
            icon={<Coins />}
            title="Nenhum lançamento de pontos"
            description="Os pontos aparecem aqui conforme as vendas com cliente forem registradas."
          />
        }
      />
      <Pagination meta={data?.meta} onPageChange={setPage} itemLabel="lançamentos" />
    </Card>
  );
}
