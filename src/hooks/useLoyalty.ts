"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { loyaltyApi } from "@/lib/api/loyalty";
import { queryKeys, invalidationGroups } from "@/lib/queryKeys";
import { useMutationFeedback } from "./useToastMutation";
import { formatPoints } from "@/lib/utils/loyalty";
import type {
  AdjustPointsPayload,
  CreateRewardPayload,
  LoyaltyTransactionListParams,
  RedeemRewardPayload,
  RedemptionListParams,
  RewardListParams,
  UpdateRewardPayload,
} from "@/types/loyalty";

export function useLoyaltyConfig() {
  return useQuery({
    queryKey: queryKeys.loyalty.config,
    queryFn: () => loyaltyApi.config(),
    // As regras do programa mudam raramente; nao vale refazer a cada tela.
    staleTime: 5 * 60_000,
  });
}

export function useLoyaltyAccount(customerId: string | null) {
  return useQuery({
    queryKey: queryKeys.loyalty.account(customerId ?? ""),
    queryFn: () => loyaltyApi.account(customerId as string),
    enabled: Boolean(customerId),
  });
}

/**
 * Extrato de pontos.
 * Sem `customerId` devolve o extrato do programa inteiro — a mesma rota serve
 * o perfil do cliente e a tela de fidelidade.
 */
export function useLoyaltyTransactions(params: LoyaltyTransactionListParams) {
  return useQuery({
    queryKey: queryKeys.loyalty.transactions(params),
    queryFn: () => loyaltyApi.transactions(params),
    placeholderData: keepPreviousData,
  });
}

export function useLoyaltyRanking(limit = 10) {
  return useQuery({
    queryKey: queryKeys.loyalty.ranking({ limit }),
    queryFn: () => loyaltyApi.ranking({ limit }),
    staleTime: 60_000,
  });
}

export function useRewards(params: RewardListParams) {
  return useQuery({
    queryKey: queryKeys.loyalty.rewards(params),
    queryFn: () => loyaltyApi.rewards(params),
    placeholderData: keepPreviousData,
  });
}

export function useRedemptions(params: RedemptionListParams) {
  return useQuery({
    queryKey: queryKeys.loyalty.redemptions(params),
    queryFn: () => loyaltyApi.redemptions(params),
    placeholderData: keepPreviousData,
  });
}

export function useCreateReward() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (payload: CreateRewardPayload) => loyaltyApi.createReward(payload),
    onSuccess: (reward) => {
      toast.success(`Recompensa "${reward.name}" criada.`);
      invalidate([queryKeys.loyalty.all]);
    },
    onError: showError,
  });
}

export function useUpdateReward() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateRewardPayload }) =>
      loyaltyApi.updateReward(id, payload),
    onSuccess: (reward) => {
      toast.success(`Recompensa "${reward.name}" atualizada.`);
      invalidate([queryKeys.loyalty.all]);
    },
    onError: showError,
  });
}

export function useDeleteReward() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (id: string) => loyaltyApi.removeReward(id),
    onSuccess: () => {
      toast.success("Recompensa removida.");
      invalidate([queryKeys.loyalty.all]);
    },
    onError: showError,
  });
}

/** Resgate: debita os pontos do cliente e registra a entrega. */
export function useRedeemReward() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (payload: RedeemRewardPayload) => loyaltyApi.redeem(payload),
    onSuccess: (redemption) => {
      toast.success(`"${redemption.rewardName}" resgatado.`, {
        description: `${formatPoints(redemption.pointsSpent)} debitados de ${
          redemption.customer?.name ?? "cliente"
        }.`,
      });
      invalidate(invalidationGroups.afterLoyaltyChange);
    },
    onError: showError,
  });
}

export function useDeliverRedemption() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (id: string) => loyaltyApi.deliverRedemption(id),
    onSuccess: () => {
      toast.success("Resgate marcado como entregue.");
      invalidate(invalidationGroups.afterLoyaltyChange);
    },
    onError: showError,
  });
}

export function useCancelRedemption() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      loyaltyApi.cancelRedemption(id, reason),
    onSuccess: (redemption) => {
      toast.success(`Resgate cancelado. ${formatPoints(redemption.pointsSpent)} devolvidos.`);
      invalidate(invalidationGroups.afterLoyaltyChange);
    },
    onError: showError,
  });
}

/** Correcao manual do saldo — exclusiva do administrador. */
export function useAdjustPoints() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ customerId, payload }: { customerId: string; payload: AdjustPointsPayload }) =>
      loyaltyApi.adjust(customerId, payload),
    onSuccess: (account) => {
      toast.success(`Saldo ajustado para ${formatPoints(account.balance)}.`);
      invalidate(invalidationGroups.afterLoyaltyChange);
    },
    onError: showError,
  });
}
