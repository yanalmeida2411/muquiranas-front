import { api, toQuery } from "./client";
import type {
  AnalyticsOverview,
  AnalyticsParams,
  Comparison,
  CustomerBehavior,
  CustomerSegments,
  ForgottenProducts,
  Heatmap,
  InactiveCustomers,
  Insights,
  ProductPairs,
  Profitability,
  Projection,
  SalesByDay,
  SalesByHour,
  SalesByWeekday,
} from "@/types/analytics";
import type { DateRangeParams } from "@/types/api";

/**
 * Endpoints de analytics.
 *
 * Todos devolvem dados JA AGREGADOS. O front nunca baixa vendas para somar —
 * ver a nota no topo de types/analytics.ts.
 */
export const analyticsApi = {
  overview: (params?: DateRangeParams) =>
    api.get<AnalyticsOverview>("/analytics/overview", toQuery(params)),

  salesByDay: (params?: DateRangeParams) =>
    api.get<SalesByDay>("/analytics/sales-by-day", toQuery(params)),

  salesByHour: (params?: DateRangeParams) =>
    api.get<SalesByHour>("/analytics/sales-by-hour", toQuery(params)),

  salesByWeekday: (params?: DateRangeParams) =>
    api.get<SalesByWeekday>("/analytics/sales-by-weekday", toQuery(params)),

  heatmap: (params?: DateRangeParams) => api.get<Heatmap>("/analytics/heatmap", toQuery(params)),

  profitability: (params?: AnalyticsParams) =>
    api.get<Profitability>("/analytics/profitability", toQuery(params)),

  productPairs: (params?: AnalyticsParams) =>
    api.get<ProductPairs>("/analytics/product-pairs", toQuery(params)),

  /** Perfil comportamental de um cliente — a tela /clientes/[id]. */
  customerBehavior: (customerId: string, params?: DateRangeParams) =>
    api.get<CustomerBehavior>(`/analytics/customer-behavior/${customerId}`, toQuery(params)),

  customerSegments: (params?: DateRangeParams) =>
    api.get<CustomerSegments>("/analytics/customer-segments", toQuery(params)),

  inactiveCustomers: (params?: AnalyticsParams) =>
    api.get<InactiveCustomers>("/analytics/inactive-customers", toQuery(params)),

  forgottenProducts: (params?: AnalyticsParams) =>
    api.get<ForgottenProducts>("/analytics/forgotten-products", toQuery(params)),

  projection: (params?: DateRangeParams) =>
    api.get<Projection>("/analytics/projection", toQuery(params)),

  /** `mode` escolhe contra qual periodo comparar. */
  comparison: (mode?: string) =>
    api.get<Comparison>("/analytics/comparison", mode ? { mode } : undefined),

  insights: (params?: DateRangeParams) => api.get<Insights>("/analytics/insights", toQuery(params)),
};
