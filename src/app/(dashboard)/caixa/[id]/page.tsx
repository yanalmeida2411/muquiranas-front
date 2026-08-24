"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowLeft, Lock, Receipt, ShieldOff, Wallet } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable } from "@/components/common/DataTable";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { SaleStatusBadge } from "@/components/common/StatusBadge";
import { CashMovementsTable } from "@/components/cash/CashMovementsTable";
import { CashCell, CashDrawerSummary } from "@/components/cash/CashDrawerSummary";
import { DifferenceCallout } from "@/components/cash/DifferenceCallout";
import { PaymentBreakdown } from "@/components/cash/PaymentBreakdown";
import { useAuth } from "@/hooks/useAuth";
import { useCashMovements, useCashRegister, useCashRegisterSales } from "@/hooks/useCashRegister";
import { sumSalesByMethod } from "@/lib/cash/breakdown";
import { formatCurrency, formatInteger } from "@/lib/utils/currency";
import { formatDate, formatElapsed, formatTime } from "@/lib/utils/date";
import { formatSaleNumber } from "@/lib/utils/masks";
import {
  CASH_STATUS_LABELS,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  UNKNOWN_CUSTOMER,
} from "@/lib/utils/labels";
import type { CashRegister } from "@/types/cash";
import type { PaymentMethod } from "@/types/common";
import type { Sale } from "@/types/sale";

/** Quantas vendas do turno a tela carrega de uma vez. */
const SALES_LIMIT = 200;

/**
 * Detalhamento de um caixa — "o que aconteceu neste turno?".
 *
 * Tela de conferencia, nao de operacao: nada aqui altera o caixa. Existe para
 * o ADMIN responder, sobre um turno qualquer (aberto ou fechado), quanto
 * entrou em cada forma de pagamento, quais vendas geraram esses valores e
 * como terminou a contagem da gaveta.
 */
export default function CaixaDetalhePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const registerId = params?.id ?? null;

  const { user, can, hydrated } = useAuth();
  const { data: register, isLoading, isError, error, refetch } = useCashRegister(registerId);

  if (isError) {
    return <QueryError error={error} onRetry={() => void refetch()} />;
  }

  if (!hydrated || isLoading || !register) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-40 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  /*
   * O vendedor so entra no PROPRIO turno.
   *
   * O historico de caixas (`cash.history`) e do ADMIN, mas barrar aqui pelo
   * perfil deixaria o vendedor sem conseguir revisar o caixa dele — que ele ja
   * ve inteiro na tela principal. Quem decide de fato e o backend: ele responde
   * 403 no turno de outro operador.
   */
  const isOwner = Boolean(user?.id) && user?.id === register.userId;
  // Quem ve turno alheio e quem tem `cash.history` — o mesmo recorte de
  // GET /cash-registers no backend. Ver a tela de caixa.
  if (!can("cash.history") && !isOwner) {
    return (
      <Card>
        <EmptyState
          icon={<ShieldOff />}
          title="Este caixa não é seu"
          description="Você pode consultar apenas o próprio turno. Peça a um administrador o histórico dos demais caixas."
          action={
            <Button variant="secondary" asChild>
              <Link href="/caixa">Voltar para o caixa</Link>
            </Button>
          }
        />
      </Card>
    );
  }

  const isOpen = register.status === "OPEN";

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Caixa #${register.registerNumber}`}
        description={`${register.user?.name ?? "—"} · aberto em ${formatDate(
          register.openedAt,
        )} às ${formatTime(register.openedAt)}`}
        actions={
          <Button variant="ghost" onClick={() => router.push("/caixa")}>
            <ArrowLeft />
            Voltar
          </Button>
        }
      />

      <RegisterInfo register={register} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-text-muted" />
            Resumo financeiro
          </CardTitle>
          <Badge variant="neutral">
            {formatInteger(register.totals?.salesCount ?? 0)} venda(s)
          </Badge>
        </CardHeader>
        <CardContent>
          <PaymentBreakdown totals={register.totals} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dinheiro — gaveta e conferência</CardTitle>
          {isOpen ? <Badge variant="accent">Turno em andamento</Badge> : null}
        </CardHeader>
        <CardContent className="space-y-4">
          <CashDrawerSummary register={register} />

          {isOpen ? (
            <div className="grid gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-2">
              <CashCell
                label="Esperado na gaveta agora"
                value={formatCurrency(register.totals?.expectedAmount ?? register.openingAmount)}
                hint="Só dinheiro em espécie"
              />
              <CashCell
                label="Tempo de turno"
                value={formatElapsed(register.openedAt)}
                hint="A conferência acontece no fechamento"
              />
            </div>
          ) : (
            <>
              <div className="grid gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-3">
                <CashCell
                  label="Valor esperado"
                  value={formatCurrency(register.expectedAmount ?? 0)}
                  hint="Calculado pelo sistema"
                />
                <CashCell
                  label="Valor informado"
                  value={formatCurrency(register.countedAmount ?? 0)}
                  hint="Contado pelo operador"
                />
                <CashCell label="Diferença" value={formatCurrency(register.difference ?? 0)} />
              </div>
              <DifferenceCallout
                difference={register.difference ?? 0}
                kind={register.differenceKind}
              />
            </>
          )}

          <p className="text-xs text-text-muted">
            Pix, crédito e débito não entram nesta conferência — são valores eletrônicos registrados
            nas vendas, não dinheiro disponível na gaveta.
          </p>
        </CardContent>
      </Card>

      <RegisterSales register={register} />

      <RegisterMovements register={register} />
    </div>
  );
}

/** Identificacao do turno: quem, quando, como terminou. */
function RegisterInfo({ register }: { register: CashRegister }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Informações do caixa</CardTitle>
        <Badge variant={register.status === "OPEN" ? "accent" : "neutral"}>
          {CASH_STATUS_LABELS[register.status]}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
          <Info label="Responsável" value={register.user?.name ?? "—"} />
          <Info
            label="Abertura"
            value={`${formatDate(register.openedAt)} às ${formatTime(register.openedAt)}`}
          />
          <Info
            label="Fechamento"
            value={
              register.closedAt
                ? `${formatDate(register.closedAt)} às ${formatTime(register.closedAt)}`
                : "Em aberto"
            }
          />
          <Info label="Valor inicial" value={formatCurrency(register.openingAmount)} />
          {register.closedBy ? <Info label="Fechado por" value={register.closedBy.name} /> : null}
        </dl>

        {register.notes ? (
          <p className="rounded border border-border bg-surface-hover p-3 text-sm text-text-secondary">
            <span className="font-medium text-text-primary">Abertura:</span> {register.notes}
          </p>
        ) : null}

        {register.closingNotes ? (
          <p className="rounded border border-border bg-surface-hover p-3 text-sm text-text-secondary">
            <span className="font-medium text-text-primary">Fechamento:</span>{" "}
            {register.closingNotes}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs uppercase tracking-wide text-text-muted">{label}</dt>
      <dd className="tabular mt-0.5 truncate text-sm font-medium text-text-primary">{value}</dd>
    </div>
  );
}

/**
 * As vendas que geraram os numeros acima.
 *
 * A soma exibida no rodape e das linhas CARREGADAS, e o texto diz isso: a
 * autoridade continua sendo `register.totals`, que o backend calcula sobre o
 * turno inteiro. As duas somas juntas dao a conferencia dos pagamentos
 * eletronicos que a gaveta nao tem como fazer.
 */
function RegisterSales({ register }: { register: CashRegister }) {
  const router = useRouter();
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod | "all">("all");

  const { data, isLoading, isError, error, refetch } = useCashRegisterSales(register, {
    paymentMethod: paymentMethod === "all" ? undefined : paymentMethod,
    limit: SALES_LIMIT,
  });

  const sales = React.useMemo(() => data?.data ?? [], [data]);
  const completed = React.useMemo(
    () => sales.filter((sale) => sale.status !== "CANCELLED"),
    [sales],
  );
  const listedByMethod = React.useMemo(() => sumSalesByMethod(completed), [completed]);
  const listedTotal = completed.reduce((acc, sale) => acc + sale.total, 0);

  const columns = React.useMemo<ColumnDef<Sale, unknown>[]>(
    () => [
      {
        accessorKey: "saleNumber",
        header: "Nº",
        size: 80,
        cell: ({ row }) => (
          <span className="tabular font-mono text-xs text-text-primary">
            {formatSaleNumber(row.original.saleNumber)}
          </span>
        ),
      },
      {
        accessorKey: "createdAt",
        header: "Data/Hora",
        cell: ({ row }) => (
          <span className="tabular whitespace-nowrap text-text-secondary">
            {formatDate(row.original.createdAt)}
            <span className="ml-1 text-text-muted">{formatTime(row.original.createdAt)}</span>
          </span>
        ),
      },
      {
        id: "customer",
        header: "Cliente",
        enableSorting: false,
        cell: ({ row }) => (
          <span className={row.original.customer ? "text-text-primary" : "italic text-text-muted"}>
            {row.original.customer?.name ?? UNKNOWN_CUSTOMER}
          </span>
        ),
      },
      {
        id: "payment",
        header: "Pagamento",
        enableSorting: false,
        cell: ({ row }) => (
          <Badge variant={row.original.paymentMethod === "CASH" ? "success" : "outline"}>
            {PAYMENT_METHOD_LABELS[row.original.paymentMethod]}
          </Badge>
        ),
      },
      {
        id: "user",
        header: "Responsável",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-text-secondary">
            {row.original.user?.name ?? "—"}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        enableSorting: false,
        cell: ({ row }) => <SaleStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "total",
        header: () => <span className="block text-right">Valor</span>,
        cell: ({ row }) => (
          <span className="tabular block whitespace-nowrap text-right font-medium text-text-primary">
            {formatCurrency(row.original.total)}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>Vendas do turno</CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">
            {formatInteger(completed.length)} venda(s) carregada(s)
            {sales.length !== completed.length
              ? ` · ${formatInteger(sales.length - completed.length)} cancelada(s)`
              : ""}
          </p>
        </div>

        <Select
          value={paymentMethod}
          onValueChange={(value) => setPaymentMethod(value as PaymentMethod | "all")}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Pagamento" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos pagamentos</SelectItem>
            {PAYMENT_METHODS.map((method) => (
              <SelectItem key={method} value={method}>
                {PAYMENT_METHOD_LABELS[method]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>

      {isError ? (
        <QueryError error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={sales}
            isLoading={isLoading}
            skeletonRows={5}
            onRowClick={(sale) => router.push(`/vendas/${sale.id}`)}
            rowClassName={(sale) => (sale.status === "CANCELLED" ? "opacity-60" : undefined)}
            emptyState={
              <EmptyState
                icon={<Receipt />}
                title="Nenhuma venda neste filtro"
                description="Este turno não registrou vendas com a forma de pagamento selecionada."
                compact
              />
            }
          />

          {completed.length > 0 ? (
            <div className="space-y-1 border-t border-border px-4 py-3">
              <div className="flex flex-wrap items-center justify-end gap-x-6 gap-y-1 text-xs">
                <span className="mr-auto text-text-muted">Soma das vendas listadas</span>
                {PAYMENT_METHODS.filter((method) => listedByMethod[method] > 0).map((method) => (
                  <span key={method} className="text-text-secondary">
                    {PAYMENT_METHOD_LABELS[method]}:{" "}
                    <strong className="tabular font-medium text-text-primary">
                      {formatCurrency(listedByMethod[method])}
                    </strong>
                  </span>
                ))}
                <span className="text-text-secondary">
                  Total:{" "}
                  <strong className="tabular font-semibold text-text-primary">
                    {formatCurrency(listedTotal)}
                  </strong>
                </span>
              </div>
              {sales.length >= SALES_LIMIT ? (
                <p className="text-xs text-text-muted">
                  Mostrando as primeiras {SALES_LIMIT} vendas do turno. Os totais oficiais do caixa,
                  acima, consideram o turno inteiro.
                </p>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </Card>
  );
}

/** Extrato da gaveta: abertura, sangrias, suprimentos, vendas em dinheiro. */
function RegisterMovements({ register }: { register: CashRegister }) {
  const { data, isLoading } = useCashMovements(register.id, { page: 1, limit: 100 });

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-text-muted" />
          Movimentações da gaveta
        </CardTitle>
      </CardHeader>
      <CashMovementsTable movements={data?.data ?? []} isLoading={isLoading} />
    </Card>
  );
}
