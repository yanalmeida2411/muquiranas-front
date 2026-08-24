"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { Building2, MoreHorizontal, Pencil, Plus, Power, Printer, Truck } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { SearchInput } from "@/components/common/SearchInput";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { ActiveBadge } from "@/components/common/StatusBadge";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { RequireCapability } from "@/components/auth/RequireCapability";
import { SupplierForm } from "@/components/suppliers/SupplierForm";
import { DerivedModeNotice } from "@/components/suppliers/DerivedModeNotice";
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
import { useDebounce } from "@/hooks/useDebounce";
import { useSupplierDirectory, useToggleSupplierStatus } from "@/hooks/useSuppliers";
import { formatCurrency, formatInteger } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { displayOrDash, formatDocument, formatPhone } from "@/lib/utils/masks";
import type { Supplier } from "@/types/supplier";

export default function FornecedoresPage() {
  return (
    <RequireCapability capability="suppliers.manage">
      <FornecedoresContent />
    </RequireCapability>
  );
}

function FornecedoresContent() {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState<"all" | "active" | "inactive">("all");
  const [page, setPage] = React.useState(1);
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Supplier | null>(null);
  const [toggling, setToggling] = React.useState<Supplier | null>(null);

  const debouncedSearch = useDebounce(search, 300);
  const toggleStatus = useToggleSupplierStatus();

  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status]);

  const directory = useSupplierDirectory({
    page,
    limit: 20,
    search: debouncedSearch || undefined,
    status: status === "all" ? undefined : status,
  });

  // Sem `/suppliers` no backend nao ha onde gravar cadastro: a tela vira uma
  // leitura do que o estoque ja sabe, e os controles de escrita somem em vez de
  // oferecerem uma acao que termina em 404.
  const canEdit = directory.mode === "registry";

  const columns = React.useMemo<ColumnDef<Supplier, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Fornecedor",
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-2">
            <Building2 className="h-4 w-4 shrink-0 text-text-muted" />
            <div className="min-w-0">
              <p className="truncate font-medium text-text-primary">{row.original.name}</p>
              {row.original.tradeName || row.original.document ? (
                <p className="truncate text-[11px] text-text-muted">
                  {row.original.tradeName || formatDocument(row.original.document)}
                </p>
              ) : null}
            </div>
          </div>
        ),
      },
      {
        id: "contact",
        header: "Contato",
        enableSorting: false,
        cell: ({ row }) => {
          const phone = row.original.whatsapp || row.original.phone;
          return (
            <div className="min-w-0">
              <p className="tabular whitespace-nowrap text-text-secondary">
                {displayOrDash(formatPhone(phone))}
              </p>
              {row.original.email ? (
                <p className="truncate text-[11px] text-text-muted">{row.original.email}</p>
              ) : null}
            </div>
          );
        },
      },
      {
        accessorKey: "lastPurchaseAt",
        header: "Última compra",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="tabular whitespace-nowrap text-text-secondary">
              {row.original.lastPurchaseAt ? formatDate(row.original.lastPurchaseAt) : "—"}
            </p>
            {row.original.lastPurchaseAmount > 0 ? (
              <p className="tabular text-[11px] text-text-muted">
                {formatCurrency(row.original.lastPurchaseAmount)}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: "totalPurchased",
        header: () => <span className="block text-right">Total comprado</span>,
        cell: ({ row }) => (
          <span className="tabular block whitespace-nowrap text-right font-medium text-text-primary">
            {formatCurrency(row.original.totalPurchased)}
          </span>
        ),
      },
      {
        accessorKey: "purchaseCount",
        header: () => <span className="block text-right">Pedidos</span>,
        cell: ({ row }) => (
          <span className="tabular block text-right text-text-secondary">
            {formatInteger(row.original.purchaseCount)}
          </span>
        ),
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
        cell: ({ row }) => (
          <div className="flex justify-end" onClick={(event) => event.stopPropagation()}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`Ações de ${row.original.name}`}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onSelect={() => router.push(`/fornecedores/${row.original.id}`)}>
                  <Truck />
                  Ver fornecedor
                </DropdownMenuItem>
                {/* O relatorio precisa do historico completo, que so a tela de
                    detalhe carrega — daqui o atalho leva ate ele. */}
                <DropdownMenuItem
                  onSelect={() => router.push(`/fornecedores/${row.original.id}?relatorio=1`)}
                >
                  <Printer />
                  Relatório PDF
                </DropdownMenuItem>
                {canEdit ? (
                  <>
                    <DropdownMenuItem
                      onSelect={() => {
                        setEditing(row.original);
                        setFormOpen(true);
                      }}
                    >
                      <Pencil />
                      Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setToggling(row.original)}>
                      <Power />
                      {row.original.isActive ? "Inativar" : "Reativar"}
                    </DropdownMenuItem>
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
      },
    ],
    [router, canEdit],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fornecedores"
        description="De quem o bar compra, quanto já comprou e o que costuma pedir."
        actions={
          canEdit ? (
            <Button
              variant="primary"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus />
              Novo fornecedor
            </Button>
          ) : null
        }
        toolbar={
          <>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar por nome, documento ou contato..."
              className="w-full sm:w-96"
            />
            <Select
              value={status}
              onValueChange={(value) => setStatus(value as "all" | "active" | "inactive")}
            >
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                <SelectItem value="active">Somente ativos</SelectItem>
                <SelectItem value="inactive">Somente inativos</SelectItem>
              </SelectContent>
            </Select>
          </>
        }
      />

      {directory.mode === "derived" ? <DerivedModeNotice /> : null}

      <Card className="overflow-hidden">
        {directory.isError ? (
          <QueryError error={directory.error} onRetry={directory.refetch} />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={directory.suppliers}
              isLoading={directory.isLoading}
              onRowClick={(supplier) => router.push(`/fornecedores/${supplier.id}`)}
              rowClassName={(supplier) => (supplier.isActive ? undefined : "opacity-60")}
              emptyState={
                <EmptyState
                  icon={<Truck />}
                  title={
                    debouncedSearch ? "Nenhum fornecedor encontrado" : "Nenhum fornecedor ainda"
                  }
                  description={
                    debouncedSearch
                      ? "Tente outro nome, documento ou telefone."
                      : "Preencha o campo Fornecedor no cadastro dos produtos — as compras aparecem aqui conforme as entradas de estoque forem lançadas."
                  }
                />
              }
            />
            <Pagination meta={directory.meta} onPageChange={setPage} itemLabel="fornecedores" />
          </>
        )}
      </Card>

      <SupplierForm open={formOpen} onOpenChange={setFormOpen} supplier={editing} />

      <ConfirmDialog
        open={Boolean(toggling)}
        onOpenChange={(open) => {
          if (!open) setToggling(null);
        }}
        title={toggling?.isActive ? "Inativar fornecedor?" : "Reativar fornecedor?"}
        description={
          toggling?.isActive
            ? `"${toggling.name}" sai da lista de fornecedores ativos. O histórico de compras é mantido.`
            : `"${toggling?.name}" volta para a lista de fornecedores ativos.`
        }
        confirmLabel={toggling?.isActive ? "Inativar" : "Reativar"}
        loading={toggleStatus.isPending}
        onConfirm={async () => {
          if (!toggling) return;
          await toggleStatus.mutateAsync({ id: toggling.id, isActive: !toggling.isActive });
          setToggling(null);
        }}
      />
    </div>
  );
}
