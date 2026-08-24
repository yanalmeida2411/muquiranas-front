"use client";

import * as React from "react";
import { AlertTriangle, CloudOff, RefreshCw, Trash2, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils/cn";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDateTime } from "@/lib/utils/date";
import { useOfflineQueueStore } from "@/store/offlineQueueStore";
import { useOfflineSync } from "@/hooks/useOfflineSync";

/**
 * Faixa de status da conexão no PDV.
 *
 * Só aparece quando há algo a dizer: offline, sincronizando ou com vendas na
 * fila. Em operação normal ela não ocupa espaço — o operador não precisa de um
 * selo "online" competindo com o carrinho pela atenção dele.
 */
export function OfflineBanner() {
  const { isOnline, isSyncing, sync, pendingCount, failed, failedCount } = useOfflineSync();
  const clearFailed = useOfflineQueueStore((state) => state.clearFailed);
  const [detailsOpen, setDetailsOpen] = React.useState(false);

  const hasQueue = pendingCount > 0 || failedCount > 0;
  if (isOnline && !hasQueue && !isSyncing) return null;

  return (
    <>
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "flex flex-wrap items-center gap-3 rounded border px-3 py-2 text-sm",
          !isOnline
            ? "border-warning/40 bg-warning/10"
            : failedCount > 0
              ? "border-danger/40 bg-danger/10"
              : "border-border bg-surface-hover",
        )}
      >
        <span className="flex items-center gap-2 font-medium text-text-primary">
          {!isOnline ? (
            <>
              <WifiOff className="h-4 w-4 text-warning" />
              Sem conexão com o servidor
            </>
          ) : isSyncing ? (
            <>
              <Spinner className="h-4 w-4" />
              Sincronizando vendas…
            </>
          ) : (
            <>
              <CloudOff className="h-4 w-4 text-text-muted" />
              Vendas na fila
            </>
          )}
        </span>

        <span className="text-text-secondary">
          {!isOnline
            ? "As vendas continuam sendo registradas e sobem sozinhas quando a conexão voltar. O estoque não é conferido offline."
            : failedCount > 0
              ? "Algumas vendas da fila foram recusadas pelo servidor."
              : "Aguardando envio."}
        </span>

        <span className="ml-auto flex items-center gap-2">
          {pendingCount > 0 ? <Badge variant="warning">{pendingCount} pendente(s)</Badge> : null}
          {failedCount > 0 ? <Badge variant="danger">{failedCount} recusada(s)</Badge> : null}

          {hasQueue ? (
            <Button variant="ghost" size="sm" onClick={() => setDetailsOpen(true)}>
              Ver fila
            </Button>
          ) : null}

          {isOnline && pendingCount > 0 ? (
            <Button variant="secondary" size="sm" loading={isSyncing} onClick={() => void sync()}>
              {isSyncing ? null : <RefreshCw />}
              Sincronizar
            </Button>
          ) : null}
        </span>
      </div>

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Fila offline</DialogTitle>
            <DialogDescription>
              Vendas registradas no balcão que ainda não chegaram ao servidor. Reenviar é seguro —
              cada uma carrega uma chave que impede cobrança duplicada.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-4">
            {failedCount > 0 ? (
              <div className="space-y-2">
                <p className="flex items-center gap-2 text-sm font-medium text-danger">
                  <AlertTriangle className="h-4 w-4" />
                  Recusadas pelo servidor
                </p>
                <ul className="divide-y divide-border/60 rounded border border-danger/30">
                  {failed.map((sale) => (
                    <li key={sale.id} className="space-y-0.5 p-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="tabular text-sm text-text-primary">
                          {formatCurrency(sale.total)} · {sale.itemCount} item(ns)
                        </span>
                        <span className="text-xs text-text-muted">
                          {formatDateTime(sale.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-danger">{sale.lastError}</p>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-text-muted">
                  Motivo comum: o estoque acabou enquanto o PDV estava offline. Ajuste o estoque e
                  lance a venda de novo pelo PDV, ou descarte a entrada se ela não aconteceu.
                </p>
                <Button variant="ghost" size="sm" onClick={clearFailed}>
                  <Trash2 />
                  Descartar recusadas
                </Button>
              </div>
            ) : null}

            {pendingCount > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-medium text-text-primary">Aguardando envio</p>
                <ul className="divide-y divide-border/60 rounded border border-border">
                  {useOfflineQueueStore
                    .getState()
                    .sales.filter((sale) => sale.status !== "failed")
                    .map((sale) => (
                      <li
                        key={sale.id}
                        className="flex items-baseline justify-between gap-3 p-3 text-sm"
                      >
                        <span className="tabular text-text-primary">
                          {formatCurrency(sale.total)} · {sale.itemCount} item(ns)
                        </span>
                        <span className="text-xs text-text-muted">
                          {formatDateTime(sale.createdAt)}
                          {sale.attempts > 0 ? ` · ${sale.attempts} tentativa(s)` : ""}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            ) : null}

            {!hasQueue ? (
              <p className="py-6 text-center text-sm text-text-muted">A fila está vazia.</p>
            ) : null}
          </DialogBody>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setDetailsOpen(false)}>
              Fechar
            </Button>
            {isOnline && pendingCount > 0 ? (
              <Button variant="primary" loading={isSyncing} onClick={() => void sync()}>
                {isSyncing ? null : <RefreshCw />}
                Sincronizar agora
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
