"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NotepadText, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Segmented } from "@/components/ui/segmented";
import { SearchInput } from "@/components/common/SearchInput";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { OpenTabDialog } from "@/components/tabs/OpenTabDialog";
import { TabsModulePending } from "@/components/tabs/ModulePending";
import { TabStatusBadge } from "@/components/common/StatusBadge";
import { useDebounce } from "@/hooks/useDebounce";
import { useTabs, useTabSummary } from "@/hooks/useTabs";
import { formatCurrency, formatInteger } from "@/lib/utils/currency";
import { formatElapsed, formatDateTime } from "@/lib/utils/date";
import { TAB_TYPE_LABELS } from "@/lib/utils/labels";
import type { TabStatus } from "@/types/tab";

export default function ComandasPage() {
  const router = useRouter();
  const [status, setStatus] = React.useState<TabStatus>("OPEN");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [openDialog, setOpenDialog] = React.useState(false);

  const debouncedSearch = useDebounce(search, 300);
  const summary = useTabSummary();

  React.useEffect(() => {
    setPage(1);
  }, [status, debouncedSearch]);

  const { data, isLoading, isError, error, refetch } = useTabs({
    page,
    limit: 24,
    status,
    search: debouncedSearch || undefined,
  });

  const tabs = data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Comandas"
        description="Contas abertas no salão. Os itens baixam o estoque no lançamento."
        actions={
          <Button variant="primary" onClick={() => setOpenDialog(true)}>
            <Plus />
            Abrir comanda
          </Button>
        }
        toolbar={
          <>
            <Segmented
              aria-label="Status da comanda"
              value={status}
              onChange={setStatus}
              options={[
                { value: "OPEN", label: "Abertas" },
                { value: "CLOSED", label: "Fechadas" },
                { value: "CANCELLED", label: "Canceladas" },
              ]}
            />
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Buscar por mesa, nome ou ficha..."
              className="w-full sm:w-72"
            />
          </>
        }
      />

      {isError ? (
        <TabsModulePending error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          {status === "OPEN" ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <MetricCard
                label="Comandas abertas"
                value={formatInteger(summary.data?.openCount ?? 0)}
                icon={<NotepadText />}
                loading={summary.isLoading}
              />
              <MetricCard
                label="Total em aberto"
                value={formatCurrency(summary.data?.openTotal ?? 0)}
                loading={summary.isLoading}
              />
              <MetricCard
                label="Aberta há mais tempo"
                value={
                  summary.data?.oldestOpenedAt ? formatElapsed(summary.data.oldestOpenedAt) : "—"
                }
                hint={
                  summary.data?.oldestOpenedAt
                    ? formatDateTime(summary.data.oldestOpenedAt)
                    : undefined
                }
                loading={summary.isLoading}
              />
            </div>
          ) : null}

          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-32 rounded-lg" />
              ))}
            </div>
          ) : tabs.length === 0 ? (
            <Card>
              <EmptyState
                icon={<NotepadText />}
                title={
                  status === "OPEN" ? "Nenhuma comanda aberta" : "Nenhuma comanda neste status"
                }
                description={
                  status === "OPEN"
                    ? "Abra uma comanda para lançar itens ao longo do atendimento."
                    : "Ajuste o filtro para ver outros resultados."
                }
                action={
                  status === "OPEN" ? (
                    <Button variant="primary" onClick={() => setOpenDialog(true)}>
                      <Plus />
                      Abrir comanda
                    </Button>
                  ) : null
                }
              />
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {tabs.map((tab) => (
                <Card
                  key={tab.id}
                  className="transition-colors hover:border-accent/40 hover:bg-surface-hover"
                >
                  <Link href={`/comandas/${tab.id}`} className="block">
                    <CardContent className="space-y-3 pt-5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-base font-semibold text-text-primary">
                            {tab.label}
                          </p>
                          <p className="font-mono text-[11px] text-text-muted">
                            #{String(tab.tabNumber).padStart(4, "0")}
                          </p>
                        </div>
                        <Badge variant="outline">{TAB_TYPE_LABELS[tab.type]}</Badge>
                      </div>

                      <div className="flex items-end justify-between gap-2">
                        <div className="text-xs text-text-secondary">
                          <p>
                            {tab.itemCount} {tab.itemCount === 1 ? "item" : "itens"}
                          </p>
                          <p className="text-text-muted">
                            {tab.status === "OPEN"
                              ? `aberta há ${formatElapsed(tab.openedAt)}`
                              : formatDateTime(tab.closedAt ?? tab.cancelledAt)}
                          </p>
                        </div>

                        <div className="text-right">
                          {tab.status !== "OPEN" ? <TabStatusBadge status={tab.status} /> : null}
                          <p className="tabular mt-1 text-lg font-bold text-text-primary">
                            {formatCurrency(tab.total)}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Link>
                </Card>
              ))}
            </div>
          )}

          {data?.meta ? (
            <Card>
              <Pagination meta={data.meta} onPageChange={setPage} itemLabel="comandas" />
            </Card>
          ) : null}
        </>
      )}

      <OpenTabDialog
        open={openDialog}
        onOpenChange={setOpenDialog}
        onOpened={(tab) => router.push(`/comandas/${tab.id}`)}
      />
    </div>
  );
}
