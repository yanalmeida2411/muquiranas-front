"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { MoreHorizontal, Pencil, Plus, UserRound, Users, X } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { SearchInput } from "@/components/common/SearchInput";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { ActiveBadge } from "@/components/common/StatusBadge";
import { CustomerForm } from "@/components/customers/CustomerForm";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Hint } from "@/components/ui/tooltip";
import { useCustomers } from "@/hooks/useCustomers";
import { useDebounce } from "@/hooks/useDebounce";
import { displayOrDash, formatPhone } from "@/lib/utils/masks";
import { formatCurrency, formatInteger } from "@/lib/utils/currency";
import { SEGMENT_LABELS, SEGMENT_VARIANT } from "@/lib/utils/analytics";
import type { Customer } from "@/types/customer";
import type { CustomerSegment } from "@/types/analytics";

export default function ClientesPage() {
  return (
    <React.Suspense fallback={null}>
      <ClientesContent />
    </React.Suspense>
  );
}

/**
 * `?segment=VIP` vem dos cards de perfil em /analytics.
 *
 * `GET /customers` nao filtra por perfil (o segmento e calculado no retorno,
 * nao e coluna), entao o recorte e feito aqui, sobre uma pagina maior. A tela
 * diz isso em vez de fingir uma busca completa — inventar um filtro que o
 * servidor nao faz seria mentir sobre o tamanho da carteira.
 */
function ClientesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawSegment = (searchParams.get("segment") ?? "").toUpperCase();
  const segment = (rawSegment in SEGMENT_LABELS ? rawSegment : null) as CustomerSegment | null;
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Customer | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const { data, isLoading, isError, error, refetch } = useCustomers({
    page: segment ? 1 : page,
    limit: segment ? 100 : 20,
    search: debouncedSearch || undefined,
  });

  const rows = React.useMemo(() => {
    const list = data?.data ?? [];
    return segment ? list.filter((customer) => customer.segment === segment) : list;
  }, [data?.data, segment]);

  const columns = React.useMemo<ColumnDef<Customer, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Cliente",
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-2">
            <UserRound className="h-4 w-4 shrink-0 text-text-muted" />
            <span className="truncate font-medium text-text-primary">{row.original.name}</span>
          </div>
        ),
      },
      {
        accessorKey: "phone",
        header: "Telefone",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap">
            {displayOrDash(formatPhone(row.original.phone))}
          </span>
        ),
      },
      {
        id: "segment",
        header: "Perfil",
        enableSorting: false,
        cell: ({ row }) => {
          const { segment, segmentLabel, segmentReason } = row.original;
          // O motivo vai no tooltip: uma etiqueta que nao se explica vira
          // decoracao, e o operador nao sabe o que fazer com ela.
          return (
            <Hint label={segmentReason}>
              <Badge variant={SEGMENT_VARIANT[segment] ?? "neutral"}>{segmentLabel}</Badge>
            </Hint>
          );
        },
      },
      {
        accessorKey: "totalSpent",
        header: "Gasto",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap font-medium text-text-primary">
            {formatCurrency(row.original.totalSpent)}
          </span>
        ),
      },
      {
        accessorKey: "loyaltyPoints",
        header: "Pontos",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap text-text-secondary">
            {row.original.loyaltyPoints > 0 ? (
              formatInteger(row.original.loyaltyPoints)
            ) : (
              <span className="text-text-muted">—</span>
            )}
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
                <DropdownMenuItem onSelect={() => router.push(`/clientes/${row.original.id}`)}>
                  <UserRound />
                  Ver perfil
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    setEditing(row.original);
                    setFormOpen(true);
                  }}
                >
                  <Pencil />
                  Editar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
      },
    ],
    [router],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clientes"
        description="Quem compra no bar, quanto gasta e os pontos do Clube."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus />
            Novo cliente
          </Button>
        }
        toolbar={
          <>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar por nome, telefone ou e-mail..."
              className="w-full sm:w-96"
            />
            {segment ? (
              <button
                type="button"
                onClick={() => router.replace("/clientes")}
                className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-subtle/50 px-3 py-1 text-xs text-text-primary transition-colors hover:bg-accent-subtle"
              >
                Perfil: {SEGMENT_LABELS[segment]}
                <X className="h-3 w-3" />
              </button>
            ) : null}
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
              data={rows}
              isLoading={isLoading}
              onRowClick={(customer) => router.push(`/clientes/${customer.id}`)}
              emptyState={
                <EmptyState
                  icon={<Users />}
                  title={
                    segment
                      ? `Nenhum cliente ${SEGMENT_LABELS[segment]} nesta amostra`
                      : debouncedSearch
                        ? "Nenhum cliente encontrado"
                        : "Nenhum cliente cadastrado"
                  }
                  description={
                    segment
                      ? "O recorte por perfil é feito sobre os primeiros 100 clientes da listagem."
                      : debouncedSearch
                        ? "Tente outro nome, telefone ou e-mail."
                        : "Vendas sem cliente continuam funcionando — o cadastro é opcional."
                  }
                />
              }
            />
            {segment ? null : (
              <Pagination meta={data?.meta} onPageChange={setPage} itemLabel="clientes" />
            )}
          </>
        )}
      </Card>

      <CustomerForm open={formOpen} onOpenChange={setFormOpen} customer={editing} />
    </div>
  );
}
