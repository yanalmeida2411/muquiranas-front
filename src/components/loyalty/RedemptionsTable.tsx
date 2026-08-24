"use client";

import * as React from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Check, Gift, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useCancelRedemption, useDeliverRedemption, useRedemptions } from "@/hooks/useLoyalty";
import { formatDateTime } from "@/lib/utils/date";
import { REDEMPTION_STATUS_LABELS, formatPointsShort } from "@/lib/utils/loyalty";
import type { Redemption, RedemptionStatus } from "@/types/loyalty";

const STATUS_VARIANT: Record<RedemptionStatus, "warning" | "success" | "danger"> = {
  PENDING: "warning",
  DELIVERED: "success",
  CANCELLED: "danger",
};

export function RedemptionsTable() {
  const [page, setPage] = React.useState(1);
  const [cancelling, setCancelling] = React.useState<Redemption | null>(null);

  const { data, isLoading, isError, error, refetch } = useRedemptions({ page, limit: 20 });
  const deliver = useDeliverRedemption();
  const cancel = useCancelRedemption();

  const columns = React.useMemo<ColumnDef<Redemption, unknown>[]>(
    () => [
      {
        accessorKey: "createdAt",
        header: "Quando",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap text-text-secondary">
            {formatDateTime(row.original.createdAt)}
          </span>
        ),
      },
      {
        accessorKey: "customer",
        header: "Cliente",
        enableSorting: false,
        cell: ({ row }) =>
          row.original.customer ? (
            <Link
              href={`/clientes/${row.original.customerId}`}
              className="font-medium text-text-primary hover:underline"
            >
              {row.original.customer.name}
            </Link>
          ) : (
            <span className="text-text-muted">—</span>
          ),
      },
      {
        accessorKey: "rewardName",
        header: "Recompensa",
        cell: ({ row }) => (
          <span className="block max-w-[220px] truncate text-text-secondary">
            {row.original.rewardName}
          </span>
        ),
      },
      {
        accessorKey: "pointsSpent",
        header: () => <span className="block text-right">Pontos</span>,
        cell: ({ row }) => (
          <span className="tabular block text-right text-text-secondary">
            {formatPointsShort(row.original.pointsSpent)}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        enableSorting: false,
        cell: ({ row }) => (
          <Badge variant={STATUS_VARIANT[row.original.status]}>
            {REDEMPTION_STATUS_LABELS[row.original.status]}
          </Badge>
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) =>
          // Só resgate pendente tem ação: entregue e cancelado são finais.
          row.original.status !== "PENDING" ? null : (
            <div className="flex justify-end gap-1">
              <Button
                variant="ghost"
                size="sm"
                loading={deliver.isPending}
                onClick={() => deliver.mutate(row.original.id)}
              >
                <Check />
                Entregue
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Cancelar resgate"
                onClick={() => setCancelling(row.original)}
              >
                <X />
              </Button>
            </div>
          ),
      },
    ],
    [deliver],
  );

  if (isError) {
    return (
      <Card>
        <QueryError error={error} onRetry={() => void refetch()} />
      </Card>
    );
  }

  return (
    <>
      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          data={data?.data ?? []}
          isLoading={isLoading}
          emptyState={
            <EmptyState
              icon={<Gift />}
              title="Nenhum resgate ainda"
              description="Os resgates aparecem aqui assim que um cliente trocar pontos por uma recompensa."
            />
          }
        />
        <Pagination meta={data?.meta} onPageChange={setPage} itemLabel="resgates" />
      </Card>

      <ConfirmDialog
        open={Boolean(cancelling)}
        onOpenChange={(open) => !open && setCancelling(null)}
        title="Cancelar resgate?"
        description={
          cancelling
            ? `${formatPointsShort(cancelling.pointsSpent)} voltam para o saldo de ${cancelling.customer?.name ?? "o cliente"}.`
            : ""
        }
        confirmLabel="Cancelar resgate"
        cancelLabel="Voltar"
        requireReason
        reasonLabel="Motivo"
        reasonPlaceholder="Ex: cliente desistiu, recompensa indisponível..."
        loading={cancel.isPending}
        onConfirm={async (reason) => {
          if (!cancelling || !reason) return;
          await cancel.mutateAsync({ id: cancelling.id, reason }).catch(() => undefined);
          setCancelling(null);
        }}
      />
    </>
  );
}
