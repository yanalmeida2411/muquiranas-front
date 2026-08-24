/**
 * ANALYTICS — inteligencia comercial.
 *
 * Tipado contra `internal/application/dto/analytics.go` do backend.
 *
 * Regra que vale para o arquivo inteiro: **nada aqui e calculado no front**.
 * Toda agregacao acontece em SQL, com os buckets de hora e dia da semana ja
 * convertidos para America/Sao_Paulo no banco. `hour` chega 0–23 no horario
 * local e `weekday` 0–6 com 0 = domingo. Reconverter no cliente faria
 * "sexta 23h" virar "sabado 02h".
 */
import type { DateRangeParams } from "./api";
import type { GoalProgress } from "./goal";

/** Janela coberta pela resposta, em datas puras YYYY-MM-DD. */
export interface Period {
  startDate: string;
  endDate: string;
}

export interface AnalyticsParams extends DateRangeParams {
  limit?: number;
}

// --- Movimento por hora, dia da semana e mapa ---

export interface HourPoint {
  /** 0–23 no fuso do estabelecimento. */
  hour: number;
  /** Rotulo pronto do backend, ex: "20h". */
  label: string;
  salesCount: number;
  revenue: number;
  itemsSold: number;
  customerCount: number;
  averageTicket: number;
}

export interface SalesByHour {
  period: Period;
  points: HourPoint[];
  /** "Qual horario vende mais/menos" respondido direto, sem varrer o array. */
  peakHour: HourPoint | null;
  quietHour: HourPoint | null;
  total: number;
}

export interface WeekdayPoint {
  /** 0 = domingo … 6 = sabado. */
  weekday: number;
  label: string;
  salesCount: number;
  revenue: number;
  itemsSold: number;
  customerCount: number;
  averageTicket: number;
  /**
   * Quantos dias daquele dia da semana o periodo cobriu.
   * Sem isso, comparar quatro sextas com tres segundas seria injusto.
   */
  daysObserved: number;
  averageRevenuePerDay: number;
}

export interface SalesByWeekday {
  period: Period;
  points: WeekdayPoint[];
  bestDay: WeekdayPoint | null;
  worstDay: WeekdayPoint | null;
  total: number;
}

export interface HeatmapCell {
  weekday: number;
  hour: number;
  salesCount: number;
  revenue: number;
  /** 0–1 relativo a celula mais movimentada — pronto para pintar. */
  intensity: number;
}

export interface Heatmap {
  period: Period;
  /** Array plano com apenas as celulas que tiveram movimento. */
  cells: HeatmapCell[];
  maxRevenue: number;
  maxSales: number;
  peakWeekday: number | null;
  peakHour: number | null;
  /** Pico em linguagem de gente: "Sexta-feira, 21h". */
  peakLabel: string;
}

// --- Serie diaria ---

export interface DailyPoint {
  /** YYYY-MM-DD */
  date: string;
  weekday: number;
  revenue: number;
  salesCount: number;
  profit: number;
}

export interface SalesByDay {
  period: Period;
  points: DailyPoint[];
  bestDay: DailyPoint | null;
  worstDay: DailyPoint | null;
  total: number;
  dailyAverage: number;
}

// --- Rentabilidade ---

export interface ProductPerformance {
  productId: string;
  productName: string;
  sku: string;
  categoryId: string | null;
  categoryName: string;
  salePrice: number;
  costPrice: number;
  unitMargin: number;
  marginPercent: number;
  quantitySold: number;
  revenue: number;
  cost: number;
  profit: number;
  stockQuantity: number;
  /** Quanto o produto representa do faturamento do periodo. */
  revenueShare: number;
}

export interface CategoryPerformance {
  categoryId: string | null;
  categoryName: string;
  quantity: number;
  revenue: number;
  profit: number;
  marginPercent: number;
  revenueShare: number;
}

export interface Profitability {
  period: Period;
  revenue: number;
  cost: number;
  profit: number;
  marginPercent: number;
  products: ProductPerformance[];
  categories: CategoryPerformance[];
}

// --- Cesta de compra ---

export interface ProductPair {
  productAId: string;
  productAName: string;
  productBId: string;
  productBName: string;
  /** Em quantas vendas os dois apareceram juntos. */
  togetherCount: number;
  /** Fatia das vendas do periodo que tem a dupla. */
  supportPercent: number;
  /** Das vendas que levaram A, quantas levaram B. */
  confidencePercent: number;
  /** Frase pronta: "Quem leva X costuma levar Y". */
  suggestion: string;
}

export interface ProductPairs {
  period: Period;
  pairs: ProductPair[];
}

// --- Segmentacao de clientes ---

export type CustomerSegment =
  "VIP" | "FREQUENT" | "NEW" | "AT_RISK" | "INACTIVE" | "RECOVERABLE" | "OCCASIONAL";

export interface CustomerProductStat {
  productId: string;
  productName: string;
  quantity: number;
  total: number;
}

export interface CategoryConsumption {
  categoryId: string | null;
  categoryName: string;
  quantity: number;
  revenue: number;
  salesCount: number;
  share: number;
}

/** Perfil comportamental completo de um cliente. */
export interface CustomerBehavior {
  customerId: string;
  customerName: string;
  segment: CustomerSegment;
  segmentLabel: string;

  salesCount: number;
  totalSpent: number;
  itemsBought: number;
  averageTicket: number;
  largestSale: number;
  smallestSale: number;

  firstPurchaseAt: string | null;
  lastPurchaseAt: string | null;
  daysSinceLastPurchase: number | null;
  /** Intervalo medio entre visitas — base do "esta atrasado para voltar". */
  averageIntervalDays: number | null;
  visitCount: number;

  preferredHour: number | null;
  preferredHourLabel: string;
  preferredWeekday: number | null;
  preferredWeekdayLabel: string;

  topProducts: CustomerProductStat[];
  topCategories: CategoryConsumption[];
  recentProducts: CustomerProductStat[];
  /** O que ele comprava e parou de comprar. */
  droppedProducts: CustomerProductStat[];
  hourHistogram: HourPoint[];
  weekdayHistogram: WeekdayPoint[];

  /** Estimativa, nao promessa: projeta a partir do ticket e da frequencia. */
  estimatedLifetimeValue: number;
  loyaltyPoints: number;
}

export interface CustomerAttentionItem {
  customerId: string;
  customerName: string;
  phone: string;
  segment: CustomerSegment;
  segmentLabel: string;
  salesCount: number;
  totalSpent: number;
  averageTicket: number;
  lastPurchaseAt: string | null;
  daysSinceLastPurchase: number;
  averageIntervalDays: number | null;
  /**
   * Quanto o cliente passou do proprio ritmo: 2.0 significa o dobro do tempo
   * que ele costuma levar para voltar. Null quando nao ha historico suficiente.
   */
  overdueRatio: number | null;
  reason: string;
}

export interface InactiveCustomers {
  /** Janela efetivamente usada, para a tela explicar o criterio. */
  inactiveDays: number;
  segments: Record<string, number>;
  customers: CustomerAttentionItem[];
}

export interface SegmentSummary {
  segment: CustomerSegment;
  label: string;
  description: string;
  customerCount: number;
  totalSpent: number;
  share: number;
}

export interface CustomerSegments {
  segments: SegmentSummary[];
  customers: CustomerAttentionItem[];
}

// --- Produtos que precisam de atencao ---

export type ProductAttentionReason =
  "EXPIRING_SOON" | "NOT_SELLING" | "OUT_OF_STOCK" | "LOW_STOCK" | "DECLINING";

export interface ProductAttentionItem {
  productId: string;
  productName: string;
  sku: string;
  categoryName: string;
  reason: ProductAttentionReason;
  reasonLabel: string;
  stockQuantity: number;
  minStock: number;
  /** Dinheiro parado nesse produto. */
  stockValue: number;
  lastSaleAt: string | null;
  daysWithoutSale: number | null;
  /** YYYY-MM-DD */
  expiryDate: string | null;
  daysToExpiry: number | null;
  /** Preenchidos so nos produtos em queda. */
  currentQuantity: number | null;
  previousQuantity: number | null;
  changePercent: number | null;
}

export interface ForgottenProducts {
  staleDays: number;
  expiryDays: number;
  expiringSoon: ProductAttentionItem[];
  notSelling: ProductAttentionItem[];
  outOfStock: ProductAttentionItem[];
  lowStock: ProductAttentionItem[];
  declining: ProductAttentionItem[];
  /** Soma do valor de estoque preso nos itens acima. */
  totalStuckValue: number;
}

// --- Comparacao e projecao ---

export interface MetricComparison {
  current: number;
  previous: number;
  change: number;
  changePercent: number;
}

/** Modos aceitos em `?mode=` da comparacao. */
export type ComparisonMode =
  "TODAY_YESTERDAY" | "WEEK_PREVIOUS" | "MONTH_PREVIOUS" | "MONTH_SAME_PERIOD" | "YEAR_PREVIOUS";

export interface Comparison {
  mode: string;
  currentPeriod: Period;
  previousPeriod: Period;
  revenue: MetricComparison;
  salesCount: MetricComparison;
  customers: MetricComparison;
  averageTicket: MetricComparison;
  itemsSold: MetricComparison;
  profit: MetricComparison;
}

/** Como a projecao foi calculada. */
export type ProjectionMethod = "WEEKDAY_WEIGHTED" | "DAILY_AVERAGE";
export type TrendDirection = "UP" | "DOWN" | "STABLE";

/**
 * Estimativa de fechamento do periodo.
 * Nunca apresentar como certeza — usar "projeção", "estimativa", "tendência".
 */
export interface Projection {
  period: Period;
  currentRevenue: number;
  currentSales: number;
  daysElapsed: number;
  daysRemaining: number;
  daysTotal: number;

  projectedRevenue: number;
  projectedSales: number;
  dailyAverage: number;
  method: ProjectionMethod;
  /** 0–1: quanto o historico sustenta a projecao. */
  confidence: number;
  confidenceLabel: string;

  previousRevenue: number;
  changePercent: number;
  trendDirection: TrendDirection;

  goal: GoalProgress | null;
}

// --- Insights ---

export type InsightSeverity = "INFO" | "WARNING" | "CRITICAL" | "SUCCESS";

export interface Insight {
  /** Identifica o insight para a tela escolher icone e destino. */
  type: string;
  severity: InsightSeverity;
  /** Emoji sugerido pelo backend. */
  icon: string;
  title: string;
  message: string;
  value: number;
  metric: string;
  /** Rota do frontend que aprofunda o insight; vazio quando nao ha. */
  link: string;
}

export interface Insights {
  period: Period;
  insights: Insight[];
}

// --- Overview ---

export interface AnalyticsOverview {
  period: Period;

  revenue: number;
  profit: number;
  cost: number;
  marginPercent: number;
  salesCount: number;
  itemsSold: number;
  averageTicket: number;
  customerCount: number;
  newCustomers: number;
  cancelledSales: number;
  discountGiven: number;

  comparison: Comparison | null;
  projection: Projection | null;

  peakHour: HourPoint | null;
  bestWeekday: WeekdayPoint | null;

  openTabs: number;
  openTabsTotal: number;
  cashOpenCount: number;
  cashBalance: number;
}
