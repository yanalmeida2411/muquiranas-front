import { api, toQuery } from "./client";
import type { PaginatedResponse } from "@/types/api";
import type {
  AdjustPointsPayload,
  CreateRewardPayload,
  LoyaltyAccount,
  LoyaltyConfig,
  LoyaltyRankingItem,
  LoyaltyTransaction,
  LoyaltyTransactionListParams,
  RedeemRewardPayload,
  Redemption,
  RedemptionListParams,
  Reward,
  RewardListParams,
  UpdateRewardPayload,
} from "@/types/loyalty";

export const loyaltyApi = {
  /** Regras vigentes do programa (espelham o bloco de fidelidade em /settings). */
  config: () => api.get<LoyaltyConfig>("/loyalty/config"),

  /** Saldo e totais de um cliente. */
  account: (customerId: string) => api.get<LoyaltyAccount>(`/loyalty/customers/${customerId}`),

  /**
   * Extrato de pontos. O endpoint e plano e filtra por `customerId` na query —
   * assim a mesma rota serve o extrato de um cliente e o do programa inteiro.
   */
  transactions: (
    params?: LoyaltyTransactionListParams,
  ): Promise<PaginatedResponse<LoyaltyTransaction>> =>
    api.getPaginated<LoyaltyTransaction>("/loyalty/transactions", toQuery(params)),

  /** Correcao manual do saldo — exclusiva do administrador. */
  adjust: (customerId: string, payload: AdjustPointsPayload) =>
    api.post<LoyaltyAccount>(`/loyalty/customers/${customerId}/adjust`, payload),

  ranking: (params?: { limit?: number }) =>
    api.get<LoyaltyRankingItem[]>("/loyalty/ranking", toQuery(params)),

  // --- Catalogo de recompensas ---

  rewards: (params?: RewardListParams): Promise<PaginatedResponse<Reward>> =>
    api.getPaginated<Reward>("/rewards", toQuery(params)),

  createReward: (payload: CreateRewardPayload) => api.post<Reward>("/rewards", payload),

  updateReward: (id: string, payload: UpdateRewardPayload) =>
    api.patch<Reward>(`/rewards/${id}`, payload),

  removeReward: (id: string) => api.delete<{ message: string }>(`/rewards/${id}`),

  // --- Resgates ---

  redemptions: (params?: RedemptionListParams): Promise<PaginatedResponse<Redemption>> =>
    api.getPaginated<Redemption>("/rewards/redemptions", toQuery(params)),

  /** Debita os pontos e registra o resgate, em uma transacao. */
  redeem: (payload: RedeemRewardPayload) => api.post<Redemption>("/rewards/redeem", payload),

  deliverRedemption: (id: string) => api.post<Redemption>(`/rewards/redemptions/${id}/deliver`),

  /** Cancelar devolve os pontos ao cliente. */
  cancelRedemption: (id: string, reason: string) =>
    api.post<Redemption>(`/rewards/redemptions/${id}/cancel`, { reason }),
};
