"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { MoreHorizontal, Package, Pencil, Plus, Power } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { SearchInput } from "@/components/common/SearchInput";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { ActiveBadge, StockStatusBadge } from "@/components/common/StatusBadge";
import { ProductForm } from "@/components/products/ProductForm";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useDebounce } from "@/hooks/useDebounce";
import { useProduct, useProducts, useToggleProductStatus } from "@/hooks/useProducts";
import { useCategoryOptions } from "@/hooks/useCategories";
import { formatCurrency, formatPercent, formatQuantity } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { stockStatusOf } from "@/lib/utils/product";
import { cn } from "@/lib/utils/cn";
import type { Product, ProductListParams } from "@/types/product";
import type { ProductStatus } from "@/types/common";

/**
 * `?produto=<id>` abre o cadastro daquele produto.
 *
 * Produto nao tem tela de detalhe neste front — e uma listagem com dialogo de
 * edicao. Os insights do backend apontam para "/produtos/:id"; em vez de
 * inventar uma rota nova, a listagem passou a aceitar o id como parametro e
 * abrir o produto certo. Ver lib/utils/insights.ts.
 */
export default function ProdutosPage() {
  return (
    <React.Suspense fallback={null}>
      <ProdutosContent />
    </React.Suspense>
  );
}

function ProdutosContent() {
  const { can } = useAuth();
  // Escrita e restrita ao ADMIN no backend; esconder o controle evita que o
  // vendedor descubra isso por um 403.
  const canManage = can("products.manage");

  const [search, setSearch] = React.useState("");
  const [categoryId, setCategoryId] = React.useState<string>("all");
  const [status, setStatus] = React.useState<ProductStatus | "all">("all");
  const [page, setPage] = React.useState(1);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Product | null>(null);
  const [toggling, setToggling] = React.useState<Product | null>(null);

  const debouncedSearch = useDebounce(search, 300);
  const { data: categories } = useCategoryOptions();
  const toggleStatus = useToggleProductStatus();

  const searchParams = useSearchParams();

  /**
   * `?search=<sku>` chega dos rankings e alertas ("Top produtos", "Produtos
   * esquecidos", "Alertas de estoque"), que linkam para o SKU. O campo de busca
   * nascia vazio e o clique parecia nao ter efeito.
   */
  const initialSearch = searchParams.get("search") ?? searchParams.get("busca") ?? "";
  const appliedInitialSearch = React.useRef(false);

  React.useEffect(() => {
    if (appliedInitialSearch.current || !initialSearch) return;
    appliedInitialSearch.current = true;
    setSearch(initialSearch);
  }, [initialSearch]);

  const focusId = searchParams.get("produto");
  const focused = useProduct(focusId);
  // Guarda o id ja tratado: sem isso, fechar o dialogo o reabriria no proximo
  // render, porque o parametro continua na URL.
  const handledFocus = React.useRef<string | null>(null);

  React.useEffect(() => {
    const product = focused.data;
    if (!product || handledFocus.current === product.id) return;
    handledFocus.current = product.id;

    if (canManage) {
      setEditing(product);
      setFormOpen(true);
      return;
    }
    // Sem permissao de escrita, o destino honesto e a linha do produto na
    // listagem — abrir um formulario que ele nao pode salvar seria pior.
    setSearch(product.name);
  }, [focused.data, canManage]);

  // Qualquer mudanca de filtro volta para a primeira pagina.
  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch, categoryId, status]);

  const params: ProductListParams = {
    page,
    limit: 20,
    search: debouncedSearch || undefined,
    categoryId: categoryId === "all" ? undefined : categoryId,
    status: status === "all" ? undefined : status,
  };

  const { data, isLoading, isError, error, refetch } = useProducts(params);

  const columns = React.useMemo<ColumnDef<Product, unknown>[]>(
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
        accessorKey: "costPrice",
        header: "Custo",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap">
            {formatCurrency(row.original.costPrice)}
          </span>
        ),
      },
      {
        accessorKey: "salePrice",
        header: "Venda",
        cell: ({ row }) => (
          <div className="whitespace-nowrap">
            <span className="tabular font-medium text-text-primary">
              {formatCurrency(row.original.salePrice)}
            </span>
            <span
              className={cn(
                "tabular ml-2 text-xs",
                row.original.profitMargin < 0 ? "text-danger" : "text-text-muted",
              )}
            >
              {formatPercent(row.original.profitMargin)}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "stockQuantity",
        header: "Estoque",
        cell: ({ row }) => (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="tabular text-text-primary">
              {formatQuantity(row.original.stockQuantity)}
            </span>
            <StockStatusBadge status={stockStatusOf(row.original)} />
          </div>
        ),
      },
      {
        id: "expiry",
        header: "Validade",
        enableSorting: false,
        cell: ({ row }) => {
          const product = row.original;
          if (!product.tracksExpiry || !product.expiryDate) {
            return <span className="text-text-muted">—</span>;
          }
          return (
            <span className={cn("tabular whitespace-nowrap", product.isExpired && "text-danger")}>
              {formatDate(product.expiryDate)}
            </span>
          );
        },
      },
      {
        id: "status",
        header: "Status",
        enableSorting: false,
        cell: ({ row }) => <ActiveBadge isActive={row.original.isActive} />,
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        size: 48,
        cell: ({ row }) =>
          !canManage ? null : (
            <div className="flex justify-end">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Ações de ${row.original.name}`}
                  >
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem
                    onSelect={() => {
                      setEditing(row.original);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil />
                    Editar
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    destructive={row.original.isActive}
                    onSelect={() => setToggling(row.original)}
                  >
                    <Power />
                    {row.original.isActive ? "Desativar" : "Ativar"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ),
      },
    ],
    [canManage],
  );

  const hasFilters = Boolean(debouncedSearch) || categoryId !== "all" || status !== "all";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Produtos"
        description="Catálogo do bar, preços e controle de validade."
        actions={
          canManage ? (
            <Button
              variant="primary"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus />
              Novo produto
            </Button>
          ) : null
        }
        toolbar={
          <>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar por nome, SKU ou código de barras..."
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

            <Select
              value={status}
              onValueChange={(value) => setStatus(value as ProductStatus | "all")}
            >
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="active">Ativos</SelectItem>
                <SelectItem value="inactive">Inativos</SelectItem>
              </SelectContent>
            </Select>
          </>
        }
      />

      <Card className="overflow-hidden">
        {isError ? (
          <QueryError error={error} onRetry={() => void refetch()} />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={data?.data ?? []}
              isLoading={isLoading}
              rowClassName={(product) => (product.isActive ? undefined : "opacity-60")}
              emptyState={
                <EmptyState
                  icon={<Package />}
                  title={hasFilters ? "Nenhum produto encontrado" : "Nenhum produto cadastrado"}
                  description={
                    hasFilters
                      ? "Tente ajustar a busca ou os filtros."
                      : "Cadastre o primeiro item para começar a vender."
                  }
                  action={
                    hasFilters ? null : (
                      <Button
                        variant="primary"
                        onClick={() => {
                          setEditing(null);
                          setFormOpen(true);
                        }}
                      >
                        <Plus />
                        Novo produto
                      </Button>
                    )
                  }
                />
              }
            />
            <Pagination meta={data?.meta} onPageChange={setPage} itemLabel="produtos" />
          </>
        )}
      </Card>

      <ProductForm open={formOpen} onOpenChange={setFormOpen} product={editing} />

      <ConfirmDialog
        open={toggling !== null}
        onOpenChange={(open) => !open && setToggling(null)}
        title={toggling?.isActive ? "Desativar produto?" : "Ativar produto?"}
        description={
          toggling?.isActive
            ? `"${toggling?.name}" deixará de aparecer no PDV e não poderá ser vendido.`
            : `"${toggling?.name}" volta a ficar disponível para venda.`
        }
        confirmLabel={toggling?.isActive ? "Desativar" : "Ativar"}
        variant={toggling?.isActive ? "danger" : "primary"}
        loading={toggleStatus.isPending}
        onConfirm={async () => {
          if (!toggling) return;
          await toggleStatus.mutateAsync(toggling.id).catch(() => undefined);
          setToggling(null);
        }}
      />
    </div>
  );
}
