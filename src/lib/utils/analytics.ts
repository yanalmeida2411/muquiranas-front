/**
 * Rotulos e formatacao da area de analytics.
 *
 * Os indices de dia da semana seguem o backend: 0 = domingo … 6 = sabado,
 * que e o `EXTRACT(DOW)` do PostgreSQL. Nao reordenar para comecar na segunda
 * sem remapear o indice junto — o array E a chave de lookup.
 */
import { SELECTED_CUSTOM, SELECTED_PREVIOUS } from "@/lib/analytics/comparison";
import type {
  CustomerSegment,
  InsightSeverity,
  ProductAttentionReason,
  TrendDirection,
} from "@/types/analytics";
import type {
  GoalMetric,
  GoalOutcome,
  GoalOutcomeSource,
  GoalPeriod,
  GoalStatus,
} from "@/types/goal";

export const WEEKDAY_LABELS = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
] as const;

export const WEEKDAY_SHORT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"] as const;

export function weekdayLabel(weekday: number): string {
  return WEEKDAY_LABELS[weekday] ?? "—";
}

/** "20h" a partir do bucket inteiro. */
export function hourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}h`;
}

// --- Segmentos de cliente ---

export const SEGMENT_LABELS: Record<CustomerSegment, string> = {
  VIP: "VIP",
  FREQUENT: "Frequente",
  NEW: "Novo",
  AT_RISK: "Em risco",
  INACTIVE: "Inativo",
  RECOVERABLE: "Recuperável",
  OCCASIONAL: "Ocasional",
};

export const SEGMENT_DESCRIPTIONS: Record<CustomerSegment, string> = {
  VIP: "Alto valor gasto e compra recorrente.",
  FREQUENT: "Compra com regularidade.",
  NEW: "Fez a primeira compra há pouco tempo.",
  AT_RISK: "Comprava com regularidade e já passou do intervalo habitual.",
  INACTIVE: "Sem comprar há mais tempo que a janela configurada.",
  RECOVERABLE: "Já gastou bastante, mas sumiu — vale uma abordagem.",
  OCCASIONAL: "Compra de vez em quando, sem padrão.",
};

type BadgeVariant = "neutral" | "accent" | "success" | "warning" | "danger";

export const SEGMENT_VARIANT: Record<CustomerSegment, BadgeVariant> = {
  VIP: "accent",
  FREQUENT: "success",
  NEW: "neutral",
  AT_RISK: "warning",
  INACTIVE: "danger",
  RECOVERABLE: "warning",
  OCCASIONAL: "neutral",
};

// --- Produtos que precisam de atencao ---

export const ATTENTION_REASON_LABELS: Record<ProductAttentionReason, string> = {
  EXPIRING_SOON: "Vence em breve",
  NOT_SELLING: "Sem venda",
  OUT_OF_STOCK: "Sem estoque",
  LOW_STOCK: "Estoque baixo",
  DECLINING: "Em queda",
};

export const ATTENTION_REASON_VARIANT: Record<ProductAttentionReason, BadgeVariant> = {
  EXPIRING_SOON: "warning",
  NOT_SELLING: "neutral",
  OUT_OF_STOCK: "danger",
  LOW_STOCK: "warning",
  DECLINING: "warning",
};

// --- Insights ---

export const INSIGHT_VARIANT: Record<InsightSeverity, BadgeVariant> = {
  INFO: "neutral",
  SUCCESS: "success",
  WARNING: "warning",
  CRITICAL: "danger",
};

// --- Metas ---

export const GOAL_PERIOD_LABELS: Record<GoalPeriod, string> = {
  DAILY: "Diária",
  WEEKLY: "Semanal",
  MONTHLY: "Mensal",
  CUSTOM: "Período livre",
};

export const GOAL_METRIC_LABELS: Record<GoalMetric, string> = {
  REVENUE: "Faturamento",
  PROFIT: "Lucro",
  SALES_COUNT: "Quantidade de vendas",
};

export const GOAL_STATUS_LABELS: Record<GoalStatus, string> = {
  ON_TRACK: "No ritmo",
  AT_RISK: "Em risco",
  ACHIEVED: "Atingida",
  MISSED: "Não atingida",
};

export const GOAL_STATUS_VARIANT: Record<GoalStatus, BadgeVariant> = {
  ON_TRACK: "success",
  AT_RISK: "warning",
  ACHIEVED: "success",
  MISSED: "danger",
};

export const GOAL_PERIODS: GoalPeriod[] = ["DAILY", "WEEKLY", "MONTHLY", "CUSTOM"];

/** Rotulo do encerramento, no historico. */
export const GOAL_OUTCOME_LABELS: Record<GoalOutcome, string> = {
  ACHIEVED: "Atingida",
  MISSED: "Não atingida",
};

export const GOAL_OUTCOME_VARIANT: Record<GoalOutcome, BadgeVariant> = {
  ACHIEVED: "success",
  MISSED: "danger",
};

/** Quem decidiu o encerramento — o calculo ou uma pessoa. */
export const GOAL_OUTCOME_SOURCE_LABELS: Record<GoalOutcomeSource, string> = {
  AUTOMATIC: "pelo sistema",
  MANUAL: "manualmente",
};
export const GOAL_METRICS: GoalMetric[] = ["REVENUE", "PROFIT", "SALES_COUNT"];

/** Metas de contagem nao sao dinheiro — o formatador muda com a metrica. */
export function isMoneyMetric(metric: GoalMetric): boolean {
  return metric === "REVENUE" || metric === "PROFIT";
}

// --- Tendencia ---

export const TREND_LABELS: Record<TrendDirection, string> = {
  UP: "em alta",
  DOWN: "em queda",
  STABLE: "estável",
};

/**
 * Modos de comparacao.
 *
 * Os dois primeiros seguem o PERIODO SELECIONADO na tela e sao calculados no
 * front a partir de `/analytics/overview` (ver lib/analytics/comparison.ts).
 * Vem primeiro porque sao a leitura coerente com o resto da pagina: o filtro de
 * periodo manda nos cartoes, nos graficos e na projecao, e agora manda aqui
 * tambem.
 *
 * Os demais sao janelas de CALENDARIO — o nome do modo ja diz qual periodo ele
 * usa, independente do filtro — e continuam vindo prontos do backend.
 */
export const COMPARISON_MODES: { value: string; label: string }[] = [
  { value: SELECTED_PREVIOUS, label: "Período selecionado × anterior" },
  { value: SELECTED_CUSTOM, label: "Período selecionado × outro período" },
  { value: "TODAY_YESTERDAY", label: "Hoje × ontem" },
  { value: "WEEK_PREVIOUS", label: "Esta semana × anterior" },
  { value: "MONTH_PREVIOUS", label: "Este mês × anterior" },
  { value: "MONTH_SAME_PERIOD", label: "Mesmo período do mês anterior" },
  { value: "YEAR_PREVIOUS", label: "Este ano × ano anterior" },
];
