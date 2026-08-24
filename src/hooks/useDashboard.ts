"use client";

import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "@/lib/api/dashboard";
import { queryKeys } from "@/lib/queryKeys";
import type { DateRangeParams } from "@/types/api";
import type { ChartPeriod } from "@/types/dashboard";

export function useDashboardOverview(params: DateRangeParams) {
  return useQuery({
    queryKey: queryKeys.dashboard.overview(params),
    queryFn: () => dashboardApi.overview(params),
  });
}

export function useSalesChart(params: DateRangeParams & { period?: ChartPeriod }) {
  return useQuery({
    queryKey: queryKeys.dashboard.salesChart(params),
    queryFn: () => dashboardApi.salesChart(params),
  });
}

export function useTopProducts(params: DateRangeParams & { limit?: number }) {
  return useQuery({
    queryKey: queryKeys.dashboard.topProducts(params),
    queryFn: () => dashboardApi.topProducts(params),
  });
}

export function useTopCustomers(params: DateRangeParams & { limit?: number }) {
  return useQuery({
    queryKey: queryKeys.dashboard.topCustomers(params),
    queryFn: () => dashboardApi.topCustomers(params),
  });
}

export function usePaymentMethodStats(params: DateRangeParams) {
  return useQuery({
    queryKey: queryKeys.dashboard.paymentMethods(params),
    queryFn: () => dashboardApi.paymentMethods(params),
  });
}

export function useFinancialOverview(params: DateRangeParams) {
  return useQuery({
    queryKey: queryKeys.dashboard.financial(params),
    queryFn: () => dashboardApi.financial(params),
  });
}

export function useDashboardAlerts() {
  return useQuery({
    queryKey: queryKeys.dashboard.alerts,
    queryFn: () => dashboardApi.alerts(),
    // Alimenta o badge de estoque na sidebar, visivel o tempo todo.
    staleTime: 2 * 60_000,
  });
}
