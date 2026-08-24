/**
 * Formatacao e rotulos do programa de fidelidade.
 *
 * Ponto NAO e dinheiro: nunca formatar com `formatCurrency`. O separador de
 * milhar ajuda a ler 1.250 pontos, mas casas decimais nao existem aqui.
 */
import type {
  LoyaltyConfig,
  LoyaltyTransactionType,
  RedemptionStatus,
  RewardType,
} from "@/types/loyalty";

export function formatPoints(points: number): string {
  const rounded = Math.round(points);
  const absolute = Math.abs(rounded).toLocaleString("pt-BR");
  return `${absolute} ${Math.abs(rounded) === 1 ? "ponto" : "pontos"}`;
}

/** Versao curta para tabela e badge: "1.250 pts". */
export function formatPointsShort(points: number): string {
  return `${Math.round(points).toLocaleString("pt-BR")} pts`;
}

/** Com sinal explicito, para o extrato: "+100 pts" / "−200 pts". */
export function formatPointsSigned(points: number): string {
  const rounded = Math.round(points);
  if (rounded === 0) return "0 pts";
  const sign = rounded > 0 ? "+" : "−";
  return `${sign}${Math.abs(rounded).toLocaleString("pt-BR")} pts`;
}

export const LOYALTY_TRANSACTION_LABELS: Record<LoyaltyTransactionType, string> = {
  EARN: "Pontos por compra",
  REDEEM: "Resgate",
  EXPIRE: "Expiração",
  REVERSE: "Estorno de venda cancelada",
  ADJUSTMENT: "Ajuste manual",
};

export const REWARD_TYPE_LABELS: Record<RewardType, string> = {
  PRODUCT: "Produto",
  DISCOUNT: "Desconto",
  CUSTOM: "Personalizada",
};

export const REWARD_TYPES: RewardType[] = ["PRODUCT", "DISCOUNT", "CUSTOM"];

export const REDEMPTION_STATUS_LABELS: Record<RedemptionStatus, string> = {
  PENDING: "Pendente",
  DELIVERED: "Entregue",
  CANCELLED: "Cancelado",
};

/**
 * A regra do programa em uma frase, do jeito que o operador explica no balcao:
 * "A cada R$ 5 gastos, o cliente ganha 10 pontos."
 */
export function describeEarnRule(config: LoyaltyConfig | undefined): string {
  if (!config) return "—";
  const amount = config.amountPerPoint.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  return `A cada ${amount} gastos, o cliente ganha ${formatPoints(config.pointsPerUnit)}.`;
}

/** "Os pontos expiram em 365 dias." ou a informacao de que nao expiram. */
export function describeExpiryRule(config: LoyaltyConfig | undefined): string {
  if (!config) return "—";
  if (config.expiryDays <= 0) return "Os pontos não expiram.";
  return `Os pontos expiram ${config.expiryDays} dias após serem gerados.`;
}

/**
 * Quantos pontos uma compra de X reais gera, pela regra vigente.
 * Usado para mostrar ao operador o ganho antes de fechar a venda.
 */
export function pointsForAmount(amount: number, config: LoyaltyConfig | undefined): number {
  if (!config?.enabled || config.amountPerPoint <= 0) return 0;
  // Blocos completos: R$ 9 com regra de R$ 5 gera um bloco, nao 1,8.
  return Math.floor(amount / config.amountPerPoint) * config.pointsPerUnit;
}
