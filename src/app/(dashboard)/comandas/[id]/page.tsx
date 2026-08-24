"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRightLeft,
  Ban,
  CheckCircle2,
  NotepadText,
  Trash2,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { KeyHint } from "@/components/common/KeyHint";
import { QuantityStepper } from "@/components/common/QuantityStepper";
import { TabStatusBadge } from "@/components/common/StatusBadge";
import { ProductSearch } from "@/components/pdv/ProductSearch";
import { UNAVAILABLE_MESSAGES, unavailableReason } from "@/components/pdv/productAvailability";
import { TabsModulePending } from "@/components/tabs/ModulePending";
import { CloseTabDialog } from "@/components/tabs/CloseTabDialog";
import { SplitBillDialog } from "@/components/tabs/SplitBillDialog";
import { TransferItemDialog } from "@/components/tabs/TransferItemDialog";
import { useHotkeys } from "@/hooks/useHotkeys";
import {
  useAddTabItem,
  useCancelTab,
  useRemoveTabItem,
  useTab,
  useUpdateTabItem,
} from "@/hooks/useTabs";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDateTime, formatElapsed } from "@/lib/utils/date";
import { TAB_TYPE_LABELS } from "@/lib/utils/labels";
import { cn } from "@/lib/utils/cn";
import type { Product } from "@/types/product";
import type { TabItem } from "@/types/tab";

export default function ComandaDetalhePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const tabId = params?.id ?? null;
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const [closeOpen, setCloseOpen] = React.useState(false);
  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [splitOpen, setSplitOpen] = React.useState(false);
  const [transferring, setTransferring] = React.useState<TabItem | null>(null);

  const { data: tab, isLoading, isError, error, refetch } = useTab(tabId);

  const addItem = useAddTabItem();
  const updateItem = useUpdateTabItem();
  const removeItem = useRemoveTabItem();
  const cancelTab = useCancelTab();

  const isOpen = tab?.status === "OPEN";

  React.useEffect(() => {
    if (isOpen) searchInputRef.current?.focus();
  }, [isOpen]);

  const cartQuantities = React.useMemo(
    () => Object.fromEntries((tab?.items ?? []).map((item) => [item.productId, item.quantity])),
    [tab?.items],
  );

  const handlePick = React.useCallback(
    (product: Product) => {
      if (!tab) return;
      const reason = unavailableReason(product);
      if (reason) {
        toast.error(UNAVAILABLE_MESSAGES[reason]);
        return;
      }
      addItem.mutate({ id: tab.id, payload: { productId: product.id, quantity: 1 } });
    },
    [tab, addItem],
  );

  useHotkeys({
    F2: () => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    },
    F12: () => {
      if (isOpen && (tab?.itemCount ?? 0) > 0) setCloseOpen(true);
    },
  });

  if (isError) {
    return <TabsModulePending error={error} onRetry={() => void refetch()} />;
  }

  if (isLoading || !tab) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-56" />
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <Skeleton className="h-96 rounded-lg" />
          <Skeleton className="h-96 rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={tab.label}
        description={
          tab.status === "OPEN"
            ? `Comanda #${String(tab.tabNumber).padStart(4, "0")} · aberta há ${formatElapsed(tab.openedAt)}`
            : `Comanda #${String(tab.tabNumber).padStart(4, "0")} · ${formatDateTime(tab.closedAt ?? tab.cancelledAt)}`
        }
        actions={
          <>
            <Button variant="ghost" onClick={() => router.push("/comandas")}>
              <ArrowLeft />
              Voltar
            </Button>
            {isOpen ? (
              <>
                <Button variant="danger" onClick={() => setCancelOpen(true)}>
                  <Ban />
                  Cancelar
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setSplitOpen(true)}
                  disabled={tab.itemCount === 0}
                  title={tab.itemCount === 0 ? "Lance ao menos um item" : undefined}
                >
                  <Users />
                  Dividir
                </Button>
                <Button
                  variant="success"
                  onClick={() => setCloseOpen(true)}
                  disabled={tab.itemCount === 0}
                  title={tab.itemCount === 0 ? "Lance ao menos um item" : undefined}
                >
                  <CheckCircle2 />
                  Fechar comanda
                  <KeyHint className="border-success-fg/30 bg-success-fg/15 text-success-fg/80">
                    F12
                  </KeyHint>
                </Button>
              </>
            ) : null}
          </>
        }
      />

      {tab.status === "CLOSED" ? (
        <div className="flex items-start gap-3 rounded-lg border border-success/20 bg-success-subtle px-4 py-3">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
          <div className="text-sm">
            <p className="font-medium text-text-primary">
              Comanda fechada em {formatDateTime(tab.closedAt)}
            </p>
            {tab.saleId ? (
              <button
                type="button"
                onClick={() => router.push(`/vendas/${tab.saleId}`)}
                className="mt-0.5 text-accent hover:underline"
              >
                Ver venda #{String(tab.saleNumber ?? 0).padStart(4, "0")}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {tab.status === "CANCELLED" ? (
        <div className="flex items-start gap-3 rounded-lg border border-danger/20 bg-danger-subtle px-4 py-3">
          <Ban className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          <div className="text-sm">
            <p className="font-medium text-text-primary">
              Comanda cancelada em {formatDateTime(tab.cancelledAt)}
            </p>
            {tab.cancelReason ? (
              <p className="mt-0.5 text-text-secondary">Motivo: {tab.cancelReason}</p>
            ) : null}
            <p className="mt-0.5 text-text-muted">O estoque dos itens foi devolvido.</p>
          </div>
        </div>
      ) : null}

      <div className={cn("grid gap-4", isOpen && "lg:grid-cols-[3fr_2fr]")}>
        {isOpen ? (
          <section
            className="min-h-[420px] rounded-lg border border-border bg-pdv-bg p-4"
            aria-label="Busca de produtos"
          >
            <ProductSearch
              onPick={handlePick}
              cartQuantities={cartQuantities}
              inputRef={searchInputRef}
            />
          </section>
        ) : null}

        <Card className="flex flex-col">
          <CardHeader>
            <div className="flex items-center gap-2">
              <NotepadText className="h-4 w-4 text-text-secondary" />
              <CardTitle>
                Itens
                {tab.itemCount > 0 ? (
                  <span className="ml-1.5 font-normal text-text-muted">· {tab.itemCount}</span>
                ) : null}
              </CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline">{TAB_TYPE_LABELS[tab.type]}</Badge>
              <TabStatusBadge status={tab.status} />
            </div>
          </CardHeader>

          {tab.items.length === 0 ? (
            <div className="flex flex-1 items-center justify-center">
              <EmptyState
                icon={<NotepadText />}
                title="Nenhum item lançado"
                description={
                  isOpen
                    ? "Busque um produto ao lado para lançar na comanda."
                    : "Esta comanda foi encerrada sem itens."
                }
                compact
              />
            </div>
          ) : (
            <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-3">
              {tab.items.map((item) => (
                <li key={item.id} className="rounded-lg border border-border/70 bg-pdv-item p-3">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-text-primary">
                        {item.productName}
                      </p>
                      <p className="font-mono text-[11px] text-text-muted">{item.productSku}</p>
                    </div>

                    {isOpen ? (
                      <div className="-mr-1 -mt-1 flex shrink-0">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Transferir ${item.productName} para outra comanda`}
                          onClick={() => setTransferring(item)}
                        >
                          <ArrowRightLeft />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Remover ${item.productName}`}
                          className="hover:bg-danger/10 hover:text-danger"
                          onClick={() => removeItem.mutate({ id: tab.id, itemId: item.id })}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    {isOpen ? (
                      <QuantityStepper
                        value={item.quantity}
                        size="sm"
                        label={`Quantidade de ${item.productName}`}
                        onChange={(quantity) =>
                          updateItem.mutate({
                            id: tab.id,
                            itemId: item.id,
                            payload: { quantity },
                          })
                        }
                      />
                    ) : (
                      <span className="tabular text-sm text-text-secondary">{item.quantity} ×</span>
                    )}

                    <span className="tabular text-xs text-text-muted">
                      {formatCurrency(item.unitPrice)}
                    </span>
                  </div>

                  <div className="mt-2 flex items-baseline justify-between border-t border-border/50 pt-2">
                    {item.discountAmount > 0 ? (
                      <span className="tabular text-xs text-success">
                        −{formatCurrency(item.discountAmount)}
                      </span>
                    ) : (
                      <span />
                    )}
                    <span className="tabular text-sm font-semibold text-text-primary">
                      {formatCurrency(item.subtotal)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <CardContent className="border-t border-border pt-4">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between text-text-secondary">
                <dt>Subtotal</dt>
                <dd className="tabular">{formatCurrency(tab.subtotal)}</dd>
              </div>
              {tab.discountAmount > 0 ? (
                <div className="flex justify-between text-success">
                  <dt>Desconto</dt>
                  <dd className="tabular">−{formatCurrency(tab.discountAmount)}</dd>
                </div>
              ) : null}
              {tab.serviceFee > 0 ? (
                <div className="flex justify-between text-text-secondary">
                  <dt>Taxa de serviço</dt>
                  <dd className="tabular">+{formatCurrency(tab.serviceFee)}</dd>
                </div>
              ) : null}
              <div className="flex items-baseline justify-between border-t border-border pt-2">
                <dt className="font-medium text-text-primary">Total</dt>
                <dd className="tabular text-2xl font-bold text-text-primary">
                  {formatCurrency(tab.total)}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      <SplitBillDialog tab={tab} open={splitOpen} onOpenChange={setSplitOpen} />

      <TransferItemDialog tab={tab} item={transferring} onClose={() => setTransferring(null)} />

      <CloseTabDialog
        open={closeOpen}
        onOpenChange={setCloseOpen}
        tab={tab}
        defaultServiceFeePercent={10}
        onClosed={() => refetch()}
      />

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={`Cancelar ${tab.label}?`}
        description="Todos os itens voltam para o estoque e a comanda é encerrada sem gerar venda."
        confirmLabel="Cancelar comanda"
        cancelLabel="Voltar"
        requireReason
        reasonLabel="Motivo do cancelamento"
        reasonPlaceholder="Ex: cliente foi embora, comanda aberta por engano..."
        loading={cancelTab.isPending}
        onConfirm={async (reason) => {
          if (!reason) return;
          await cancelTab.mutateAsync({ id: tab.id, reason }).catch(() => undefined);
          setCancelOpen(false);
        }}
      />
    </div>
  );
}
