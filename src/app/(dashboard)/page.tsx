"use client";

import * as React from "react";
import Link from "next/link";
import { Banknote, PackageX, Receipt, ShoppingCart, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { DateRangePicker } from "@/components/common/DateRangePicker";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { SalesChart } from "@/components/dashboard/SalesChart";
import { PaymentMethodsChart } from "@/components/dashboard/PaymentMethodsChart";
import { TopProductsTable } from "@/components/dashboard/TopProductsTable";
import { RecentSalesTable } from "@/components/dashboard/RecentSalesTable";
import { AlertsBanner } from "@/components/dashboard/AlertsBanner";
import { OpenTabsCard } from "@/components/dashboard/OpenTabsCard";
import { CashStatusCard } from "@/components/dashboard/CashStatusCard";
import { GoalProgressBar } from "@/components/analytics/GoalProgressBar";
import { InsightsPanel } from "@/components/analytics/InsightsPanel";
import { HourlyChart } from "@/components/analytics/HourlyChart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { QueryError } from "@/components/common/QueryError";
import { Button } from "@/components/ui/button";
import { usePeriodRange } from "@/hooks/usePeriodRange";
import {
  useDashboardAlerts,
  useDashboardOverview,
  usePaymentMethodStats,
  useSalesChart,
  useTopProducts,
} from "@/hooks/useDashboard";
import { useSales } from "@/hooks/useSales";
import { useTabSummary } from "@/hooks/useTabs";
import { useAuth } from "@/hooks/useAuth";
import { RedirectIfDenied } from "@/components/auth/RedirectIfDenied";
import { useCurrentCashRegister } from "@/hooks/useCashRegister";
import { useGoalProgress } from "@/hooks/useGoals";
import { useInsights, useSalesByHour } from "@/hooks/useAnalytics";
import { formatCurrency, formatInteger } from "@/lib/utils/currency";
import type { ChartPeriod } from "@/types/dashboard";

/**
 * A rota "/" e o dashboard, que e tela de gestao: faturamento, ticket medio e
 * ranking de produtos. O vendedor entra no sistema direto no PDV e, se digitar
 * esta URL, e devolvido para la em vez de ver a tela vazia com varios 403.
 *
 * O bloqueio de verdade esta no backend, que responde 403 nas rotas de
 * /dashboard para quem nao e administrador — aqui e so a interface nao insistir
 * numa tela que o servidor nao vai alimentar.
 */
export default function DashboardPage() {
  return (
    <RedirectIfDenied capability="dashboard.view">
      <DashboardOverview />
    </RedirectIfDenied>
  );
}

function DashboardOverview() {
  const { range, setRange, params } = usePeriodRange("month");
  const [chartPeriod, setChartPeriod] = React.useState<ChartPeriod>("day");

  const overview = useDashboardOverview(params);
  const chart = useSalesChart({ ...params, period: chartPeriod });
  const payments = usePaymentMethodStats(params);
  const topProducts = useTopProducts({ ...params, limit: 5 });
  const alerts = useDashboardAlerts();
  const recentSales = useSales({ limit: 5, page: 1 });
  const tabSummary = useTabSummary();
  const cashRegister = useCurrentCashRegister();

  // Analytics e metas sao restritos ao ADMIN no backend; para o vendedor esses
  // blocos simplesmente nao existem, em vez de aparecerem vazios ou com 403.
  const { can } = useAuth();
  const canSeeAnalytics = can("analytics.view");
  const insights = useInsights(canSeeAnalytics ? params : {});
  const hourly = useSalesByHour(canSeeAnalytics ? params : {});
  const goals = useGoalProgress();

  const data = overview.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Visão geral do movimento do bar."
        actions={
          <>
            <DateRangePicker value={range} onChange={setRange} clearable={false} />
            <Button variant="primary" asChild>
              <Link href="/pdv">
                <ShoppingCart />
                Abrir PDV
              </Link>
            </Button>
          </>
        }
      />

      {overview.isError ? (
        <QueryError error={overview.error} onRetry={() => void overview.refetch()} />
      ) : (
        <>
          <AlertsBanner alerts={alerts.data} />

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Faturamento"
              value={formatCurrency(data?.totalRevenue ?? 0)}
              icon={<Banknote />}
              change={data?.comparison.revenueChangePercent}
              loading={overview.isLoading}
            />
            <MetricCard
              label="Vendas"
              value={formatInteger(data?.totalSales ?? 0)}
              icon={<Receipt />}
              change={data?.comparison.salesChangePercent}
              loading={overview.isLoading}
            />
            <MetricCard
              label="Ticket médio"
              value={formatCurrency(data?.averageTicket ?? 0)}
              icon={<TrendingUp />}
              hint={`${formatInteger(data?.totalItemsSold ?? 0)} itens vendidos`}
              loading={overview.isLoading}
            />
            <MetricCard
              label="Estoque baixo"
              value={formatInteger(alerts.data?.lowStockCount ?? 0)}
              icon={<PackageX />}
              hint={
                alerts.data?.outOfStockCount
                  ? `${formatInteger(alerts.data.outOfStockCount)} sem estoque`
                  : "Nenhum produto zerado"
              }
              accent={
                alerts.data?.outOfStockCount
                  ? "danger"
                  : alerts.data?.lowStockCount
                    ? "warning"
                    : "default"
              }
              loading={alerts.isLoading}
            />
          </div>

          {canSeeAnalytics && (goals.data?.length ?? 0) > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Metas do período</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-5 lg:grid-cols-2">
                {goals.data?.map((progress) => (
                  <GoalProgressBar key={progress.goal.id} progress={progress} />
                ))}
              </CardContent>
            </Card>
          ) : null}

          <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
            <SalesChart
              points={chart.data?.points ?? []}
              period={chartPeriod}
              onPeriodChange={setChartPeriod}
              isLoading={chart.isLoading}
              error={chart.isError ? chart.error : undefined}
              onRetry={() => void chart.refetch()}
            />
            <PaymentMethodsChart stats={payments.data ?? []} isLoading={payments.isLoading} />
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <TopProductsTable products={topProducts.data ?? []} isLoading={topProducts.isLoading} />
            <RecentSalesTable
              sales={recentSales.data?.data ?? []}
              isLoading={recentSales.isLoading}
            />
          </div>

          {canSeeAnalytics ? (
            <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
              <HourlyChart
                data={hourly.data}
                isLoading={hourly.isLoading}
                error={hourly.isError ? hourly.error : undefined}
                onRetry={() => void hourly.refetch()}
              />
              <InsightsPanel
                data={insights.data}
                isLoading={insights.isLoading}
                error={insights.isError ? insights.error : undefined}
                onRetry={() => void insights.refetch()}
                limit={5}
              />
            </div>
          ) : null}

          <div className="grid gap-4 xl:grid-cols-2">
            <OpenTabsCard summary={tabSummary.data} unavailable={tabSummary.isError} />
            <CashStatusCard register={cashRegister.data} isLoading={cashRegister.isLoading} />
          </div>
        </>
      )}
    </div>
  );
}
