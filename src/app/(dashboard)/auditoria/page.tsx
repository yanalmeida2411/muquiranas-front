"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ScrollText, X } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { DateRangePicker } from "@/components/common/DateRangePicker";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { RequireCapability } from "@/components/auth/RequireCapability";
import { useAuditLogs } from "@/hooks/useAudit";
import { usePeriodRange } from "@/hooks/usePeriodRange";
import { formatDateTime } from "@/lib/utils/date";
import {
  AUDIT_ENTITIES,
  KNOWN_AUDIT_ACTIONS,
  auditActionLabel,
  auditToneVariant,
} from "@/lib/utils/audit";
import type { AuditLog } from "@/types/audit";

/** Valor sentinela do Select: Radix não aceita SelectItem com value="". */
const ALL = "__all__";

export default function AuditoriaPage() {
  return (
    <RequireCapability capability="audit.view">
      <AuditoriaContent />
    </RequireCapability>
  );
}

function AuditoriaContent() {
  const [page, setPage] = React.useState(1);
  const [entity, setEntity] = React.useState<string>(ALL);
  const [action, setAction] = React.useState<string>(ALL);
  const { range, setRange, params } = usePeriodRange("last7");

  React.useEffect(() => {
    setPage(1);
  }, [entity, action, params.startDate, params.endDate]);

  const { data, isLoading, isError, error, refetch } = useAuditLogs({
    page,
    limit: 25,
    entity: entity === ALL ? undefined : entity,
    action: action === ALL ? undefined : action,
    ...params,
  });

  const hasFilters = entity !== ALL || action !== ALL;

  const columns = React.useMemo<ColumnDef<AuditLog, unknown>[]>(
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
        accessorKey: "userName",
        header: "Quem",
        cell: ({ row }) => (
          <span className="font-medium text-text-primary">
            {row.original.userName || "Sistema"}
          </span>
        ),
      },
      {
        accessorKey: "action",
        header: "Ação",
        cell: ({ row }) => (
          <Badge variant={auditToneVariant(row.original.action)}>
            {auditActionLabel(row.original.action)}
          </Badge>
        ),
      },
      {
        accessorKey: "description",
        header: "Detalhe",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="block max-w-[420px] truncate text-text-secondary">
            {row.original.description || "—"}
          </span>
        ),
      },
      {
        accessorKey: "ipAddress",
        header: "Origem",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap text-xs text-text-muted">
            {row.original.ipAddress || "—"}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Auditoria"
        description="Quem fez o quê e quando. Registros são imutáveis — nada aqui pode ser editado ou apagado."
        toolbar={
          <>
            <DateRangePicker value={range} onChange={setRange} />

            <Select value={entity} onValueChange={setEntity}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Área" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todas as áreas</SelectItem>
                {AUDIT_ENTITIES.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={action} onValueChange={setAction}>
              <SelectTrigger className="w-full sm:w-56">
                <SelectValue placeholder="Ação" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todas as ações</SelectItem>
                {KNOWN_AUDIT_ACTIONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {auditActionLabel(item)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasFilters ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEntity(ALL);
                  setAction(ALL);
                }}
              >
                <X />
                Limpar filtros
              </Button>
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
              data={data?.data ?? []}
              isLoading={isLoading}
              skeletonRows={10}
              emptyState={
                <EmptyState
                  icon={<ScrollText />}
                  title="Nenhum registro no período"
                  description={
                    hasFilters
                      ? "Nenhuma ação corresponde aos filtros escolhidos. Tente ampliar o período."
                      : "As operações do sistema aparecem aqui conforme acontecem."
                  }
                />
              }
            />
            <Pagination meta={data?.meta} onPageChange={setPage} itemLabel="registros" />
          </>
        )}
      </Card>
    </div>
  );
}
