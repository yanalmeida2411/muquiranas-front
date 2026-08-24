import { AlertTriangle, CheckCircle2, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatCurrency } from "@/lib/utils/currency";
import type { CashDifferenceKind } from "@/types/cash";

/**
 * Classifica a diferenca do fechamento a partir do valor.
 *
 * O backend manda `differenceKind` pronto; esta funcao cobre o passo de
 * conferencia, que acontece ANTES de enviar — ali o numero ainda so existe na
 * tela. As duas implementacoes precisam concordar, e a regra e simples o
 * bastante para isso: zero e exato, positivo e sobra, negativo e falta.
 */
export function classifyDifference(difference: number): CashDifferenceKind {
  if (difference === 0) return "FECHAMENTO_EXATO";
  return difference > 0 ? "SOBRA" : "FALTA";
}

interface DifferenceCalloutProps {
  difference: number;
  /** Quando o backend ja classificou, respeita a classificacao dele. */
  kind?: CashDifferenceKind | null;
  className?: string;
}

/**
 * O resultado da conferencia em destaque.
 *
 * Falta e sobra tem pesos diferentes: falta e dinheiro que sumiu e vira
 * `danger`; sobra costuma ser erro de troco e vira `warning`. Nenhuma das duas
 * e apresentada como sucesso — so o fechamento exato.
 */
export function DifferenceCallout({ difference, kind, className }: DifferenceCalloutProps) {
  const resolved = kind ?? classifyDifference(difference);

  const config = {
    FECHAMENTO_EXATO: {
      icon: <CheckCircle2 className="h-5 w-5" />,
      tone: "border-success/40 bg-success/10 text-success",
      title: "Fechamento exato",
      description: "O dinheiro contado bate com o esperado.",
    },
    SOBRA: {
      icon: <TrendingUp className="h-5 w-5" />,
      tone: "border-warning/40 bg-warning/10 text-warning",
      title: `Sobra de ${formatCurrency(Math.abs(difference))}`,
      description:
        "Há mais dinheiro na gaveta do que o sistema esperava. Normalmente é troco não registrado.",
    },
    FALTA: {
      icon: <AlertTriangle className="h-5 w-5" />,
      tone: "border-danger/40 bg-danger/10 text-danger",
      title: `Falta de ${formatCurrency(Math.abs(difference))}`,
      description:
        "Há menos dinheiro do que o esperado. Confira sangrias e vendas em dinheiro antes de confirmar.",
    },
  }[resolved];

  return (
    <div className={cn("flex gap-3 rounded border p-3", config.tone, className)}>
      <span className="mt-0.5 shrink-0" aria-hidden="true">
        {config.icon}
      </span>
      <div className="min-w-0 space-y-0.5">
        <p className="text-sm font-semibold">{config.title}</p>
        <p className="text-xs text-text-secondary">{config.description}</p>
      </div>
    </div>
  );
}
