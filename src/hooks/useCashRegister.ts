"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { cashApi } from "@/lib/api/cash";
import { salesApi } from "@/lib/api/sales";
import { ApiError } from "@/lib/api/errors";
import { queryKeys, invalidationGroups } from "@/lib/queryKeys";
import { useMutationFeedback } from "./useToastMutation";
import { formatCurrency } from "@/lib/utils/currency";
import { dayKey } from "@/lib/utils/date";
import type { PaymentMethod } from "@/types/common";
import type {
  CashMovementListParams,
  CashMovementPayload,
  CashRegister,
  CashRegisterListParams,
  CloseCashRegisterPayload,
  ManualCashMovementType,
  OpenCashRegisterPayload,
} from "@/types/cash";

/**
 * Turno de caixa aberto do operador logado, ou `null` se nao houver.
 *
 * "Sem caixa aberto" e um estado legitimo — o bar passa a manha inteira assim.
 * Por isso o 404 vira `null` em vez de subir como erro: a tela precisa
 * distinguir "nao tem caixa" de "a chamada falhou", e um erro generico
 * apagaria essa diferenca.
 */
export function useCurrentCashRegister() {
  return useQuery({
    queryKey: queryKeys.cash.current,
    queryFn: async () => {
      try {
        return await cashApi.current();
      } catch (error) {
        if (isNoOpenRegister(error)) return null;
        throw error;
      }
    },
    // A gaveta muda a cada venda em dinheiro; meio minuto mantem o saldo
    // esperado honesto sem martelar a API a noite toda.
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}

/**
 * Historico/listagem de turnos. `GET /cash-registers` e ADMIN-only no backend,
 * entao quem chama passa `enabled: false` para o vendedor em vez de arrancar
 * um 403 previsivel.
 */
/**
 * "Nao ha caixa aberto" chega em mais de uma forma dependendo da versao do
 * backend: 404 puro, ou um erro de dominio com codigo proprio. Todas querem
 * dizer a mesma coisa, e nenhuma pode virar tela de erro — se virar, o botao
 * "Abrir caixa" some justamente quando ele e a unica acao possivel.
 */
function isNoOpenRegister(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  if (error.status === 404) return true;
  return (
    error.code === "NOT_FOUND" ||
    error.code === "CASH_REGISTER_NOT_FOUND" ||
    error.code === "NO_OPEN_CASH_REGISTER" ||
    error.code === "CASH_REGISTER_NOT_OPEN"
  );
}

export function useCashRegisters(params: CashRegisterListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.cash.list(params),
    queryFn: () => cashApi.list(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCashRegister(id: string | null) {
  return useQuery({
    queryKey: queryKeys.cash.detail(id ?? ""),
    queryFn: () => cashApi.get(id as string),
    enabled: Boolean(id),
  });
}

export function useCashMovements(id: string | null, params: CashMovementListParams) {
  return useQuery({
    queryKey: queryKeys.cash.movements(id ?? "", params),
    queryFn: () => cashApi.movements(id as string, params),
    enabled: Boolean(id),
    placeholderData: keepPreviousData,
  });
}

/**
 * Vendas de um turno — o "o que aconteceu neste caixa" do detalhamento.
 *
 * Duas defesas contra o contrato ainda em movimento:
 *
 * 1. Pede `cashRegisterId` a API, mas REFILTRA por `sale.cashRegisterId` antes
 *    de exibir. Se o backend ainda ignorar o parametro, a tela mostra as
 *    vendas certas em vez de despejar as do bar inteiro no turno de alguem.
 * 2. Restringe o periodo aos dias do turno. Isso limita o volume enquanto o
 *    filtro do servidor nao existe — sem isso, uma casa movimentada gastaria
 *    paginas inteiras so para achar as vendas de uma noite.
 *
 * A pagina resultante e a base da CONFERENCIA visual, nunca da soma oficial:
 * quem soma e o backend, em `register.totals`.
 */
export function useCashRegisterSales(
  register: CashRegister | null | undefined,
  options: { paymentMethod?: PaymentMethod; limit?: number; enabled?: boolean } = {},
) {
  const { paymentMethod, limit = 200, enabled = true } = options;
  const id = register?.id ?? null;

  const params = {
    cashRegisterId: id ?? undefined,
    paymentMethod,
    limit,
    page: 1,
    startDate: register ? dayKey(register.openedAt) : undefined,
    endDate: register ? dayKey(register.closedAt ?? new Date()) : undefined,
  };

  return useQuery({
    queryKey: queryKeys.cash.sales(id ?? "", params),
    queryFn: () => salesApi.list(params),
    enabled: enabled && Boolean(id),
    placeholderData: keepPreviousData,
    select: (response) => ({
      ...response,
      data: response.data.filter((sale) => sale.cashRegisterId === id),
    }),
  });
}

export function useOpenCashRegister() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (payload: OpenCashRegisterPayload) => cashApi.open(payload),
    onSuccess: (register) => {
      toast.success(
        `Caixa #${register.registerNumber} aberto com ${formatCurrency(register.openingAmount)}.`,
      );
      invalidate(invalidationGroups.afterCashChange);
    },
    onError: showError,
  });
}

/**
 * Sangria, suprimento e ajuste.
 *
 * Um hook so porque o backend expoe um endpoint so, discriminado pelo `type`.
 * O toast muda conforme a operacao porque, para quem esta no balcao, "sangria"
 * e "suprimento" sao acoes diferentes mesmo compartilhando a mesma rota.
 */
export function useCashMovement() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CashMovementPayload }) =>
      cashApi.addMovement(id, payload),
    onSuccess: (register, variables) => {
      toast.success(`${MOVEMENT_DONE[variables.payload.type]} registrado.`, {
        description: `Esperado na gaveta agora: ${formatCurrency(
          register.totals?.expectedAmount ?? 0,
        )}`,
      });
      invalidate(invalidationGroups.afterCashChange);
    },
    onError: showError,
  });
}

const MOVEMENT_DONE: Record<ManualCashMovementType, string> = {
  WITHDRAWAL: "Sangria",
  SUPPLY: "Suprimento",
  ADJUSTMENT: "Ajuste",
};

/**
 * Fechamento. O toast NAO celebra: se houve diferenca, ela precisa ser lida,
 * nao comemorada — a tela mostra o resumo completo logo em seguida.
 */
export function useCloseCashRegister() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CloseCashRegisterPayload }) =>
      cashApi.close(id, payload),
    onSuccess: (register) => {
      const difference = register.difference ?? 0;
      if (register.differenceKind === "FECHAMENTO_EXATO" || difference === 0) {
        toast.success(`Caixa #${register.registerNumber} fechado. Conferência exata.`);
      } else {
        toast.warning(
          `Caixa #${register.registerNumber} fechado com ${
            difference > 0 ? "sobra" : "falta"
          } de ${formatCurrency(Math.abs(difference))}.`,
        );
      }
      invalidate(invalidationGroups.afterCashChange);
    },
    onError: showError,
  });
}
