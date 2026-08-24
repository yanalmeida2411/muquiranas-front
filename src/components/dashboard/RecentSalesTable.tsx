"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { SaleStatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils/currency";
import { formatTime } from "@/lib/utils/date";
import { formatSaleNumber } from "@/lib/utils/masks";
import { PAYMENT_METHOD_LABELS, UNKNOWN_CUSTOMER } from "@/lib/utils/labels";
import type { Sale } from "@/types/sale";

interface RecentSalesTableProps {
  sales: Sale[];
  isLoading?: boolean;
}

export function RecentSalesTable({ sales, isLoading }: RecentSalesTableProps) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Últimas vendas</CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">Movimento mais recente</p>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/vendas">
            Ver todas
            <ArrowUpRight />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="px-0 pb-0">
        {isLoading ? (
          <div className="space-y-3 px-5 pb-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-8 rounded" />
            ))}
          </div>
        ) : sales.length === 0 ? (
          <EmptyState title="Nenhuma venda registrada ainda" compact />
        ) : (
          <ul>
            {sales.map((sale) => (
              <li key={sale.id} className="border-t border-border/50">
                <Link
                  href={`/vendas/${sale.id}`}
                  className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-surface-hover"
                >
                  <span className="tabular w-14 shrink-0 font-mono text-xs text-text-muted">
                    {formatSaleNumber(sale.saleNumber)}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-text-primary">
                      {sale.customer?.name ?? UNKNOWN_CUSTOMER}
                    </span>
                    <span className="block truncate text-xs text-text-muted">
                      {formatTime(sale.createdAt)} · {PAYMENT_METHOD_LABELS[sale.paymentMethod]}
                    </span>
                  </span>

                  {sale.status !== "COMPLETED" ? <SaleStatusBadge status={sale.status} /> : null}

                  <span className="tabular shrink-0 text-sm font-medium text-text-primary">
                    {formatCurrency(sale.total)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
