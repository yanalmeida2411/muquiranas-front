"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Receipt, Wallet } from "lucide-react";
import { DataTable } from "@/components/common/DataTable";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import { formatCurrency } from "@/lib/utils/currency";
import { formatTime } from "@/lib/utils/date";
import { CASH_MOVEMENT_LABELS, cashMovementDirection } from "@/lib/utils/labels";
import type { CashMovement } from "@/types/cash";

interface CashMovementsTableProps {
  movements: CashMovement[];
  isLoading?: boolean;
}

/** Extrato da gaveta, na ordem em que aconteceu. */
export function CashMovementsTable({ movements, isLoading }: CashMovementsTableProps) {
  const columns = React.useMemo<ColumnDef<CashMovement, unknown>[]>(
    () => [
      {
        accessorKey: "createdAt",
        header: "Hora",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap text-text-secondary">
            {formatTime(row.original.createdAt)}
          </span>
        ),
      },
      {
        accessorKey: "type",
        header: "Tipo",
        enableSorting: false,
        cell: ({ row }) => {
          const direction = cashMovementDirection(row.original.type);
          return (
            <Badge
              variant={direction === "in" ? "success" : direction === "out" ? "warning" : "neutral"}
            >
              {CASH_MOVEMENT_LABELS[row.original.type]}
            </Badge>
          );
        },
      },
      {
        id: "reason",
        header: "Detalhe",
        enableSorting: false,
        cell: ({ row }) => {
          const movement = row.original;
          if (movement.type === "SALE") {
            return (
              <span className="flex items-center gap-1.5 text-text-secondary">
                <Receipt className="h-3.5 w-3.5 shrink-0" />
                {movement.reason || "Venda em dinheiro"}
              </span>
            );
          }
          return (
            <span className="block max-w-[280px] truncate text-text-secondary">
              {movement.reason || "—"}
            </span>
          );
        },
      },
      {
        id: "user",
        header: "Operador",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-text-secondary">{row.original.user?.name ?? "—"}</span>
        ),
      },
      {
        accessorKey: "amount",
        header: () => <span className="block text-right">Valor</span>,
        cell: ({ row }) => {
          const movement = row.original;
          // `signedAmount` vem pronto do backend — deduzir o sinal aqui
          // arriscaria front e servidor discordarem sobre o que soma.
          const signed = movement.signedAmount;
          const isMilestone = movement.type === "OPENING" || movement.type === "CLOSING";

          return (
            <span
              className={cn(
                "tabular block whitespace-nowrap text-right font-medium",
                isMilestone
                  ? "text-text-secondary"
                  : signed > 0
                    ? "text-success"
                    : signed < 0
                      ? "text-danger"
                      : "text-text-secondary",
              )}
            >
              {isMilestone || signed === 0
                ? formatCurrency(Math.abs(movement.amount))
                : `${signed > 0 ? "+" : "−"} ${formatCurrency(Math.abs(signed))}`}
            </span>
          );
        },
      },
      {
        accessorKey: "balanceAfter",
        header: () => <span className="block text-right">Saldo</span>,
        cell: ({ row }) => (
          <span className="tabular block whitespace-nowrap text-right text-text-secondary">
            {formatCurrency(row.original.balanceAfter)}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <DataTable
      columns={columns}
      data={movements}
      isLoading={isLoading}
      emptyState={
        <EmptyState
          icon={<Wallet />}
          title="Nenhuma movimentação ainda"
          description="Vendas em dinheiro, sangrias e suprimentos aparecem aqui conforme acontecem."
        />
      }
    />
  );
}
