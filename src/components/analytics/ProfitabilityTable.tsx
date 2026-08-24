"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Coins } from "lucide-react";
import { DataTable } from "@/components/common/DataTable";
import { EmptyState } from "@/components/common/EmptyState";
import { cn } from "@/lib/utils/cn";
import { formatCurrency, formatQuantity } from "@/lib/utils/currency";
import type { ProductPerformance } from "@/types/analytics";

interface ProfitabilityTableProps {
  products: ProductPerformance[];
  isLoading?: boolean;
}

/**
 * Rentabilidade por produto.
 *
 * Faturamento e lucro sao colunas separadas de proposito: o produto que mais
 * fatura raramente e o que mais lucra, e e exatamente essa diferenca que o dono
 * precisa enxergar para decidir o que promover. A tabela e ordenavel no cliente
 * para permitir as duas leituras sem uma ida ao servidor.
 */
export function ProfitabilityTable({ products, isLoading }: ProfitabilityTableProps) {
  const columns = React.useMemo<ColumnDef<ProductPerformance, unknown>[]>(
    () => [
      {
        accessorKey: "productName",
        header: "Produto",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate font-medium text-text-primary">{row.original.productName}</p>
            <p className="text-xs text-text-muted">
              {row.original.sku}
              {row.original.categoryName ? ` · ${row.original.categoryName}` : ""}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "quantitySold",
        header: () => <span className="block text-right">Qtd.</span>,
        cell: ({ row }) => (
          <span className="tabular block text-right text-text-secondary">
            {formatQuantity(row.original.quantitySold)}
          </span>
        ),
      },
      {
        accessorKey: "revenue",
        header: () => <span className="block text-right">Faturamento</span>,
        cell: ({ row }) => (
          <span className="tabular block whitespace-nowrap text-right text-text-secondary">
            {formatCurrency(row.original.revenue)}
          </span>
        ),
      },
      {
        accessorKey: "profit",
        header: () => <span className="block text-right">Lucro</span>,
        cell: ({ row }) => (
          <span
            className={cn(
              "tabular block whitespace-nowrap text-right font-medium",
              row.original.profit > 0
                ? "text-success"
                : row.original.profit < 0
                  ? "text-danger"
                  : "text-text-secondary",
            )}
          >
            {formatCurrency(row.original.profit)}
          </span>
        ),
      },
      {
        accessorKey: "marginPercent",
        header: () => <span className="block text-right">Margem</span>,
        cell: ({ row }) => {
          const margin = row.original.marginPercent;
          return (
            <span
              className={cn(
                "tabular block text-right",
                // Custo nao cadastrado devolve margem 0 e nao deve parecer
                // "margem apertada" — e ausencia de dado.
                row.original.costPrice <= 0 ? "text-text-muted" : "text-text-secondary",
              )}
              title={
                row.original.costPrice <= 0 ? "Produto sem preço de custo cadastrado" : undefined
              }
            >
              {row.original.costPrice <= 0 ? "—" : `${margin.toFixed(1).replace(".", ",")}%`}
            </span>
          );
        },
      },
      {
        accessorKey: "revenueShare",
        header: () => <span className="block text-right">% do total</span>,
        cell: ({ row }) => (
          <span className="tabular block text-right text-text-muted">
            {row.original.revenueShare.toFixed(1).replace(".", ",")}%
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <DataTable
      columns={columns}
      data={products}
      isLoading={isLoading}
      emptyState={
        <EmptyState
          icon={<Coins />}
          title="Nenhuma venda no período"
          description="A rentabilidade é calculada a partir das vendas concluídas."
          compact
        />
      }
    />
  );
}
