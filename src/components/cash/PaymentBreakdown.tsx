import { Banknote, CreditCard, Info, Landmark, QrCode, Wallet } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatCurrency, formatInteger } from "@/lib/utils/currency";
import { cashBreakdown, type CashBreakdown, type CashMethodTotal } from "@/lib/cash/breakdown";
import type { CashRegisterTotals } from "@/types/cash";
import type { PaymentMethod } from "@/types/common";

const METHOD_ICON: Partial<Record<PaymentMethod, React.ReactNode>> = {
  CASH: <Banknote />,
  PIX: <QrCode />,
  CREDIT_CARD: <CreditCard />,
  DEBIT_CARD: <CreditCard />,
  TRANSFER: <Landmark />,
  OTHER: <Wallet />,
};

interface PaymentBreakdownProps {
  /** Totais do turno, direto do backend. */
  totals?: CashRegisterTotals | null;
  /** Ou a separacao ja resolvida — usado pelo rodape agregado do historico. */
  breakdown?: CashBreakdown;
  /** "cards" para as telas; "rows" para dialogos e espacos estreitos. */
  variant?: "cards" | "rows";
  /** Explica que dinheiro nao se mistura com eletronico. Ligado por padrao. */
  showHint?: boolean;
  className?: string;
}

/**
 * Quanto entrou em cada forma de pagamento — dinheiro, Pix, credito, debito.
 *
 * Os quatro cartoes tem o mesmo peso visual de proposito, mas so o de dinheiro
 * fala em gaveta: e o unico valor que alguem vai contar na mao no fechamento.
 * O total geral fecha a linha, separado, para responder "quanto o caixa
 * movimentou?" sem que ninguem confunda esse numero com o que ha na gaveta.
 */
export function PaymentBreakdown({
  totals,
  breakdown,
  variant = "cards",
  showHint = true,
  className,
}: PaymentBreakdownProps) {
  const data = breakdown ?? cashBreakdown(totals);

  if (variant === "rows") {
    return (
      <div className={cn("space-y-2", className)}>
        <dl className="space-y-1.5 rounded border border-border bg-surface-hover p-3 text-sm">
          {data.methods.map((method) => (
            <MethodRow key={method.method} method={method} />
          ))}
          {data.extras.map((method) => (
            <MethodRow key={method.method} method={method} />
          ))}
          <div className="!mt-3 flex items-center justify-between gap-3 border-t border-border pt-2">
            <dt className="font-medium text-text-primary">Total de vendas</dt>
            <dd className="tabular font-semibold text-text-primary">
              {formatCurrency(data.total)}
            </dd>
          </div>
        </dl>
        {!data.isDetailed ? <PendingBreakdownNotice breakdown={data} /> : null}
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="grid gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-2 lg:grid-cols-5">
        {data.methods.map((method) => (
          <MethodCard key={method.method} method={method} />
        ))}

        <div className="bg-accent-subtle p-4">
          <p className="text-xs uppercase tracking-wide text-accent">Total geral das vendas</p>
          <p className="tabular mt-1 text-xl font-bold text-text-primary">
            {formatCurrency(data.total)}
          </p>
          <p className="mt-0.5 text-xs text-text-secondary">
            {formatInteger(data.salesCount)} venda(s) no período
          </p>
        </div>
      </div>

      {data.extras.length > 0 ? (
        <div className="grid gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-2">
          {data.extras.map((method) => (
            <MethodCard key={method.method} method={method} />
          ))}
        </div>
      ) : null}

      {!data.isDetailed ? <PendingBreakdownNotice breakdown={data} /> : null}

      {showHint && data.isDetailed ? (
        <p className="text-xs text-text-muted">
          Só o dinheiro está na gaveta. Pix, crédito e débito são valores eletrônicos registrados
          nas vendas e não entram na conferência do fechamento.
        </p>
      ) : null}
    </div>
  );
}

function MethodCard({ method }: { method: CashMethodTotal }) {
  return (
    <div className="bg-surface p-4">
      <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-text-muted [&_svg]:size-3.5">
        {METHOD_ICON[method.method]}
        {method.label}
      </p>
      <p
        className={cn(
          "tabular mt-1 text-xl font-semibold",
          method.amount === null ? "text-text-muted" : "text-text-primary",
        )}
      >
        {method.amount === null ? "—" : formatCurrency(method.amount)}
      </p>
      <p className="mt-0.5 text-xs text-text-muted">
        {method.amount === null
          ? "Não informado pelo servidor"
          : method.isPhysical
            ? "Dinheiro na gaveta"
            : method.count !== null
              ? `${formatInteger(method.count)} venda(s)`
              : "Valor eletrônico"}
      </p>
    </div>
  );
}

function MethodRow({ method }: { method: CashMethodTotal }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="flex items-center gap-1.5 text-text-secondary [&_svg]:size-3.5">
        {METHOD_ICON[method.method]}
        {method.label}
      </dt>
      <dd
        className={cn(
          "tabular",
          method.amount === null ? "text-text-muted" : "text-text-secondary",
        )}
      >
        {method.amount === null ? "—" : formatCurrency(method.amount)}
      </dd>
    </div>
  );
}

/**
 * O servidor ainda nao separa Pix, credito e debito.
 *
 * O aviso existe para a tela nao mentir por omissao: sem ele, quatro cartoes
 * com "—" pareceriam "nao vendeu nada nessas formas". Mostra tambem o que
 * ainda da para afirmar — o agregado de cartao e o total eletronico — para o
 * ADMIN nao ficar sem numero nenhum enquanto o backend nao publica a mudanca.
 */
function PendingBreakdownNotice({ breakdown }: { breakdown: CashBreakdown }) {
  return (
    <div
      role="status"
      className="flex gap-3 rounded border border-info/30 bg-info-subtle p-3 text-xs"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden="true" />
      <div className="min-w-0 space-y-1">
        <p className="font-medium text-text-primary">
          Este servidor ainda não separa Pix, crédito e débito.
        </p>
        <p className="text-text-secondary">
          Os valores eletrônicos chegam agregados:{" "}
          {breakdown.card !== null ? (
            <>
              <strong className="tabular font-medium text-text-primary">
                {formatCurrency(breakdown.card)}
              </strong>{" "}
              em cartão e{" "}
            </>
          ) : null}
          <strong className="tabular font-medium text-text-primary">
            {formatCurrency(breakdown.electronic)}
          </strong>{" "}
          fora da gaveta. A conferência do dinheiro não é afetada.
        </p>
      </div>
    </div>
  );
}
