"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { formatCurrency, formatQuantity } from "@/lib/utils/currency";
import type { TopProduct } from "@/types/dashboard";

interface TopProductsTableProps {
  products: TopProduct[];
  isLoading?: boolean;
}

export function TopProductsTable({ products, isLoading }: TopProductsTableProps) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Mais vendidos</CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">Top 5 do período</p>
        </div>
      </CardHeader>

      <CardContent className="px-0 pb-0">
        {isLoading ? (
          <div className="space-y-3 px-5 pb-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-8 rounded" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState title="Nenhum produto vendido no período" compact />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface/50">
                <th className="px-5 py-2 text-left text-xs font-medium uppercase tracking-wide text-text-secondary">
                  Produto
                </th>
                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wide text-text-secondary">
                  Qtd.
                </th>
                <th className="px-5 py-2 text-right text-xs font-medium uppercase tracking-wide text-text-secondary">
                  Faturamento
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.productId} className="border-t border-border/50">
                  <td className="max-w-0 px-5 py-2.5">
                    <Link
                      href={`/produtos?search=${encodeURIComponent(product.sku)}`}
                      className="block truncate text-text-primary transition-colors hover:text-accent"
                    >
                      {product.productName}
                    </Link>
                    <span className="block truncate font-mono text-[11px] text-text-muted">
                      {product.sku}
                    </span>
                  </td>
                  <td className="tabular whitespace-nowrap px-3 py-2.5 text-right text-text-secondary">
                    {formatQuantity(product.quantitySold)}
                  </td>
                  <td className="tabular whitespace-nowrap px-5 py-2.5 text-right font-medium text-text-primary">
                    {formatCurrency(product.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}
