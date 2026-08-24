"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { ColumnDef } from "@tanstack/react-table";
import { MoreHorizontal, Pencil, Plus, Power, Tag } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/ui/field";
import { DataTable } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { SearchInput } from "@/components/common/SearchInput";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { ActiveBadge } from "@/components/common/StatusBadge";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";
import { useDebounce } from "@/hooks/useDebounce";
import {
  useCategories,
  useCreateCategory,
  useToggleCategoryStatus,
  useUpdateCategory,
} from "@/hooks/useCategories";
import { formatInteger } from "@/lib/utils/currency";
import { ApiError } from "@/lib/api/errors";
import type { Category } from "@/types/category";

const categorySchema = z.object({
  name: z.string().trim().min(2, "Nome deve ter ao menos 2 caracteres").max(60, "Nome muito longo"),
  description: z.string().trim().max(200, "Descrição muito longa").optional().or(z.literal("")),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

function CategoryDialog({
  open,
  onOpenChange,
  category,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
}) {
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", description: "" },
  });

  React.useEffect(() => {
    if (open) {
      reset({ name: category?.name ?? "", description: category?.description ?? "" });
    }
  }, [open, category, reset]);

  async function onSubmit(values: CategoryFormValues) {
    const payload = { name: values.name, description: values.description || "" };
    try {
      if (category) {
        await updateCategory.mutateAsync({ id: category.id, payload });
      } else {
        await createCategory.mutateAsync(payload);
      }
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiError) {
        const fields = error.fieldErrors();
        if (fields.name) setError("name", { type: "server", message: fields.name });
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{category ? "Editar categoria" : "Nova categoria"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogBody className="space-y-4">
            <Field label="Nome" htmlFor="category-name" required error={errors.name?.message}>
              <Input
                id="category-name"
                autoFocus
                placeholder="Cervejas"
                invalid={Boolean(errors.name)}
                {...register("name")}
              />
            </Field>

            <Field
              label="Descrição"
              htmlFor="category-description"
              error={errors.description?.message}
            >
              <Textarea id="category-description" {...register("description")} />
            </Field>
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={isSubmitting}>
              {category ? "Salvar" : "Criar categoria"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function CategoriasPage() {
  const { can } = useAuth();
  // Escrita e restrita ao ADMIN no backend; esconder o controle evita que o
  // vendedor descubra isso por um 403.
  const canManage = can("categories.manage");

  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Category | null>(null);
  const [toggling, setToggling] = React.useState<Category | null>(null);

  const debouncedSearch = useDebounce(search, 300);
  const toggleStatus = useToggleCategoryStatus();

  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const { data, isLoading, isError, error, refetch } = useCategories({
    page,
    limit: 20,
    search: debouncedSearch || undefined,
  });

  const columns = React.useMemo<ColumnDef<Category, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Categoria",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate font-medium text-text-primary">{row.original.name}</p>
            {row.original.description ? (
              <p className="truncate text-xs text-text-muted">{row.original.description}</p>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: "productCount",
        header: "Produtos",
        cell: ({ row }) => (
          <Badge variant={row.original.productCount ? "accent" : "neutral"}>
            {formatInteger(row.original.productCount ?? 0)}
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
                      setDialogOpen(true);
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categorias"
        description="Como o catálogo é organizado no PDV e nos relatórios."
        actions={
          canManage ? (
            <Button
              variant="primary"
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <Plus />
              Nova categoria
            </Button>
          ) : null
        }
        toolbar={
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Buscar categoria..."
            className="w-full sm:w-80"
          />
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
              skeletonRows={5}
              rowClassName={(category) => (category.isActive ? undefined : "opacity-60")}
              emptyState={
                <EmptyState
                  icon={<Tag />}
                  title="Nenhuma categoria cadastrada"
                  description="Agrupe os produtos para facilitar a busca e os relatórios."
                />
              }
            />
            <Pagination meta={data?.meta} onPageChange={setPage} itemLabel="categorias" />
          </>
        )}
      </Card>

      <CategoryDialog open={dialogOpen} onOpenChange={setDialogOpen} category={editing} />

      <ConfirmDialog
        open={toggling !== null}
        onOpenChange={(open) => !open && setToggling(null)}
        title={toggling?.isActive ? "Desativar categoria?" : "Ativar categoria?"}
        description={
          toggling?.isActive
            ? "Categorias com produtos ativos vinculados não podem ser desativadas."
            : `"${toggling?.name}" volta a ficar disponível.`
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
