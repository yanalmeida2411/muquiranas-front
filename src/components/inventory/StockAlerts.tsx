"use client";

import Link from "next/link";
import { AlertTriangle, Ban, CalendarClock, CheckCircle2, PackageX } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { formatDate } from "@/lib/utils/date";
import { formatQuantity } from "@/lib/utils/currency";
import { daysToExpiry } from "@/lib/utils/product";
import type { Product } from "@/types/product";

interface AlertSectionProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  products: Product[];
  isLoading?: boolean;
  variant: "danger" | "warning";
  /** O que mostrar no canto direito de cada linha. */
  detail: (product: Product) => React.ReactNode;
}

function AlertSection({
  title,
  description,
  icon,
  products,
  isLoading,
  variant,
  detail,
}: AlertSectionProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-2.5">
          <span
            className={
              variant === "danger"
                ? "mt-0.5 text-danger [&_svg]:size-4"
                : "mt-0.5 text-warning [&_svg]:size-4"
            }
          >
            {icon}
          </span>
          <div>
            <CardTitle>{title}</CardTitle>
            <p className="mt-0.5 text-sm text-text-secondary">{description}</p>
          </div>
        </div>
        {products.length > 0 ? <Badge variant={variant}>{products.length}</Badge> : null}
      </CardHeader>

      <CardContent className="px-0 pb-0">
        {isLoading ? (
          <div className="space-y-2 px-5 pb-5">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-7 rounded" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState icon={<CheckCircle2 />} title="Tudo certo por aqui" compact />
        ) : (
          <ul>
            {products.map((product) => (
              <li key={product.id} className="border-t border-border/50">
                <Link
                  href={`/produtos?search=${encodeURIComponent(product.sku)}`}
                  className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-surface-hover"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-text-primary">{product.name}</span>
                    <span className="block truncate font-mono text-[11px] text-text-muted">
                      {product.sku}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs">{detail(product)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

interface StockAlertsProps {
  outOfStock: Product[];
  lowStock: Product[];
  expired: Product[];
  expiring: Product[];
  expiryAlertDays: number;
  isLoading?: boolean;
}

export function StockAlerts({
  outOfStock,
  lowStock,
  expired,
  expiring,
  expiryAlertDays,
  isLoading,
}: StockAlertsProps) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <AlertSection
        title="Sem estoque"
        description="Não podem ser vendidos no PDV"
        icon={<PackageX />}
        variant="danger"
        products={outOfStock}
        isLoading={isLoading}
        detail={() => <span className="text-danger">Zerado</span>}
      />

      <AlertSection
        title="Produtos vencidos"
        description="Bloqueados automaticamente na venda"
        icon={<Ban />}
        variant="danger"
        products={expired}
        isLoading={isLoading}
        detail={(product) => (
          <span className="tabular text-danger">{formatDate(product.expiryDate)}</span>
        )}
      />

      <AlertSection
        title="Estoque baixo"
        description="No mínimo ou abaixo dele"
        icon={<AlertTriangle />}
        variant="warning"
        products={lowStock}
        isLoading={isLoading}
        detail={(product) => (
          <span className="tabular text-warning">
            {formatQuantity(product.stockQuantity)} / {formatQuantity(product.minStock)}
          </span>
        )}
      />

      <AlertSection
        title="Vencendo em breve"
        description={`Próximos ${expiryAlertDays} dias`}
        icon={<CalendarClock />}
        variant="warning"
        products={expiring}
        isLoading={isLoading}
        detail={(product) => {
          const days = daysToExpiry(product);
          return (
            <span className="tabular text-warning">
              {days !== null
                ? `${days} ${days === 1 ? "dia" : "dias"}`
                : formatDate(product.expiryDate)}
            </span>
          );
        }}
      />
    </div>
  );
}
