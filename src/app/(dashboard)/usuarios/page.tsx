"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  MoreHorizontal,
  Pencil,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  UserMinus,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { SearchInput } from "@/components/common/SearchInput";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { ActiveBadge } from "@/components/common/StatusBadge";
import { RequireCapability } from "@/components/auth/RequireCapability";
import { UserForm } from "@/components/users/UserForm";
import { UserPermissionsDialog } from "@/components/users/UserPermissionsDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";
import { useDeactivateUser, useUsers } from "@/hooks/useUsers";
import { useDebounce } from "@/hooks/useDebounce";
import { formatDate } from "@/lib/utils/date";
import { roleLabel } from "@/lib/utils/labels";
import { overrideCount } from "@/lib/permissions";
import type { User } from "@/types/user";

export default function UsuariosPage() {
  return (
    <RequireCapability capability="users.manage">
      <UsuariosContent />
    </RequireCapability>
  );
}

function UsuariosContent() {
  const { user: currentUser } = useAuth();
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<User | null>(null);
  const [permissionsFor, setPermissionsFor] = React.useState<User | null>(null);
  const [deactivating, setDeactivating] = React.useState<User | null>(null);

  const debouncedSearch = useDebounce(search, 300);
  const deactivate = useDeactivateUser();

  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const { data, isLoading, isError, error, refetch } = useUsers({
    page,
    limit: 20,
    search: debouncedSearch || undefined,
  });

  const columns = React.useMemo<ColumnDef<User, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Usuário",
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate font-medium text-text-primary">{row.original.name}</span>
            {row.original.id === currentUser?.id ? <Badge variant="neutral">você</Badge> : null}
          </div>
        ),
      },
      {
        accessorKey: "email",
        header: "E-mail",
        cell: ({ row }) => (
          <span className="block max-w-[260px] truncate">{row.original.email}</span>
        ),
      },
      {
        accessorKey: "role",
        header: "Perfil",
        cell: ({ row }) => (
          <Badge variant={row.original.role === "ADMIN" ? "accent" : "neutral"}>
            {roleLabel(row.original.role)}
          </Badge>
        ),
      },
      {
        id: "status",
        header: "Status",
        enableSorting: false,
        cell: ({ row }) => <ActiveBadge isActive={row.original.isActive} />,
      },
      {
        id: "permissions",
        header: "Permissões",
        enableSorting: false,
        cell: ({ row }) => {
          const adjustments = overrideCount(row.original);
          return (
            <button
              type="button"
              onClick={() => setPermissionsFor(row.original)}
              className="rounded text-left"
            >
              {adjustments === 0 ? (
                <span className="text-text-muted">Padrão do cargo</span>
              ) : (
                <Badge variant="accent">
                  {adjustments} ajuste{adjustments > 1 ? "s" : ""}
                </Badge>
              )}
            </button>
          );
        },
      },
      {
        accessorKey: "createdAt",
        header: "Criado em",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap text-text-secondary">
            {formatDate(row.original.createdAt)}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        size: 48,
        cell: ({ row }) => {
          const isSelf = row.original.id === currentUser?.id;
          return (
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
                  <DropdownMenuItem onSelect={() => setPermissionsFor(row.original)}>
                    <SlidersHorizontal />
                    Permissões
                  </DropdownMenuItem>
                  {/* Desativar a si mesmo derrubaria a propria sessao no ato. */}
                  {row.original.isActive && !isSelf ? (
                    <DropdownMenuItem destructive onSelect={() => setDeactivating(row.original)}>
                      <UserMinus />
                      Desativar
                    </DropdownMenuItem>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [currentUser?.id],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Usuários"
        description="Quem opera o sistema e o que cada perfil pode fazer."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus />
            Novo usuário
          </Button>
        }
        toolbar={
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Buscar por nome ou e-mail..."
            className="w-full sm:w-80"
          />
        }
      />

      <Card className="border-accent/20 bg-accent-subtle/60 p-4">
        <div className="flex gap-3">
          <ShieldCheck className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
          <div className="space-y-1 text-sm">
            <p className="font-medium text-text-primary">
              Cargo define o padrão, permissão ajusta a pessoa
            </p>
            <p className="text-text-secondary">
              <strong className="text-text-primary">Administrador</strong> tem acesso total:
              financeiro, analytics, caixa, fornecedores e configurações.{" "}
              <strong className="text-text-primary">Vendedor</strong> opera PDV, comandas, clientes
              e o próprio caixa. Em <strong className="text-text-primary">Permissões</strong> você
              libera ou bloqueia acesso para uma pessoa específica sem mudar o cargo dela — por
              exemplo, deixar um vendedor ver Analytics sem abrir o financeiro para ele.
            </p>
            <p className="text-xs text-text-muted">
              Esconder um botão é conveniência de tela. Quem barra de verdade é o servidor, que
              recusa a operação com 403 mesmo para quem descobrir o endereço do endpoint.
            </p>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {isError ? (
          <QueryError error={error} onRetry={() => void refetch()} />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={data?.data ?? []}
              isLoading={isLoading}
              rowClassName={(user) => (user.isActive ? undefined : "opacity-60")}
              emptyState={
                <EmptyState
                  icon={<Users />}
                  title={
                    debouncedSearch ? "Nenhum usuário encontrado" : "Nenhum usuário cadastrado"
                  }
                  description={
                    debouncedSearch
                      ? "Tente outro nome ou e-mail."
                      : "Crie um usuário para cada pessoa que opera o bar — assim a auditoria sabe quem fez o quê."
                  }
                />
              }
            />
            <Pagination meta={data?.meta} onPageChange={setPage} itemLabel="usuários" />
          </>
        )}
      </Card>

      <UserForm open={formOpen} onOpenChange={setFormOpen} user={editing} />

      <UserPermissionsDialog
        open={Boolean(permissionsFor)}
        onOpenChange={(open) => !open && setPermissionsFor(null)}
        user={permissionsFor}
      />

      <ConfirmDialog
        open={Boolean(deactivating)}
        onOpenChange={(open) => !open && setDeactivating(null)}
        title={`Desativar ${deactivating?.name}?`}
        description="A pessoa perde o acesso imediatamente. As vendas e movimentações que ela registrou continuam no histórico."
        confirmLabel="Desativar"
        loading={deactivate.isPending}
        onConfirm={async () => {
          if (!deactivating) return;
          try {
            await deactivate.mutateAsync(deactivating.id);
            setDeactivating(null);
          } catch {
            // Toast ja exibido pelo hook.
          }
        }}
      />
    </div>
  );
}
