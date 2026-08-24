"use client";

import * as React from "react";
import { BarChart3, Clock, Coins, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DateRangePicker } from "@/components/common/DateRangePicker";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { RequireCapability } from "@/components/auth/RequireCapability";
import { ComparisonPanel } from "@/components/analytics/ComparisonPanel";
import { ForgottenProductsPanel } from "@/components/analytics/ForgottenProductsPanel";
import { HourlyChart } from "@/components/analytics/HourlyChart";
import { InactiveCustomersPanel } from "@/components/analytics/InactiveCustomersPanel";
import { InsightsPanel } from "@/components/analytics/InsightsPanel";
import { MovementHeatmap } from "@/components/analytics/MovementHeatmap";
import { ProductPairsPanel } from "@/components/analytics/ProductPairsPanel";
import { ProfitabilityTable } from "@/components/analytics/ProfitabilityTable";
import { ProjectionCard } from "@/components/analytics/ProjectionCard";
import { SegmentsPanel } from "@/components/analytics/SegmentsPanel";
import { WeekdayChart } from "@/components/analytics/WeekdayChart";
import {
  useAnalyticsOverview,
  useComparison,
  useCustomerSegments,
  useForgottenProducts,
  useHeatmap,
  useInactiveCustomers,
  useInsights,
  useProductPairs,
  useProfitability,
  useProjection,
  useSalesByHour,
  useSalesByWeekday,
} from "@/hooks/useAnalytics";
import { usePeriodRange } from "@/hooks/usePeriodRange";
import { useTabParam } from "@/hooks/useTabParam";
import { formatCurrency, formatInteger } from "@/lib/utils/currency";
import { toApiDate, type DateRange } from "@/lib/utils/date";
import { SELECTED_PREVIOUS } from "@/lib/analytics/comparison";

export default function AnalyticsPage() {
  return (
    <RequireCapability capability="analytics.view">
      <React.Suspense fallback={null}>
        <AnalyticsContent />
      </React.Suspense>
    </RequireCapability>
  );
}

const ANALYTICS_TABS = ["movimento", "produtos", "clientes", "projecao"] as const;

function AnalyticsContent() {
  const { range, setRange, params } = usePeriodRange("month");
  // Os insights linkam para uma aba especifica ("?aba=produtos"). Sem isso o
  // clique caia sempre em "Movimento". Ver lib/utils/insights.ts.
  const [tab, setTab] = useTabParam("aba", "movimento", ANALYTICS_TABS, {
    cesta: "produtos",
    combos: "produtos",
    rentabilidade: "produtos",
    segmentos: "clientes",
    horarios: "movimento",
    previsao: "projecao",
  });
  // A comparacao nasce alinhada com o filtro de periodo da tela: o padrao
  // anterior ("este mes x anterior") ignorava a selecao do usuario.
  const [comparisonMode, setComparisonMode] = React.useState<string>(SELECTED_PREVIOUS);
  const [compareRange, setCompareRange] = React.useState<DateRange | null>(null);

  const overview = useAnalyticsOverview(params);
  const insights = useInsights(params);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Como o bar está — movimento, rentabilidade, clientes e o que precisa da sua atenção."
        toolbar={<DateRangePicker value={range} onChange={setRange} clearable={false} />}
      />

      {/* Os numeros de topo respondem "como estamos?" antes de qualquer grafico. */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Faturamento"
          value={formatCurrency(overview.data?.revenue ?? 0)}
          change={overview.data?.comparison?.revenue.changePercent ?? null}
          loading={overview.isLoading}
        />
        <MetricCard
          label="Lucro"
          value={formatCurrency(overview.data?.profit ?? 0)}
          hint={
            overview.data
              ? `Margem de ${overview.data.marginPercent.toFixed(1).replace(".", ",")}%`
              : undefined
          }
          loading={overview.isLoading}
        />
        <MetricCard
          label="Ticket médio"
          value={formatCurrency(overview.data?.averageTicket ?? 0)}
          change={overview.data?.comparison?.averageTicket.changePercent ?? null}
          loading={overview.isLoading}
        />
        <MetricCard
          label="Clientes atendidos"
          value={formatInteger(overview.data?.customerCount ?? 0)}
          hint={
            overview.data
              ? `${formatInteger(overview.data.newCustomers)} novos no período`
              : undefined
          }
          loading={overview.isLoading}
        />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="movimento">
            <Clock className="h-4 w-4" />
            Movimento
          </TabsTrigger>
          <TabsTrigger value="produtos">
            <Coins className="h-4 w-4" />
            Produtos
          </TabsTrigger>
          <TabsTrigger value="clientes">
            <Users className="h-4 w-4" />
            Clientes
          </TabsTrigger>
          <TabsTrigger value="projecao">
            <BarChart3 className="h-4 w-4" />
            Projeção
          </TabsTrigger>
        </TabsList>

        <TabsContent value="movimento" className="mt-4 space-y-4">
          <MovementSection params={params} />
        </TabsContent>

        <TabsContent value="produtos" className="mt-4 space-y-4">
          <ProductsSection params={params} />
        </TabsContent>

        <TabsContent value="clientes" className="mt-4 space-y-4">
          <CustomersSection params={params} />
        </TabsContent>

        <TabsContent value="projecao" className="mt-4 space-y-4">
          <ProjectionSection
            params={params}
            comparisonMode={comparisonMode}
            onComparisonModeChange={setComparisonMode}
            compareRange={compareRange}
            onCompareRangeChange={setCompareRange}
          />
        </TabsContent>
      </Tabs>

      <InsightsPanel
        data={insights.data}
        isLoading={insights.isLoading}
        error={insights.error}
        onRetry={() => void insights.refetch()}
      />
    </div>
  );
}

type Params = ReturnType<typeof usePeriodRange>["params"];

function MovementSection({ params }: { params: Params }) {
  const hourly = useSalesByHour(params);
  const weekday = useSalesByWeekday(params);
  const heatmap = useHeatmap(params);

  return (
    <>
      <MovementHeatmap
        data={heatmap.data}
        isLoading={heatmap.isLoading}
        error={heatmap.error}
        onRetry={() => void heatmap.refetch()}
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <HourlyChart
          data={hourly.data}
          isLoading={hourly.isLoading}
          error={hourly.error}
          onRetry={() => void hourly.refetch()}
        />
        <WeekdayChart
          data={weekday.data}
          isLoading={weekday.isLoading}
          error={weekday.error}
          onRetry={() => void weekday.refetch()}
        />
      </div>
    </>
  );
}

function ProductsSection({ params }: { params: Params }) {
  const profitability = useProfitability({ ...params, limit: 50 });
  const pairs = useProductPairs({ ...params, limit: 10 });
  const forgotten = useForgottenProducts(params);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Faturamento"
          value={formatCurrency(profitability.data?.revenue ?? 0)}
          loading={profitability.isLoading}
        />
        <MetricCard
          label="Custo das mercadorias"
          value={formatCurrency(profitability.data?.cost ?? 0)}
          loading={profitability.isLoading}
        />
        <MetricCard
          label="Lucro bruto"
          value={formatCurrency(profitability.data?.profit ?? 0)}
          hint={
            profitability.data
              ? `Margem de ${profitability.data.marginPercent.toFixed(1).replace(".", ",")}%`
              : undefined
          }
          loading={profitability.isLoading}
        />
      </div>

      <Card className="overflow-hidden">
        <CardHeader>
          <div className="min-w-0">
            <CardTitle>Rentabilidade por produto</CardTitle>
            <p className="mt-0.5 text-sm text-text-secondary">
              Clique no cabeçalho para ordenar — quem mais fatura raramente é quem mais lucra.
            </p>
          </div>
        </CardHeader>
        <ProfitabilityTable
          products={profitability.data?.products ?? []}
          isLoading={profitability.isLoading}
        />
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <ProductPairsPanel
          data={pairs.data}
          isLoading={pairs.isLoading}
          error={pairs.error}
          onRetry={() => void pairs.refetch()}
        />
        <ForgottenProductsPanel
          data={forgotten.data}
          isLoading={forgotten.isLoading}
          error={forgotten.error}
          onRetry={() => void forgotten.refetch()}
        />
      </div>
    </>
  );
}

function CustomersSection({ params }: { params: Params }) {
  const segments = useCustomerSegments(params);
  const inactive = useInactiveCustomers({ ...params, limit: 20 });

  return (
    <>
      <SegmentsPanel
        data={segments.data}
        isLoading={segments.isLoading}
        error={segments.error}
        onRetry={() => void segments.refetch()}
      />
      <InactiveCustomersPanel
        data={inactive.data}
        isLoading={inactive.isLoading}
        error={inactive.error}
        onRetry={() => void inactive.refetch()}
      />
    </>
  );
}

function ProjectionSection({
  params,
  comparisonMode,
  onComparisonModeChange,
  compareRange,
  onCompareRangeChange,
}: {
  params: Params;
  comparisonMode: string;
  onComparisonModeChange: (mode: string) => void;
  compareRange: DateRange | null;
  onCompareRangeChange: (range: DateRange | null) => void;
}) {
  const projection = useProjection(params);

  const compareParams = React.useMemo(
    () => ({
      startDate: compareRange ? toApiDate(compareRange.start) : undefined,
      endDate: compareRange ? toApiDate(compareRange.end) : undefined,
    }),
    [compareRange],
  );

  const comparison = useComparison(comparisonMode, params, compareParams);

  return (
    <>
      <ProjectionCard
        data={projection.data}
        isLoading={projection.isLoading}
        error={projection.error}
        onRetry={() => void projection.refetch()}
      />
      <ComparisonPanel
        data={comparison.data}
        mode={comparisonMode}
        onModeChange={onComparisonModeChange}
        compareRange={compareRange}
        onCompareRangeChange={onCompareRangeChange}
        previousWindow={comparison.previousWindow}
        isLoading={comparison.isLoading}
        error={comparison.error}
        onRetry={comparison.refetch}
      />
    </>
  );
}
