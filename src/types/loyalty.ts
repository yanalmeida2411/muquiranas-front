/**
 * FIDELIDADE — pontos, recompensas e resgates.
 *
 * Tipado contra `internal/application/dto/loyalty.go`.
 * Pontos sao INTEIROS, nunca dinheiro: `points` e `balance` sao `number` sem
 * casas decimais e nao passam por formatacao de moeda.
 */
import type { DateRangeParams, PaginationParams } from "./api";
import type { EntityRef } from "./common";

/**
 * EARN       — a compra gerou pontos
 * REDEEM     — resgate de recompensa
 * EXPIRE     — os pontos venceram
 * REVERSE    — a venda foi cancelada e os pontos voltaram
 * ADJUSTMENT — correcao manual do administrador
 */
export type LoyaltyTransactionType = "EARN" | "REDEEM" | "EXPIRE" | "REVERSE" | "ADJUSTMENT";

export type RewardType = "PRODUCT" | "DISCOUNT" | "CUSTOM";
export type RedemptionStatus = "PENDING" | "DELIVERED" | "CANCELLED";

export interface LoyaltyAccount {
  customerId: string;
  customerName: string;
  balance: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  createdAt: string;
  updatedAt: string;
}

export interface LoyaltyTransaction {
  id: string;
  customerId: string;
  type: LoyaltyTransactionType;
  /** Carrega o sinal: +100 na compra, -200 no resgate. */
  points: number;
  balanceAfter: number;
  description: string;
  saleId: string | null;
  expiresAt: string | null;
  createdAt: string;
}

/** Referencia enxuta de produto, como o backend devolve em `reward.product`. */
export interface ProductRef {
  id: string;
  name: string;
  sku: string;
}

export interface Reward {
  id: string;
  name: string;
  description: string;
  type: RewardType;
  pointsCost: number;
  productId: string | null;
  product: ProductRef | null;
  /** Em reais; so faz sentido quando `type === "DISCOUNT"`. */
  discountValue: number;
  /** null = recompensa ilimitada. */
  stock: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Redemption {
  id: string;
  rewardId: string;
  /** Snapshot: o nome sobrevive a renomeacao da recompensa. */
  rewardName: string;
  customerId: string;
  customer: (EntityRef & { phone: string }) | null;
  pointsSpent: number;
  status: RedemptionStatus;
  notes: string;
  user: EntityRef | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Regras vigentes do programa, para a tela explicar como se ganha ponto. */
export interface LoyaltyConfig {
  enabled: boolean;
  /** Valor gasto (R$) que corresponde a um bloco de pontos. */
  amountPerPoint: number;
  /** Pontos gerados por bloco. R$ 5 -> 10 pontos. */
  pointsPerUnit: number;
  /** 0 = os pontos nao expiram. */
  expiryDays: number;
}

export interface LoyaltyRankingItem {
  customerId: string;
  customerName: string;
  balance: number;
  earned: number;
  redeemed: number;
}

export interface CreateRewardPayload {
  name: string;
  description?: string;
  type: RewardType;
  pointsCost: number;
  productId?: string | null;
  /** Obrigatorio quando `type === "DISCOUNT"`. */
  discountValue?: number;
  /** Omitir ou null = ilimitada. */
  stock?: number | null;
}

export type UpdateRewardPayload = Partial<CreateRewardPayload> & { isActive?: boolean };

export interface RedeemRewardPayload {
  customerId: string;
  rewardId: string;
  notes?: string;
}

/** Correcao manual do administrador. `points` pode ser negativo. */
export interface AdjustPointsPayload {
  points: number;
  reason: string;
}

export interface RewardListParams extends PaginationParams {
  /** Query param minusculo, conforme o contrato. */
  status?: "active" | "inactive";
}

export interface RedemptionListParams extends PaginationParams {
  customerId?: string;
  status?: RedemptionStatus;
}

export interface LoyaltyTransactionListParams extends PaginationParams, DateRangeParams {
  /** Sem cliente, devolve o extrato do programa inteiro. */
  customerId?: string;
  type?: LoyaltyTransactionType;
}
