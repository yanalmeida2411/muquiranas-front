"use client";

import * as React from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { salesApi } from "@/lib/api/sales";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { invalidationGroups } from "@/lib/queryKeys";
import { useOfflineQueueStore } from "@/store/offlineQueueStore";
import { formatSaleNumber } from "@/lib/utils/masks";
import { useOnlineStatus } from "./useOnlineStatus";

/**
 * Sincronização da fila offline.
 *
 * Drena as vendas pendentes uma a uma, em ordem de chegada. Serial, não em
 * paralelo: várias vendas do mesmo produto disputando o mesmo estoque em
 * paralelo produziriam recusas que, enviadas em sequência, não aconteceriam.
 *
 * Reenviar é seguro porque cada entrada carrega a chave de idempotência que o
 * servidor usa para reconhecer a venda. Se a primeira tentativa gravou e só a
 * resposta se perdeu, a segunda recebe a venda original com HTTP 200 em vez de
 * criar uma cópia.
 */
export function useOfflineSync() {
  const { isOnline } = useOnlineStatus();
  const queryClient = useQueryClient();

  const sales = useOfflineQueueStore((state) => state.sales);
  const markSyncing = useOfflineQueueStore((state) => state.markSyncing);
  const markFailed = useOfflineQueueStore((state) => state.markFailed);
  const remove = useOfflineQueueStore((state) => state.remove);

  const [isSyncing, setIsSyncing] = React.useState(false);
  // Trava contra reentrada: o efeito e o botão manual podem disparar juntos.
  const running = React.useRef(false);

  const sync = React.useCallback(async () => {
    if (running.current) return;

    const queue = useOfflineQueueStore.getState().sales.filter((sale) => sale.status !== "failed");
    if (queue.length === 0) return;

    running.current = true;
    setIsSyncing(true);

    let synced = 0;
    let failed = 0;

    for (const entry of queue) {
      markSyncing(entry.id);
      try {
        const sale = await salesApi.create(entry.payload);
        remove(entry.id);
        synced += 1;
        toast.success(`Venda ${formatSaleNumber(sale.saleNumber)} sincronizada.`);
      } catch (error) {
        // Erro de rede: a conexão caiu de novo no meio da drenagem. Continua
        // pendente e a próxima janela de conectividade tenta outra vez.
        if (error instanceof ApiError && error.code === "NETWORK_ERROR") {
          markSyncing(entry.id);
          useOfflineQueueStore.setState((state) => ({
            sales: state.sales.map((sale) =>
              sale.id === entry.id ? { ...sale, status: "pending" } : sale,
            ),
          }));
          break;
        }

        // Erro de negócio (estoque insuficiente, produto inativo): reenviar não
        // resolve. Marca como falha para o operador decidir o que fazer.
        markFailed(entry.id, errorMessage(error));
        failed += 1;
      }
    }

    if (synced > 0) {
      for (const key of invalidationGroups.afterSale) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
    }

    if (failed > 0) {
      toast.error(
        `${failed} venda(s) da fila não puderam ser registradas. Revise a fila offline.`,
        { duration: 8000 },
      );
    }

    running.current = false;
    setIsSyncing(false);
  }, [markSyncing, markFailed, remove, queryClient]);

  // Volta a conexão, drena a fila.
  React.useEffect(() => {
    if (isOnline) void sync();
  }, [isOnline, sync]);

  const pending = sales.filter((sale) => sale.status !== "failed");
  const failedSales = sales.filter((sale) => sale.status === "failed");

  return {
    isOnline,
    isSyncing,
    sync,
    pending,
    failed: failedSales,
    pendingCount: pending.length,
    failedCount: failedSales.length,
  };
}
