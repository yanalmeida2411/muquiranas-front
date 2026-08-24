"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { uuid } from "@/lib/utils/id";
import type { CreateSalePayload } from "@/types/sale";

/**
 * FILA OFFLINE DO PDV
 *
 * O que pode ser enfileirado e o que não pode
 * -------------------------------------------
 * Só **registro de venda** entra na fila. A escolha não é de conveniência:
 *
 * - Venda pode esperar porque a chave de idempotência garante que reenviar não
 *   cobra duas vezes. O dinheiro já foi recebido no balcão; o registro é o que
 *   está atrasado.
 * - **Estoque** não pode. Vender offline significa vender sem saber o saldo
 *   real. O sistema aceita, mas não finge que verificou: a venda vai para a
 *   fila marcada como não conferida e, na sincronização, o servidor pode
 *   recusar por `INSUFFICIENT_STOCK`. Essa recusa aparece para o operador
 *   resolver — o que é honesto e recuperável. O contrário (deixar o estoque
 *   mentir) não é.
 * - **Fechamento de caixa, ajuste de estoque, cancelamento e resgate de pontos**
 *   nunca entram na fila. São operações de conferência e de saldo: executá-las
 *   contra um estado desatualizado produziria um número errado que ninguém
 *   depois consegue auditar.
 *
 * A fila mora no localStorage. Se o navegador fechar no meio do movimento, as
 * vendas pendentes continuam lá na próxima abertura.
 */

export type QueuedSaleStatus = "pending" | "syncing" | "failed";

export interface QueuedSale {
  /** Igual à `idempotencyKey` do payload — é o que dedupe no servidor. */
  id: string;
  payload: CreateSalePayload;
  /** Quando o operador fechou a venda no balcão, não quando ela sincronizou. */
  createdAt: string;
  status: QueuedSaleStatus;
  attempts: number;
  /** Mensagem da última falha, para o operador saber o que resolver. */
  lastError: string | null;
  /** Total calculado no cliente — só para exibir na fila. */
  total: number;
  itemCount: number;
}

interface OfflineQueueState {
  sales: QueuedSale[];

  enqueue: (payload: CreateSalePayload, total: number, itemCount: number) => QueuedSale;
  markSyncing: (id: string) => void;
  markFailed: (id: string, error: string) => void;
  remove: (id: string) => void;
  clearFailed: () => void;
}

export const useOfflineQueueStore = create<OfflineQueueState>()(
  persist(
    (set) => ({
      sales: [],

      enqueue(payload, total, itemCount) {
        // A chave de idempotência é o id da entrada: enfileirar a mesma venda
        // duas vezes (clique duplo) sobrescreve em vez de duplicar.
        const id = payload.idempotencyKey ?? uuid();
        const entry: QueuedSale = {
          id,
          payload: { ...payload, idempotencyKey: id },
          createdAt: new Date().toISOString(),
          status: "pending",
          attempts: 0,
          lastError: null,
          total,
          itemCount,
        };

        set((state) => ({
          sales: [...state.sales.filter((sale) => sale.id !== id), entry],
        }));
        return entry;
      },

      markSyncing(id) {
        set((state) => ({
          sales: state.sales.map((sale) =>
            sale.id === id ? { ...sale, status: "syncing", attempts: sale.attempts + 1 } : sale,
          ),
        }));
      },

      markFailed(id, error) {
        set((state) => ({
          sales: state.sales.map((sale) =>
            sale.id === id ? { ...sale, status: "failed", lastError: error } : sale,
          ),
        }));
      },

      remove(id) {
        set((state) => ({ sales: state.sales.filter((sale) => sale.id !== id) }));
      },

      clearFailed() {
        set((state) => ({ sales: state.sales.filter((sale) => sale.status !== "failed") }));
      },
    }),
    {
      name: "muquiranas.offline-queue",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ sales: state.sales }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // Uma venda que ficou em "syncing" quando a aba morreu não está
        // sincronizando mais: volta para pendente para ser tentada de novo.
        // Reenviar é seguro — a chave de idempotência resolve.
        state.sales = state.sales.map((sale) =>
          sale.status === "syncing" ? { ...sale, status: "pending" } : sale,
        );
      },
    },
  ),
);

export const selectPendingCount = (state: OfflineQueueState) =>
  state.sales.filter((sale) => sale.status !== "failed").length;

export const selectFailedCount = (state: OfflineQueueState) =>
  state.sales.filter((sale) => sale.status === "failed").length;
