"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowLeft, Mail, MapPin, Pencil, Phone, Receipt, ShoppingBag } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTable } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { SaleStatusBadge } from "@/components/common/StatusBadge";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { CustomerForm } from "@/components/customers/CustomerForm";
import { CustomerBehaviorPanel } from "@/components/customers/CustomerBehaviorPanel";
import { LoyaltyLedger } from "@/components/loyalty/LoyaltyLedger";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useCustomerBehavior } from "@/hooks/useAnalytics";
import { useLoyaltyAccount, useLoyaltyConfig } from "@/hooks/useLoyalty";
import { formatPointsShort } from "@/lib/utils/loyalty";
import { useCustomer, useCustomerHistory, useCustomerStats } from "@/hooks/useCustomers";
import { formatCurrency, formatInteger, formatQuantity } from "@/lib/utils/currency";
import { formatDate, formatDateTime } from "@/lib/utils/date";
import { displayOrDash, formatPhone, formatSaleNumber } from "@/lib/utils/masks";
import { PAYMENT_METHOD_LABELS } from "@/lib/utils/labels";
import type { Sale } from "@/types/sale";

export default function ClienteDetalhePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const customerId = params?.id ?? null;

  const [page, setPage] = React.useState(1);
  const [formOpen, setFormOpen] = React.useState(false);

  const { can } = useAuth();
  const customer = useCustomer(customerId);
  const stats = useCustomerStats(customerId);
  const history = useCustomerHistory(customerId, { page, limit: 10 });

  // /analytics/* e restrito ao ADMIN; o vendedor ve o cadastro e o historico,
  // mas nao o perfil comportamental.
  const canSeeBehavior = can("analytics.view");
  const behavior = useCustomerBehavior(canSeeBehavior ? customerId : null);

  const loyaltyConfig = useLoyaltyConfig();
  const loyaltyEnabled = loyaltyConfig.data?.enabled ?? false;
  const loyalty = useLoyaltyAccount(loyaltyEnabled ? customerId : null);

  const columns = React.useMemo<ColumnDef<Sale, unknown>[]>(
    () => [
      {
        accessorKey: "saleNumber",
        header: "Venda",
        cell: ({ row }) => (
          <Link
            href={`/vendas/${row.original.id}`}
            className="font-mono text-xs text-accent hover:underline"
          >
            {formatSaleNumber(row.original.saleNumber)}
          </Link>
        ),
      },
      {
        accessorKey: "createdAt",
        header: "Data",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap">
            {formatDateTime(row.original.createdAt)}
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
    ],
    [],
  );

  if (customer.isError) {
    return <QueryError error={customer.error} onRetry={() => void customer.refetch()} />;
  }

  const data = customer.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={data?.name ?? "Cliente"}
        description={data ? `Cliente desde ${formatDate(data.createdAt)}` : undefined}
        actions={
          <>
            <Button variant="ghost" onClick={() => router.push("/clientes")}>
              <ArrowLeft />
              Voltar
            </Button>
            <Button variant="secondary" onClick={() => setFormOpen(true)} disabled={!data}>
              <Pencil />
              Editar
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total gasto"
          value={formatCurrency(stats.data?.totalSpent ?? 0)}
          icon={<ShoppingBag />}
          loading={stats.isLoading}
        />
        <MetricCard
          label="Compras"
          value={formatInteger(stats.data?.totalSales ?? 0)}
          icon={<Receipt />}
          loading={stats.isLoading}
        />
        <MetricCard
          label="Ticket médio"
          value={formatCurrency(stats.data?.averageTicket ?? 0)}
          loading={stats.isLoading}
        />
        <MetricCard
          label="Última compra"
          value={stats.data?.lastPurchaseAt ? formatDate(stats.data.lastPurchaseAt) : "—"}
          hint={
            stats.data?.firstPurchaseAt
              ? `Primeira em ${formatDate(stats.data.firstPurchaseAt)}`
              : undefined
          }
          loading={stats.isLoading}
        />
      </div>

      {loyaltyEnabled ? (
        <Card className="border-accent/30 bg-accent-subtle/40">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-wide text-text-muted">Saldo de pontos</p>
              <p className="tabular mt-0.5 text-3xl font-bold text-text-primary">
                {loyalty.isLoading ? "…" : formatPointsShort(loyalty.data?.balance ?? 0)}
              </p>
            </div>
            <p className="text-sm text-text-secondary">
              {formatPointsShort(loyalty.data?.lifetimeEarned ?? 0)} acumulados ·{" "}
              {formatPointsShort(loyalty.data?.lifetimeRedeemed ?? 0)} resgatados
            </p>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1fr_2fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Dados cadastrais</CardTitle>
            </CardHeader>
            <CardContent>
              {customer.isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-4" />
                  ))}
                </div>
              ) : (
                <dl className="space-y-3 text-sm">
                  <div className="flex items-start gap-2">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                    <div>
                      <dt className="text-xs text-text-muted">Telefone</dt>
                      <dd className="tabular text-text-primary">
                        {displayOrDash(formatPhone(data?.phone))}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                    <div className="min-w-0">
                      <dt className="text-xs text-text-muted">E-mail</dt>
                      <dd className="truncate text-text-primary">{displayOrDash(data?.email)}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                    <div>
                      <dt className="text-xs text-text-muted">Endereço</dt>
                      <dd className="text-text-primary">{displayOrDash(data?.address)}</dd>
                    </div>
                  </div>

                  {data?.notes ? (
                    <div className="border-t border-border pt-3">
                      <dt className="text-xs text-text-muted">Observações</dt>
                      <dd className="mt-1 text-text-secondary">{data.notes}</dd>
                    </div>
                  ) : null}
                </dl>
              )}
            </CardContent>
          </Card>

          {stats.data && stats.data.topProducts.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Costuma levar</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5">
                  {stats.data.topProducts.slice(0, 5).map((product) => (
                    <li
                      key={product.productId}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="truncate text-text-primary">{product.productName}</span>
                      <span className="tabular shrink-0 text-xs text-text-secondary">
                        {formatQuantity(product.quantity)}× · {formatCurrency(product.total)}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <Tabs defaultValue={canSeeBehavior ? "perfil" : "historico"}>
          <TabsList className="flex-wrap">
            {canSeeBehavior ? <TabsTrigger value="perfil">Perfil de consumo</TabsTrigger> : null}
            <TabsTrigger value="historico">Histórico</TabsTrigger>
            {loyaltyEnabled ? <TabsTrigger value="pontos">Pontos</TabsTrigger> : null}
          </TabsList>

          {canSeeBehavior ? (
            <TabsContent value="perfil" className="mt-4">
              <CustomerBehaviorPanel
                data={behavior.data}
                isLoading={behavior.isLoading}
                error={behavior.error}
                onRetry={() => void behavior.refetch()}
              />
            </TabsContent>
          ) : null}

          <TabsContent value="historico" className="mt-4">
            <Card className="overflow-hidden">
              {history.isError ? (
                <QueryError error={history.error} onRetry={() => void history.refetch()} compact />
              ) : (
                <>
                  <DataTable
                    columns={columns}
                    data={history.data?.data ?? []}
                    isLoading={history.isLoading}
                    skeletonRows={5}
                    onRowClick={(sale) => router.push(`/vendas/${sale.id}`)}
                    rowClassName={(sale) =>
                      sale.status === "CANCELLED" ? "opacity-60" : undefined
                    }
                    emptyState={
                      <EmptyState
                        icon={<Receipt />}
                        title="Nenhuma compra registrada"
                        description="As vendas vinculadas a este cliente aparecem aqui."
                        compact
                      />
                    }
                  />
                  <Pagination
                    meta={history.data?.meta}
                    onPageChange={setPage}
                    itemLabel="compras"
                  />
                </>
              )}
            </Card>
          </TabsContent>

          {loyaltyEnabled && customerId ? (
            <TabsContent value="pontos" className="mt-4">
              <LoyaltyLedger customerId={customerId} showBalance />
            </TabsContent>
          ) : null}
        </Tabs>
      </div>

      <CustomerForm open={formOpen} onOpenChange={setFormOpen} customer={data} />
    </div>
  );
}
