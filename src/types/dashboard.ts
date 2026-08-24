import type { PaymentMethod } from "./common";
import type { ExpenseCategory } from "./expense";

export interface DashboardPeriod {
  startDate: string;
  endDate: string;
}

export interface DashboardOverview {
  period: DashboardPeriod;
  totalSales: number;
  totalRevenue: number;
  averageTicket: number;
  totalItemsSold: number;
  cancelledSales: number;
  totalExpenses: number;
  grossProfit: number;
  netProfit: number;
  newCustomers: number;
  activeProducts: number;
  /** Comparacao com o periodo imediatamente anterior de mesma duracao. */
  comparison: {
    revenueChangePercent: number;
    salesChangePercent: number;
  };
}

export type ChartPeriod = "day" | "week" | "month";

export interface SalesChartPoint {
  /** Rotulo pronto para o eixo X. */
  label: string;
  /** "YYYY-MM-DD" — inicio do bucket. */
  date: string;
  revenue: number;
  salesCount: number;
}

export interface SalesChart {
  period: ChartPeriod;
  points: SalesChartPoint[];
}

export interface TopProduct {
  productId: string;
  productName: string;
  sku: string;
  quantitySold: number;
  revenue: number;
  profit: number;
}

export interface TopCustomer {
  customerId: string;
  customerName: string;
  salesCount: number;
  totalSpent: number;
  averageTicket: number;
  lastPurchaseAt: string | null;
}

export interface PaymentMethodStat {
  paymentMethod: PaymentMethod;
  salesCount: number;
  total: number;
  percentage: number;
}

export interface ExpenseByCategory {
  category: ExpenseCategory;
  amount: number;
  percentage: number;
}

export interface FinancialOverview {
  period: DashboardPeriod;
  revenue: number;
  costOfGoodsSold: number;
  grossProfit: number;
  expenses: number;
  netProfit: number;
  profitMarginPercent: number;
  expensesByCategory: ExpenseByCategory[];
}

export type AlertType = "LOW_STOCK" | "OUT_OF_STOCK" | "EXPIRED" | "EXPIRING_SOON";
export type AlertSeverity = "INFO" | "WARNING" | "CRITICAL";

export interface DashboardAlertItem {
  type: AlertType;
  severity: AlertSeverity;
  productId: string;
  productName: string;
  message: string;
  value: number;
}

export interface DashboardAlerts {
  lowStockCount: number;
  outOfStockCount: number;
  expiredCount: number;
  expiringSoonCount: number;
  expiryAlertDays: number;
  items: DashboardAlertItem[];
}
