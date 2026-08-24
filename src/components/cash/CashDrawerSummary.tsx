import { cn } from "@/lib/utils/cn";
import { formatCurrency } from "@/lib/utils/currency";
import type { CashRegister } from "@/types/cash";

interface CashCellProps {
  label: string;
  value: string;
  hint?: string;
  tone?: "neutral" | "positive" | "negative";
  className?: string;
}

/**
 * Uma parcela da conta do caixa.
 *
 * O sinal vem do `tone` e nao do numero: o backend manda tudo positivo e quem
 * decide se soma ou subtrai e a linha da conta em que a celula esta.
 */
export function CashCell({ label, value, hint, tone = "neutral", className }: CashCellProps) {
  return (
    <div className={cn("bg-surface p-4", className)}>
      <p className="text-xs uppercase tracking-wide text-text-muted">{label}</p>
      <p
        className={cn(
          "tabular mt-1 text-xl font-semibold",
          tone === "positive"
            ? "text-success"
            : tone === "negative"
              ? "text-danger"
              : "text-text-primary",
        )}
      >
        {tone === "positive" ? "+ " : tone === "negative" ? "− " : ""}
        {value}
      </p>
      {hint ? <p className="mt-0.5 text-xs text-text-muted">{hint}</p> : null}
    </div>
  );
}

/**
 * A conta da GAVETA, aberta parcela por parcela.
 *
 * So dinheiro entra aqui. Mostrar a formula evita a pergunta "de onde saiu
 * esse numero?" na hora da conferencia — e deixa obvio, pela ausencia, que Pix
 * e cartao nao inflaram o valor esperado.
 */
export function CashDrawerSummary({
  register,
  className,
}: {
  register: CashRegister;
  className?: string;
}) {
  const totals = register.totals;
  const adjustments = totals?.adjustments ?? 0;

  return (
    <div className={cn("space-y-3", className)}>
      <div className="grid gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-2 lg:grid-cols-5">
        <CashCell label="Valor inicial" value={formatCurrency(register.openingAmount)} />
        <CashCell
          label="Vendas em dinheiro"
          value={formatCurrency(totals?.cashSales ?? 0)}
          hint="Entradas em espécie"
          tone="positive"
        />
        <CashCell
          label="Suprimentos"
          value={formatCurrency(totals?.supplies ?? 0)}
          tone="positive"
        />
        <CashCell
          label="Sangrias"
          value={formatCurrency(totals?.withdrawals ?? 0)}
          tone="negative"
        />
        <CashCell
          label="Devoluções"
          value={formatCurrency(totals?.refunds ?? 0)}
          hint="Vendas em dinheiro canceladas"
          tone="negative"
        />
      </div>

      {adjustments !== 0 ? (
        <div className="grid gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-2">
          <CashCell
            label="Ajustes"
            value={formatCurrency(adjustments)}
            hint="Correções lançadas manualmente"
          />
        </div>
      ) : null}
    </div>
  );
}
