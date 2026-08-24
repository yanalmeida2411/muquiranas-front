"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { analyticsApi } from "@/lib/api/analytics";
import { queryKeys } from "@/lib/queryKeys";
import {
  buildComparison,
  isCompleteWindow,
  isDerivedMode,
  previousWindow,
  SELECTED_CUSTOM,
  SELECTED_PREVIOUS,
  type Window,
} from "@/lib/analytics/comparison";
import type { AnalyticsParams, Comparison } from "@/types/analytics";
import type { DateRangeParams } from "@/types/api";

/**
 * Analytics muda devagar: sao agregados de um periodo que ja passou, nao estado
 * ao vivo. Um minuto de `staleTime` evita refazer as consultas pesadas a cada
 * troca de aba do administrador.
 */
const ANALYTICS_STALE_TIME = 60_000;

export function useAnalyticsOverview(params: DateRangeParams) {
  return useQuery({
    queryKey: queryKeys.analytics.overview(params),
    queryFn: () => analyticsApi.overview(params),
    staleTime: ANALYTICS_STALE_TIME,
  });
}

export function useSalesByDay(params: DateRangeParams) {
  return useQuery({
    queryKey: queryKeys.analytics.salesByDay(params),
    queryFn: () => analyticsApi.salesByDay(params),
    staleTime: ANALYTICS_STALE_TIME,
  });
}

export function useSalesByHour(params: DateRangeParams) {
  return useQuery({
    queryKey: queryKeys.analytics.salesByHour(params),
    queryFn: () => analyticsApi.salesByHour(params),
    staleTime: ANALYTICS_STALE_TIME,
  });
}

export function useSalesByWeekday(params: DateRangeParams) {
  return useQuery({
    queryKey: queryKeys.analytics.salesByWeekday(params),
    queryFn: () => analyticsApi.salesByWeekday(params),
    staleTime: ANALYTICS_STALE_TIME,
  });
}

export function useHeatmap(params: DateRangeParams) {
  return useQuery({
    queryKey: queryKeys.analytics.heatmap(params),
    queryFn: () => analyticsApi.heatmap(params),
    staleTime: ANALYTICS_STALE_TIME,
  });
}

export function useProfitability(params: AnalyticsParams) {
  return useQuery({
    queryKey: queryKeys.analytics.profitability(params),
    queryFn: () => analyticsApi.profitability(params),
    staleTime: ANALYTICS_STALE_TIME,
  });
}

export function useProductPairs(params: AnalyticsParams) {
  return useQuery({
    queryKey: queryKeys.analytics.productPairs(params),
    queryFn: () => analyticsApi.productPairs(params),
    staleTime: ANALYTICS_STALE_TIME,
  });
}

/** Perfil comportamental de um cliente. */
export function useCustomerBehavior(customerId: string | null, params?: DateRangeParams) {
  return useQuery({
    queryKey: queryKeys.analytics.customerBehavior(customerId ?? "", params ?? {}),
    queryFn: () => analyticsApi.customerBehavior(customerId as string, params),
    enabled: Boolean(customerId),
    staleTime: ANALYTICS_STALE_TIME,
  });
}

export function useCustomerSegments(params: DateRangeParams) {
  return useQuery({
    queryKey: queryKeys.analytics.customerSegments(params),
    queryFn: () => analyticsApi.customerSegments(params),
    staleTime: ANALYTICS_STALE_TIME,
  });
}

export function useInactiveCustomers(params: AnalyticsParams) {
  return useQuery({
    queryKey: queryKeys.analytics.inactiveCustomers(params),
    queryFn: () => analyticsApi.inactiveCustomers(params),
    staleTime: ANALYTICS_STALE_TIME,
  });
}

export function useForgottenProducts(params: AnalyticsParams) {
  return useQuery({
    queryKey: queryKeys.analytics.forgottenProducts(params),
    queryFn: () => analyticsApi.forgottenProducts(params),
    staleTime: ANALYTICS_STALE_TIME,
  });
}

export function useProjection(params: DateRangeParams) {
  return useQuery({
    queryKey: queryKeys.analytics.projection(params),
    queryFn: () => analyticsApi.projection(params),
    staleTime: ANALYTICS_STALE_TIME,
  });
}

export interface ComparisonResult {
  data: Comparison | undefined;
  isLoading: boolean;
  error: unknown;
  refetch: () => void;
  /** A janela usada como termo de comparacao, ja resolvida. */
  previousWindow: Window | null;
}

/**
 * Comparacao de periodos.
 *
 * Dois caminhos, e a escolha depende do que o modo significa:
 *
 * - **Modos de calendario** (`MONTH_PREVIOUS` e companhia) carregam a janela no
 *   proprio nome e continuam vindo prontos do backend.
 * - **Modos derivados** (`SELECTED_PREVIOUS`, `SELECTED_CUSTOM`) respeitam o
 *   periodo escolhido na tela. Sao montados aqui, com uma chamada de
 *   `/analytics/overview` para cada janela — o mesmo agregado que alimenta os
 *   cartoes do topo, entao os numeros da comparacao e os do resto da pagina sao
 *   literalmente a mesma consulta.
 *
 * Antes, o painel ignorava o filtro de periodo e mostrava uma comparacao de
 * agosto inteiro ao lado de uma projecao de 01/08 a 15/08. Ver o cabecalho de
 * `lib/analytics/comparison.ts`.
 */
export function useComparison(
  mode: string,
  range: DateRangeParams,
  compareRange?: DateRangeParams | null,
): ComparisonResult {
  const derived = isDerivedMode(mode);
  const current = isCompleteWindow(range) ? range : null;

  const previous = React.useMemo<Window | null>(() => {
    if (!current) return null;
    if (mode === SELECTED_PREVIOUS) return previousWindow(current);
    if (mode === SELECTED_CUSTOM && isCompleteWindow(compareRange)) return compareRange;
    return null;
  }, [mode, current, compareRange]);

  const ready = derived && Boolean(current) && Boolean(previous);

  const backend = useQuery({
    queryKey: queryKeys.analytics.comparison(mode),
    queryFn: () => analyticsApi.comparison(mode),
    enabled: !derived,
    staleTime: ANALYTICS_STALE_TIME,
  });

  // As duas janelas usam a MESMA chave de cache do overview da pagina: pedir a
  // comparacao do periodo ja selecionado nao dispara consulta nova.
  const currentOverview = useQuery({
    queryKey: queryKeys.analytics.overview(current ?? {}),
    queryFn: () => analyticsApi.overview(current ?? undefined),
    enabled: ready,
    staleTime: ANALYTICS_STALE_TIME,
  });

  const previousOverview = useQuery({
    queryKey: queryKeys.analytics.overview(previous ?? {}),
    queryFn: () => analyticsApi.overview(previous ?? undefined),
    enabled: ready,
    staleTime: ANALYTICS_STALE_TIME,
  });

  const composed = React.useMemo<Comparison | undefined>(() => {
    if (!derived || !current || !previous) return undefined;
    if (!currentOverview.data || !previousOverview.data) return undefined;
    return buildComparison(
      mode,
      { window: current, overview: currentOverview.data },
      { window: previous, overview: previousOverview.data },
    );
  }, [derived, mode, current, previous, currentOverview.data, previousOverview.data]);

  if (!derived) {
    return {
      data: backend.data,
      isLoading: backend.isLoading,
      error: backend.error,
      refetch: () => void backend.refetch(),
      previousWindow: backend.data
        ? {
            startDate: backend.data.previousPeriod.startDate,
            endDate: backend.data.previousPeriod.endDate,
          }
        : null,
    };
  }

  return {
    data: composed,
    // Sem a segunda janela escolhida nao ha o que carregar — a tela pede a
    // janela em vez de girar um esqueleto para sempre.
    isLoading: ready && (currentOverview.isLoading || previousOverview.isLoading),
    error: currentOverview.error ?? previousOverview.error,
    refetch: () => {
      void currentOverview.refetch();
      void previousOverview.refetch();
    },
    previousWindow: previous,
  };
}

export function useInsights(params: DateRangeParams) {
  return useQuery({
    queryKey: queryKeys.analytics.insights(params),
    queryFn: () => analyticsApi.insights(params),
    staleTime: ANALYTICS_STALE_TIME,
  });
}
