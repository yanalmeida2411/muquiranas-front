"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Ban, CalendarClock, CreditCard, Printer, UserRound, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryError } from "@/components/common/QueryError";
import { SaleStatusBadge } from "@/components/common/StatusBadge";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { ReceiptDialog } from "@/components/receipt/ReceiptDialog";
import { useAuth } from "@/hooks/useAuth";
import { useCancelSale, useSale } from "@/hooks/useSales";
import { formatCurrency, formatInteger, formatQuantity } from "@/lib/utils/currency";
import { formatDateTime } from "@/lib/utils/date";
import { formatSaleNumber } from "@/lib/utils/masks";
import { PAYMENT_METHOD_LABELS, UNKNOWN_CUSTOMER } from "@/lib/utils/labels";

export default function VendaDetalhePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const saleId = params?.id ?? null;

  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [receiptOpen, setReceiptOpen] = React.useState(false);
  const { data: sale, isLoading, isError, error, refetch } = useSale(saleId);
  const cancelSale = useCancelSale();
  const { can } = useAuth();

  if (isError) {
    return <QueryError error={error} onRetry={() => void refetch()} />;
  }

  if (isLoading || !sale) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-56" />
        <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
          <Skeleton className="h-80 rounded-lg" />
          <Skeleton className="h-80 rounded-lg" />
        </div>
      </div>
    );
  }

  // Cancelar venda e exclusivo do administrador: e a operacao que mexe em
  // dinheiro ja registrado e devolve estoque.
  const canCancel = sale.status === "COMPLETED" && can("sales.cancel");

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Venda ${formatSaleNumber(sale.saleNumber)}`}
        description={formatDateTime(sale.createdAt)}
        actions={
          <>
            <Button variant="ghost" onClick={() => router.push("/vendas")}>
              <ArrowLeft />
              Voltar
            </Button>
            <Button variant="secondary" onClick={() => setReceiptOpen(true)}>
              <Printer />
              Cupom
            </Button>
            {canCancel ? (
              <Button variant="danger" onClick={() => setCancelOpen(true)}>
                <Ban />
                Cancelar venda
              </Button>
            ) : null}
          </>
        }
      />

      {sale.status === "CANCELLED" ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-danger/20 bg-danger-subtle px-4 py-3"
        >
          <Ban className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          <div className="text-sm">
            <p className="font-medium text-text-primary">
              Venda cancelada em {formatDateTime(sale.cancelledAt)}
            </p>
            {sale.cancelReason ? (
              <p className="mt-0.5 text-text-secondary">Motivo: {sale.cancelReason}</p>
            ) : null}
            <p className="mt-0.5 text-text-muted">O estoque dos itens foi devolvido.</p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Itens da venda</CardTitle>
            <Badge variant="neutral">
              {sale.items.length} {sale.items.length === 1 ? "item" : "itens"}
            </Badge>
          </CardHeader>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface/50">
                  <th className="px-5 py-2 text-left text-xs font-medium uppercase tracking-wide text-text-secondary">
                    Produto
                  </th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wide text-text-secondary">
                    Qtd.
                  </th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wide text-text-secondary">
                    Unitário
                  </th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wide text-text-secondary">
                    Desconto
                  </th>
                  <th className="px-5 py-2 text-right text-xs font-medium uppercase tracking-wide text-text-secondary">
                    Subtotal
                  </th>
                </tr>
              </thead>
              <tbody>
                {sale.items.map((item) => (
                  <tr key={item.id} className="border-t border-border/50">
                    <td className="max-w-0 px-5 py-3">
                      <span className="block truncate text-text-primary">{item.productName}</span>
                      <span className="block truncate font-mono text-[11px] text-text-muted">
                        {item.productSku}
                      </span>
                    </td>
                    <td className="tabular whitespace-nowrap px-3 py-3 text-right text-text-secondary">
                      {formatQuantity(item.quantity)}
                    </td>
                    <td className="tabular whitespace-nowrap px-3 py-3 text-right text-text-secondary">
                      {formatCurrency(item.unitPrice)}
                    </td>
                    <td className="tabular whitespace-nowrap px-3 py-3 text-right">
                      {item.discountAmount > 0 ? (
                        <span className="text-success">−{formatCurrency(item.discountAmount)}</span>
                      ) : (
                        <span className="text-text-muted">—</span>
                      )}
                    </td>
                    <td className="tabular whitespace-nowrap px-5 py-3 text-right font-medium text-text-primary">
                      {formatCurrency(item.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-1.5 border-t border-border px-5 py-4 text-sm">
            <div className="flex justify-between text-text-secondary">
              <span>Subtotal</span>
              <span className="tabular">{formatCurrency(sale.subtotal)}</span>
            </div>
            {sale.discountAmount > 0 ? (
              <div className="flex justify-between text-success">
                <span>Desconto{sale.discountType === "PERCENT" ? ` (${sale.discount}%)` : ""}</span>
                <span className="tabular">−{formatCurrency(sale.discountAmount)}</span>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between border-t border-border pt-2">
              <span className="font-medium text-text-primary">Total</span>
              <span className="tabular text-2xl font-bold text-text-primary">
                {formatCurrency(sale.total)}
              </span>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Informações</CardTitle>
              <SaleStatusBadge status={sale.status} />
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <div className="flex items-start gap-2">
                  <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                  <div className="min-w-0">
                    <dt className="text-xs text-text-muted">Cliente</dt>
                    <dd className="truncate">
                      {sale.customer ? (
                        <Link
                          href={`/clientes/${sale.customer.id}`}
                          className="text-accent hover:underline"
                        >
                          {sale.customer.name}
                        </Link>
                      ) : (
                        <span className="italic text-text-secondary">{UNKNOWN_CUSTOMER}</span>
                      )}
                    </dd>
                  </div>
                </div>

                {/* Venda compartilhada: quem dividiu e quanto cada um recebeu
                    de pontos. O numero vem do rateio congelado no backend, nao
                    de uma conta refeita aqui — se a regra do Clube mudar, o
                    historico continua contando a verdade daquele dia. */}
                {sale.participants.length > 0 ? (
                  <div className="flex items-start gap-2">
                    <Users className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                    <div className="min-w-0 flex-1">
                      <dt className="text-xs text-text-muted">
                        Venda compartilhada · {sale.participants.length} clientes
                      </dt>
                      <dd className="mt-1 space-y-1">
                        {sale.participants.map((participant) => (
                          <div
                            key={participant.customerId}
                            className="flex items-baseline justify-between gap-2"
                          >
                            <Link
                              href={`/clientes/${participant.customerId}`}
                              className="min-w-0 truncate text-accent hover:underline"
                            >
                              {participant.customerName}
                            </Link>
                            {participant.pointsEarned > 0 ? (
                              <span className="tabular shrink-0 text-xs text-text-secondary">
                                {formatInteger(participant.pointsEarned)} pts
                              </span>
                            ) : null}
                          </div>
                        ))}
                      </dd>
                    </div>
                  </div>
                ) : null}

                <div className="flex items-start gap-2">
                  <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                  <div>
                    <dt className="text-xs text-text-muted">Pagamento</dt>
                    <dd className="text-text-primary">
                      {PAYMENT_METHOD_LABELS[sale.paymentMethod]}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                  <div>
                    <dt className="text-xs text-text-muted">Registrada em</dt>
                    <dd className="tabular text-text-primary">
                      {formatDateTime(sale.completedAt ?? sale.createdAt)}
                    </dd>
                  </div>
                </div>

                <div className="border-t border-border pt-3">
                  <dt className="text-xs text-text-muted">Operador</dt>
                  <dd className="text-text-primary">{sale.user?.name ?? "—"}</dd>
                </div>

                {sale.notes ? (
                  <div className="border-t border-border pt-3">
                    <dt className="text-xs text-text-muted">Observação</dt>
                    <dd className="mt-1 text-text-secondary">{sale.notes}</dd>
                  </div>
                ) : null}
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={`Cancelar venda ${formatSaleNumber(sale.saleNumber)}?`}
        description="O estoque de todos os itens será devolvido. A venda permanece no histórico como cancelada."
        confirmLabel="Cancelar venda"
        cancelLabel="Voltar"
        requireReason
        reasonLabel="Motivo do cancelamento"
        reasonPlaceholder="Ex: cliente desistiu, erro de lançamento..."
        loading={cancelSale.isPending}
        onConfirm={async (reason) => {
          if (!reason) return;
          await cancelSale.mutateAsync({ id: sale.id, reason }).catch(() => undefined);
          setCancelOpen(false);
        }}
      />

      <ReceiptDialog sale={sale} open={receiptOpen} onOpenChange={setReceiptOpen} />
    </div>
  );
}
