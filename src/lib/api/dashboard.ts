import { api, toQuery } from "./client";
import type { DateRangeParams } from "@/types/api";
import type {
  ChartPeriod,
  DashboardAlerts,
  DashboardOverview,
  FinancialOverview,
  PaymentMethodStat,
  SalesChart,
  TopCustomer,
  TopProduct,
} from "@/types/dashboard";

export const dashboardApi = {
  overview: (params?: DateRangeParams) =>
    api.get<DashboardOverview>("/dashboard/overview", toQuery(params)),

  salesChart: (params: DateRangeParams & { period?: ChartPeriod }) =>
    api.get<SalesChart>("/dashboard/sales-chart", toQuery(params)),

  topProducts: (params?: DateRangeParams & { limit?: number }) =>
    api.get<TopProduct[]>("/dashboard/top-products", toQuery(params)),

  topCustomers: (params?: DateRangeParams & { limit?: number }) =>
    api.get<TopCustomer[]>("/dashboard/top-customers", toQuery(params)),

  paymentMethods: (params?: DateRangeParams) =>
    api.get<PaymentMethodStat[]>("/dashboard/payment-methods", toQuery(params)),

  financial: (params?: DateRangeParams) =>
    api.get<FinancialOverview>("/dashboard/financial", toQuery(params)),

  /** Sem filtro de data — sempre o estado atual do estoque. */
  alerts: () => api.get<DashboardAlerts>("/dashboard/alerts"),
};
