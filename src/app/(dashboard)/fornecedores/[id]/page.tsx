"use client";

import * as React from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Pencil,
  Phone,
  Printer,
  Receipt,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { ActiveBadge } from "@/components/common/StatusBadge";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { RequireCapability } from "@/components/auth/RequireCapability";
import { SupplierForm } from "@/components/suppliers/SupplierForm";
import { DerivedModeNotice } from "@/components/suppliers/DerivedModeNotice";
import { SupplierReportDialog } from "@/components/suppliers/SupplierReportDialog";
import { useSupplierDetail } from "@/hooks/useSuppliers";
import { formatCurrency, formatInteger, formatQuantity } from "@/lib/utils/currency";
import { formatDate, formatDateTime } from "@/lib/utils/date";
import { displayOrDash, formatDocument, formatPhone } from "@/lib/utils/masks";

export default function FornecedorDetalhePage() {
  return (
    <RequireCapability capability="suppliers.manage">
      <React.Suspense fallback={null}>
        <FornecedorDetalhe />
      </React.Suspense>
    </RequireCapability>
  );
}

function FornecedorDetalhe() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const supplierId = params?.id ? decodeURIComponent(params.id) : null;

  // Chegando pelo atalho da listagem (?relatorio=1), o dialogo ja abre.
  const searchParams = useSearchParams();
  const [formOpen, setFormOpen] = React.useState(false);
  const [reportOpen, setReportOpen] = React.useState(() => searchParams?.get("relatorio") === "1");
  const detail = useSupplierDetail(supplierId);
  const { supplier, stats, purchases } = detail;
  const canEdit = detail.mode === "registry";

  if (detail.isError && !supplier) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Fornecedor"
          actions={
            <Button variant="ghost" onClick={() => router.push("/fornecedores")}>
              <ArrowLeft />
              Voltar
            </Button>
          }
        />
        {detail.error ? (
          <QueryError error={detail.error} onRetry={detail.refetch} />
        ) : (
          <Card>
            <EmptyState
              icon={<Truck />}
              title="Fornecedor não encontrado"
              description="Ele pode ter sido removido, ou o nome mudou no cadastro dos produtos."
              action={
                <Button variant="secondary" onClick={() => router.push("/fornecedores")}>
                  Voltar para a lista
                </Button>
              }
            />
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={supplier?.name ?? "Fornecedor"}
        description={
          supplier?.tradeName ? supplier.tradeName : supplier ? "Fornecedor do bar" : undefined
        }
        actions={
          <>
            <Button variant="ghost" onClick={() => router.push("/fornecedores")}>
              <ArrowLeft />
              Voltar
            </Button>
            <Button
              variant="secondary"
              onClick={() => setReportOpen(true)}
              disabled={!supplier || detail.isLoading}
            >
              <Printer />
              Relatório PDF
            </Button>
            {canEdit ? (
              <Button variant="secondary" onClick={() => setFormOpen(true)} disabled={!supplier}>
                <Pencil />
                Editar
              </Button>
            ) : null}
          </>
        }
      />

      {detail.mode === "derived" ? <DerivedModeNotice /> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total comprado"
          value={formatCurrency(stats?.totalPurchased ?? 0)}
          icon={<ShoppingBag />}
          loading={detail.isLoading}
        />
        <MetricCard
          label="Pedidos"
          value={formatInteger(stats?.purchaseCount ?? 0)}
          icon={<Receipt />}
          hint={
            stats?.firstPurchaseAt ? `Primeira em ${formatDate(stats.firstPurchaseAt)}` : undefined
          }
          loading={detail.isLoading}
        />
        <MetricCard
          label="Valor médio"
          value={formatCurrency(stats?.averagePurchase ?? 0)}
          loading={detail.isLoading}
        />
        <MetricCard
          label="Última compra"
          value={stats?.lastPurchaseAt ? formatDate(stats.lastPurchaseAt) : "—"}
          hint={
            stats && stats.lastPurchaseAmount > 0
              ? formatCurrency(stats.lastPurchaseAmount)
              : undefined
          }
          loading={detail.isLoading}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_2fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Dados cadastrais</CardTitle>
              {supplier ? <ActiveBadge isActive={supplier.isActive} /> : null}
            </CardHeader>
            <CardContent>
              {detail.isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-4" />
                  ))}
                </div>
              ) : (
                <dl className="space-y-3 text-sm">
                  <Line
                    icon={<Building2 />}
                    label="CNPJ / CPF"
                    value={displayOrDash(formatDocument(supplier?.document))}
                    mono
                  />
                  <Line
                    icon={<Phone />}
                    label="Telefone"
                    value={displayOrDash(formatPhone(supplier?.phone))}
                  />
                  <Line
                    icon={<MessageCircle />}
                    label="WhatsApp"
                    value={displayOrDash(formatPhone(supplier?.whatsapp))}
                  />
                  <Line
                    icon={<Mail />}
                    label="E-mail"
                    value={displayOrDash(supplier?.email)}
                    truncate
                  />
                  <Line
                    icon={<MapPin />}
                    label="Endereço"
                    value={displayOrDash(supplier?.address)}
                  />
                  <Line
                    icon={<Package />}
                    label="Produtos cadastrados"
                    value={formatInteger(stats?.productCount ?? supplier?.productCount ?? 0)}
                  />

                  {supplier?.notes ? (
                    <div className="border-t border-border pt-3">
                      <dt className="text-xs text-text-muted">Observações</dt>
                      <dd className="mt-1 whitespace-pre-line text-text-secondary">
                        {supplier.notes}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Mais comprados</CardTitle>
            </CardHeader>
            <CardContent>
              {(stats?.topProducts ?? []).length === 0 ? (
                <p className="text-sm text-text-muted">
                  Nenhuma entrada de estoque registrada para este fornecedor ainda.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {(stats?.topProducts ?? []).slice(0, 6).map((product) => (
                    <li key={product.productId} className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm text-text-primary">{product.productName}</p>
                        {product.lastPurchaseAt ? (
                          <p className="text-[11px] text-text-muted">
                            última em {formatDate(product.lastPurchaseAt)}
                          </p>
                        ) : null}
                      </div>
                      <span className="tabular shrink-0 text-xs text-text-secondary">
                        {formatQuantity(product.quantity)}× · {formatCurrency(product.total)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Histórico de compras</CardTitle>
            <span className="text-xs text-text-muted">
              {formatInteger(purchases.length)} recebimento(s)
            </span>
          </CardHeader>
          <CardContent className="space-y-3">
            {detail.isLoading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-24 rounded" />
              ))
            ) : purchases.length === 0 ? (
              <EmptyState
                icon={<Receipt />}
                title="Sem compras registradas"
                description="As entradas de estoque lançadas para os produtos deste fornecedor aparecem aqui, agrupadas por dia."
                compact
              />
            ) : (
              purchases.map((purchase) => (
                <div key={purchase.id} className="rounded border border-border p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <p className="tabular text-sm font-medium text-text-primary">
                        {formatDateTime(purchase.date)}
                      </p>
                      <p className="truncate text-xs text-text-muted">
                        {formatQuantity(purchase.itemCount)} item(ns)
                        {purchase.userName ? ` · lançado por ${purchase.userName}` : ""}
                        {purchase.reason ? ` · ${purchase.reason}` : ""}
                      </p>
                    </div>
                    <span className="tabular whitespace-nowrap text-lg font-semibold text-text-primary">
                      {formatCurrency(purchase.total)}
                    </span>
                  </div>

                  <ul className="mt-2 space-y-1 border-t border-border/60 pt-2">
                    {purchase.items.map((item) => (
                      <li
                        key={`${purchase.id}-${item.productId}`}
                        className="flex items-baseline justify-between gap-3 text-xs"
                      >
                        <span className="min-w-0 flex-1 truncate text-text-secondary">
                          {item.productName}
                        </span>
                        <span className="tabular shrink-0 text-text-muted">
                          {formatQuantity(item.quantity)} × {formatCurrency(item.unitCost)}
                        </span>
                        <span className="tabular w-20 shrink-0 text-right text-text-primary">
                          {formatCurrency(item.total)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {canEdit ? (
        <SupplierForm open={formOpen} onOpenChange={setFormOpen} supplier={supplier} />
      ) : null}

      <SupplierReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        supplier={supplier}
        stats={stats}
        purchases={purchases}
        derived={detail.mode === "derived"}
      />
    </div>
  );
}

function Line({
  icon,
  label,
  value,
  mono,
  truncate,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
  truncate?: boolean;
}) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 shrink-0 text-text-muted [&_svg]:size-4" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-text-muted">{label}</dt>
        <dd
          className={`text-text-primary ${mono ? "tabular font-mono" : ""} ${
            truncate ? "truncate" : ""
          }`}
        >
          {value}
        </dd>
      </div>
    </div>
  );
}
