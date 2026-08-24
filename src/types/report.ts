import type { PaymentMethod } from "./common";

export type ReportKey = "sales" | "products" | "inventory" | "financial" | "customers";

export interface SalesReportParams {
  startDate?: string;
  endDate?: string;
  customerId?: string;
  productId?: string;
  paymentMethod?: PaymentMethod;
}

export interface PeriodReportParams {
  startDate?: string;
  endDate?: string;
}

export type ReportParams = SalesReportParams | PeriodReportParams | Record<string, never>;
