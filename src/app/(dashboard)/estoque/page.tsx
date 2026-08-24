"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  History,
  SlidersHorizontal,
  Warehouse,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { SearchInput } from "@/components/common/SearchInput";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { StockStatusBadge } from "@/components/common/StatusBadge";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { AdjustStockModal } from "@/components/inventory/AdjustStockModal";
import { StockAlerts } from "@/components/inventory/StockAlerts";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useDebounce } from "@/hooks/useDebounce";
import { useTabParam } from "@/hooks/useTabParam";
import { useCategoryOptions } from "@/hooks/useCategories";
import { useDashboardAlerts } from "@/hooks/useDashboard";
import { useGenerateReport } from "@/hooks/useReports";
import {
  useExpiredProducts,
  useExpiringProducts,
  useInventory,
  useLowStock,
  useOutOfStock,
  useStockMovements,
} from "@/hooks/useInventory";
import { formatCurrency, formatInteger, formatQuantity } from "@/lib/utils/currency";
import { formatDateTime } from "@/lib/utils/date";
import { MOVEMENT_TYPE_LABELS, isInboundMovement } from "@/lib/utils/labels";
import { stockStatusOf, stockValueOf } from "@/lib/utils/product";
import { cn } from "@/lib/utils/cn";
import type { Product } from "@/types/product";
import type { StockMovement, StockMovementType } from "@/types/inventory";

const STOCK_TABS = ["visao-geral", "movimentacoes", "alertas"] as const;

/**
 * A aba vem da URL: o banner de alertas do dashboard e os insights linkam
 * direto para "/estoque?tab=alertas". `filtro=` cobre os links antigos do
 * backend, que falavam de vencimento e estoque baixo pelo nome do filtro.
 */
export default function EstoquePage() {
  return (
    <React.Suspense fallback={<Card className="p-12" />}>
      <EstoqueContent />
    </React.Suspense>
  );
}

function EstoqueContent() {
  const [tab, setTab] = useTabParam("tab", "visao-geral", STOCK_TABS, {
    vencendo: "alertas",
    vencidos: "alertas",
    validade: "alertas",
    baixo: "alertas",
    "sem-estoque": "alertas",
    movimentacao: "movimentacoes",
    entradas: "movimentacoes",
  });

  const { can } = useAuth();
  // Escrita e restrita ao ADMIN no backend; esconder o controle evita que o
  // vendedor descubra isso por um 403.
  const canManage = can("inventory.adjust");

  const [search, setSearch] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const [movementType, setMovementType] = React.useState<StockMovementType | "all">("all");
  const [movementPage, setMovementPage] = React.useState(1);

  const [adjusting, setAdjusting] = React.useState<Product | null>(null);

  const debouncedSearch = useDebounce(search, 300);
  const { data: categories } = useCategoryOptions();
  const alerts = useDashboardAlerts();
  const generateReport = useGenerateReport();

  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch, categoryId]);

  React.useEffect(() => {
    setMovementPage(1);
  }, [movementType]);

  const inventory = useInventory({
    page,
    limit: 20,
    search: debouncedSearch || undefined,
    categoryId: categoryId === "all" ? undefined : categoryId,
  });

  const movements = useStockMovements({
    page: movementPage,
    limit: 20,
    type: movementType === "all" ? undefined : movementType,
  });

  // As listas de alerta so carregam quando a aba esta aberta.
  const alertsTabActive = tab === "alertas";
  const outOfStock = useOutOfStock({ limit: 50 }, alertsTabActive);
  const lowStock = useLowStock({ limit: 50 }, alertsTabActive);
  const expired = useExpiredProducts({ limit: 50 }, alertsTabActive);
  const expiring = useExpiringProducts(
    alerts.data?.expiryAlertDays ?? 30,
    { limit: 50 },
    alertsTabActive,
  );

  const inventoryColumns = React.useMemo<ColumnDef<Product, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Produto",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate font-medium text-text-primary">{row.original.name}</p>
            <p className="truncate font-mono text-[11px] text-text-muted">{row.original.sku}</p>
          </div>
        ),
      },
      {
        id: "category",
        header: "Categoria",
        enableSorting: false,
        cell: ({ row }) =>
          row.original.category ? (
            <Badge variant="outline">{row.original.category.name}</Badge>
          ) : (
            <span className="text-text-muted">—</span>
          ),
      },
      {
        accessorKey: "stockQuantity",
        header: "Atual",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap font-medium text-text-primary">
            {formatQuantity(row.original.stockQuantity)} {row.original.unit}
          </span>
        ),
      },
      {
        accessorKey: "minStock",
        header: "Mínimo",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap text-text-secondary">
            {formatQuantity(row.original.minStock)}
          </span>
        ),
      },
      {
        id: "stockValue",
        header: "Valor em estoque",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap">
            {formatCurrency(stockValueOf(row.original))}
          </span>
        ),
      },
      {
        id: "status",
        header: "Situação",
        enableSorting: false,
        cell: ({ row }) => <StockStatusBadge status={stockStatusOf(row.original)} />,
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        size: 48,
        cell: ({ row }) =>
          !canManage ? null : (
            <div className="flex justify-end">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Movimentar estoque de ${row.original.name}`}
                onClick={() => setAdjusting(row.original)}
              >
                <SlidersHorizontal />
              </Button>
            </div>
          ),
      },
    ],
    [canManage],
  );

  const movementColumns = React.useMemo<ColumnDef<StockMovement, unknown>[]>(
    () => [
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
        id: "product",
        header: "Produto",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate text-text-primary">
              {row.original.product?.name ?? row.original.productId}
            </p>
            {row.original.product ? (
              <p className="truncate font-mono text-[11px] text-text-muted">
                {row.original.product.sku}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        id: "type",
        header: "Tipo",
        enableSorting: false,
        cell: ({ row }) => {
          const inbound = isInboundMovement(row.original.type);
          return (
            <Badge variant={inbound ? "success" : "warning"}>
              {inbound ? <ArrowUpRight /> : <ArrowDownRight />}
              {MOVEMENT_TYPE_LABELS[row.original.type]}
            </Badge>
          );
        },
      },
      {
        accessorKey: "quantity",
        header: "Qtd.",
        cell: ({ row }) => {
          const inbound = isInboundMovement(row.original.type);
          return (
            <span
              className={cn(
                "tabular whitespace-nowrap font-medium",
                inbound ? "text-success" : "text-warning",
              )}
            >
              {inbound ? "+" : "−"}
              {formatQuantity(row.original.quantity)}
            </span>
          );
        },
      },
      {
        id: "balance",
        header: "Saldo",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap text-text-secondary">
            {formatQuantity(row.original.stockBefore)} → {formatQuantity(row.original.stockAfter)}
          </span>
        ),
      },
      {
        accessorKey: "reason",
        header: "Motivo",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="block max-w-[220px] truncate">{row.original.reason || "—"}</span>
        ),
      },
      {
        id: "user",
        header: "Operador",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs">{row.original.userName || "—"}</span>
        ),
      },
    ],
    [],
  );

  const totalStockValue = (inventory.data?.data ?? []).reduce(
    (sum, product) => sum + stockValueOf(product),
    0,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Estoque"
        description="Saldo atual, movimentações e alertas de reposição."
        actions={
          // O PDF vem de /reports/*, que o backend restringiu ao ADMIN.
          can("reports.generate") ? (
            <Button
              variant="secondary"
              loading={generateReport.isPending}
              onClick={() => generateReport.mutate({ key: "inventory" })}
            >
              {generateReport.isPending ? null : <Download />}
              Exportar PDF
            </Button>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Sem estoque"
          value={formatInteger(alerts.data?.outOfStockCount ?? 0)}
          accent={alerts.data?.outOfStockCount ? "danger" : "default"}
          loading={alerts.isLoading}
          hint="Bloqueados no PDV"
        />
        <MetricCard
          label="Estoque baixo"
          value={formatInteger(alerts.data?.lowStockCount ?? 0)}
          accent={alerts.data?.lowStockCount ? "warning" : "default"}
          loading={alerts.isLoading}
          hint="No mínimo ou abaixo"
        />
        <MetricCard
          label="Vencidos"
          value={formatInteger(alerts.data?.expiredCount ?? 0)}
          accent={alerts.data?.expiredCount ? "danger" : "default"}
          loading={alerts.isLoading}
          hint="Não podem ser vendidos"
        />
        <MetricCard
          label="Valor nesta página"
          value={formatCurrency(totalStockValue)}
          loading={inventory.isLoading}
          hint="Quantidade × preço de custo"
        />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="visao-geral">
            <Warehouse />
            Visão geral
          </TabsTrigger>
          <TabsTrigger value="movimentacoes">
            <History />
            Movimentações
          </TabsTrigger>
          <TabsTrigger value="alertas">
            Alertas
            {alerts.data && alerts.data.lowStockCount + alerts.data.outOfStockCount > 0 ? (
              <Badge variant="warning">
                {alerts.data.lowStockCount + alerts.data.outOfStockCount}
              </Badge>
            ) : null}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="visao-geral" className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar produto..."
              className="w-full sm:w-80"
            />
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="w-full sm:w-52">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                {(categories ?? []).map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Card className="overflow-hidden">
            {inventory.isError ? (
              <QueryError error={inventory.error} onRetry={() => void inventory.refetch()} />
            ) : (
              <>
                <DataTable
                  columns={inventoryColumns}
                  data={inventory.data?.data ?? []}
                  isLoading={inventory.isLoading}
                  emptyState={
                    <EmptyState
                      icon={<Warehouse />}
                      title="Nenhum produto encontrado"
                      description="Cadastre produtos para acompanhar o estoque."
                    />
                  }
                />
                <Pagination
                  meta={inventory.data?.meta}
                  onPageChange={setPage}
                  itemLabel="produtos"
                />
              </>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="movimentacoes" className="space-y-4">
          <Select
            value={movementType}
            onValueChange={(value) => setMovementType(value as StockMovementType | "all")}
          >
            <SelectTrigger className="w-full sm:w-56">
              <SelectValue placeholder="Tipo de movimentação" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os tipos</SelectItem>
              {(Object.keys(MOVEMENT_TYPE_LABELS) as StockMovementType[]).map((type) => (
                <SelectItem key={type} value={type}>
                  {MOVEMENT_TYPE_LABELS[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Card className="overflow-hidden">
            {movements.isError ? (
              <QueryError error={movements.error} onRetry={() => void movements.refetch()} />
            ) : (
              <>
                <DataTable
                  columns={movementColumns}
                  data={movements.data?.data ?? []}
                  isLoading={movements.isLoading}
                  emptyState={
                    <EmptyState
                      icon={<History />}
                      title="Nenhuma movimentação registrada"
                      description="Entradas, saídas e vendas aparecem aqui."
                    />
                  }
                />
                <Pagination
                  meta={movements.data?.meta}
                  onPageChange={setMovementPage}
                  itemLabel="movimentações"
                />
              </>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="alertas">
          <StockAlerts
            outOfStock={outOfStock.data?.data ?? []}
            lowStock={lowStock.data?.data ?? []}
            expired={expired.data?.data ?? []}
            expiring={expiring.data?.data ?? []}
            expiryAlertDays={alerts.data?.expiryAlertDays ?? 30}
            isLoading={outOfStock.isLoading || lowStock.isLoading}
          />
        </TabsContent>
      </Tabs>

      <AdjustStockModal
        open={adjusting !== null}
        onOpenChange={(open) => !open && setAdjusting(null)}
        product={adjusting}
      />
    </div>
  );
}
