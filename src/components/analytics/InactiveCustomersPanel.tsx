"use client";

import Link from "next/link";
import { Phone, UserRoundX } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { formatCurrency } from "@/lib/utils/currency";
import { formatPhone } from "@/lib/utils/masks";
import { SEGMENT_VARIANT } from "@/lib/utils/analytics";
import type { CustomerAttentionItem, InactiveCustomers } from "@/types/analytics";

interface InactiveCustomersPanelProps {
  data?: InactiveCustomers;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  limit?: number;
}

/**
 * "Clientes que precisam de atenção".
 *
 * A lista e ordenada pelo backend por relevancia comercial, nao so por dias
 * parados: um cliente que gastava R$ 400 por mes e sumiu ha 20 dias importa
 * mais do que um que apareceu uma vez ha um ano.
 *
 * `overdueRatio` e o que separa "sumiu" de "ainda nao voltou": um cliente que
 * compra a cada 60 dias e esta ha 40 sem vir nao esta atrasado; um que compra
 * toda semana e esta ha 20 dias, esta.
 */
export function InactiveCustomersPanel({
  data,
  isLoading,
  error,
  onRetry,
  limit,
}: InactiveCustomersPanelProps) {
  const customers = limit ? (data?.customers ?? []).slice(0, limit) : (data?.customers ?? []);

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>Clientes que precisam de atenção</CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">
            {data
              ? `Inativo = sem comprar há ${data.inactiveDays} dias`
              : "Quem sumiu e vale chamar"}
          </p>
        </div>
      </CardHeader>

      <CardContent className="flex-1">
        {error ? (
          <QueryError error={error} onRetry={onRetry} compact />
        ) : isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-14 rounded" />
            ))}
          </div>
        ) : customers.length === 0 ? (
          <EmptyState
            icon={<UserRoundX />}
            title="Nenhum cliente em risco"
            description="Todo mundo que costuma comprar está dentro do intervalo habitual."
            compact
          />
        ) : (
          <ul className="divide-y divide-border/60">
            {customers.map((customer) => (
              <CustomerRow key={customer.customerId} customer={customer} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function CustomerRow({ customer }: { customer: CustomerAttentionItem }) {
  return (
    <li>
      <Link
        href={`/clientes/${customer.customerId}`}
        className="flex items-start justify-between gap-3 py-2.5 transition-colors hover:bg-surface-hover"
      >
        <div className="min-w-0 space-y-0.5">
          <p className="truncate text-sm font-medium text-text-primary">{customer.customerName}</p>
          <p className="text-xs text-text-secondary">{customer.reason}</p>
          {customer.phone ? (
            <p className="flex items-center gap-1 text-xs text-text-muted">
              <Phone className="h-3 w-3" />
              {formatPhone(customer.phone)}
            </p>
          ) : null}
        </div>

        <div className="shrink-0 space-y-1 text-right">
          <Badge variant={SEGMENT_VARIANT[customer.segment]}>{customer.segmentLabel}</Badge>
          <p className="tabular text-xs text-text-muted">
            {formatCurrency(customer.totalSpent)} · {customer.daysSinceLastPurchase}d
          </p>
        </div>
      </Link>
    </li>
  );
}
