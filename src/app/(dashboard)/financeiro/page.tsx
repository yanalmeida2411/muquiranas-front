"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Download,
  MoreHorizontal,
  Pencil,
  Plus,
  Receipt,
  Scale,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { RequireCapability } from "@/components/auth/RequireCapability";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { DateRangePicker } from "@/components/common/DateRangePicker";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { ExpenseForm } from "@/components/financial/ExpenseForm";
import { ExpensesByCategoryChart } from "@/components/financial/ExpensesByCategoryChart";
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
import { usePeriodRange } from "@/hooks/usePeriodRange";
import { useDeleteExpense, useExpenses } from "@/hooks/useExpenses";
import { useFinancialOverview } from "@/hooks/useDashboard";
import { useGenerateReport } from "@/hooks/useReports";
import { formatCurrency, formatPercent } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_LABELS } from "@/lib/utils/labels";
import { cn } from "@/lib/utils/cn";
import type { Expense, ExpenseCategory } from "@/types/expense";

export default function FinanceiroPage() {
  return (
    <RequireCapability capability="financial.view">
      <FinanceiroContent />
    </RequireCapability>
  );
}

function FinanceiroContent() {
  const { range, setRange, params } = usePeriodRange("month");

  const [category, setCategory] = React.useState<ExpenseCategory | "all">("all");
  const [page, setPage] = React.useState(1);
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Expense | null>(null);
  const [deleting, setDeleting] = React.useState<Expense | null>(null);

  const financial = useFinancialOverview(params);
  const deleteExpense = useDeleteExpense();
  const generateReport = useGenerateReport();

  React.useEffect(() => {
    setPage(1);
  }, [category, params.startDate, params.endDate]);

  const expenses = useExpenses({
    page,
    limit: 20,
    ...params,
    category: category === "all" ? undefined : category,
  });

  const columns = React.useMemo<ColumnDef<Expense, unknown>[]>(
    () => [
      {
        accessorKey: "date",
        header: "Data",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap">{formatDate(row.original.date)}</span>
        ),
      },
      {
        accessorKey: "description",
        header: "Descrição",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate text-text-primary">{row.original.description}</p>
            {row.original.notes ? (
              <p className="truncate text-xs text-text-muted">{row.original.notes}</p>
            ) : null}
          </div>
        ),
      },
      {
        id: "category",
        header: "Categoria",
        enableSorting: false,
        cell: ({ row }) => (
          <Badge variant="outline">{EXPENSE_CATEGORY_LABELS[row.original.category]}</Badge>
        ),
      },
      {
        accessorKey: "amount",
        header: "Valor",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap font-medium text-danger">
            {formatCurrency(row.original.amount)}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        size: 48,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Ações da despesa">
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
                <DropdownMenuItem destructive onSelect={() => setDeleting(row.original)}>
                  <Trash2 />
                  Excluir
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
      },
    ],
    [],
  );

  const data = financial.data;
  const positiveBalance = (data?.netProfit ?? 0) >= 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financeiro"
        description="Receitas, despesas e o que sobra no fim do período."
        actions={
          <>
            <DateRangePicker value={range} onChange={setRange} clearable={false} />
            <Button
              variant="secondary"
              loading={generateReport.isPending}
              onClick={() => generateReport.mutate({ key: "financial", params })}
            >
              {generateReport.isPending ? null : <Download />}
              Exportar PDF
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus />
              Nova despesa
            </Button>
          </>
        }
      />

      {financial.isError ? (
        <QueryError error={financial.error} onRetry={() => void financial.refetch()} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Receitas"
            value={formatCurrency(data?.revenue ?? 0)}
            icon={<TrendingUp />}
            loading={financial.isLoading}
            hint="Vendas concluídas"
          />
          <MetricCard
            label="Despesas"
            value={formatCurrency(data?.expenses ?? 0)}
            icon={<TrendingDown />}
            loading={financial.isLoading}
            hint="Lançamentos manuais"
          />
          <MetricCard
            label="Lucro bruto"
            value={formatCurrency(data?.grossProfit ?? 0)}
            icon={<Receipt />}
            loading={financial.isLoading}
            hint={`CMV ${formatCurrency(data?.costOfGoodsSold ?? 0)}`}
          />
          <MetricCard
            label="Resultado"
            value={formatCurrency(data?.netProfit ?? 0)}
            icon={<Scale />}
            loading={financial.isLoading}
            hint={`Margem ${formatPercent(data?.profitMarginPercent ?? 0)}`}
            accent={positiveBalance ? "default" : "danger"}
          />
        </div>
      )}

      <Tabs defaultValue="despesas">
        <TabsList>
          <TabsTrigger value="despesas">Despesas</TabsTrigger>
          <TabsTrigger value="resumo">Resumo</TabsTrigger>
        </TabsList>

        <TabsContent value="despesas" className="space-y-4">
          <Select
            value={category}
            onValueChange={(value) => setCategory(value as ExpenseCategory | "all")}
          >
            <SelectTrigger className="w-full sm:w-56">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as categorias</SelectItem>
              {EXPENSE_CATEGORIES.map((entry) => (
                <SelectItem key={entry} value={entry}>
                  {EXPENSE_CATEGORY_LABELS[entry]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Card className="overflow-hidden">
            {expenses.isError ? (
              <QueryError error={expenses.error} onRetry={() => void expenses.refetch()} />
            ) : (
              <>
                <DataTable
                  columns={columns}
                  data={expenses.data?.data ?? []}
                  isLoading={expenses.isLoading}
                  emptyState={
                    <EmptyState
                      icon={<Receipt />}
                      title="Nenhuma despesa no período"
                      description="Registre contas, compras e retiradas para acompanhar o resultado real."
                      action={
                        <Button
                          variant="primary"
                          onClick={() => {
                            setEditing(null);
                            setFormOpen(true);
                          }}
                        >
                          <Plus />
                          Nova despesa
                        </Button>
                      }
                    />
                  }
                />
                <Pagination
                  meta={expenses.data?.meta}
                  onPageChange={setPage}
                  itemLabel="despesas"
                />
              </>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="resumo" className="space-y-4">
          <div className="grid gap-4 xl:grid-cols-2">
            <ExpensesByCategoryChart
              data={data?.expensesByCategory ?? []}
              isLoading={financial.isLoading}
            />

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Composição do resultado</CardTitle>
                  <p className="mt-0.5 text-sm text-text-secondary">Da receita ao que sobra</p>
                </div>
              </CardHeader>
              <CardContent>
                <dl className="space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-text-secondary">Receita</dt>
                    <dd className="tabular text-text-primary">
                      {formatCurrency(data?.revenue ?? 0)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-text-secondary">− Custo dos produtos vendidos</dt>
                    <dd className="tabular text-danger">
                      {formatCurrency(data?.costOfGoodsSold ?? 0)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2.5">
                    <dt className="font-medium text-text-primary">Lucro bruto</dt>
                    <dd className="tabular font-medium text-text-primary">
                      {formatCurrency(data?.grossProfit ?? 0)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-text-secondary">− Despesas operacionais</dt>
                    <dd className="tabular text-danger">{formatCurrency(data?.expenses ?? 0)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-border pt-2.5">
                    <dt className="font-medium text-text-primary">Resultado do período</dt>
                    <dd
                      className={cn(
                        "tabular text-xl font-bold",
                        positiveBalance ? "text-success" : "text-danger",
                      )}
                    >
                      {formatCurrency(data?.netProfit ?? 0)}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <ExpenseForm open={formOpen} onOpenChange={setFormOpen} expense={editing} />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Excluir despesa?"
        description={`"${deleting?.description}" será removida permanentemente.`}
        confirmLabel="Excluir"
        loading={deleteExpense.isPending}
        onConfirm={async () => {
          if (!deleting) return;
          await deleteExpense.mutateAsync(deleting.id).catch(() => undefined);
          setDeleting(null);
        }}
      />
    </div>
  );
}
