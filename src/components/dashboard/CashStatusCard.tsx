"use client";

import Link from "next/link";
import { Banknote, Lock, Unlock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cashBreakdown } from "@/lib/cash/breakdown";
import { formatCurrency, formatInteger } from "@/lib/utils/currency";
import { formatElapsed } from "@/lib/utils/date";
import type { CashRegister } from "@/types/cash";

interface CashStatusCardProps {
  register?: CashRegister | null;
  isLoading?: boolean;
}

/**
 * "Como está o caixa" no dashboard.
 *
 * Responde as tres perguntas da secao Operação do prompt sem sair da tela:
 * ha caixa aberto, quanto deveria haver na gaveta e desde quando o turno corre.
 */
export function CashStatusCard({ register, isLoading }: CashStatusCardProps) {
  if (isLoading) {
    return (
      <Card className="p-5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-3 h-8 w-32" />
        <Skeleton className="mt-3 h-3 w-40" />
      </Card>
    );
  }

  if (!register) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-text-muted" />
            Caixa fechado
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-text-secondary">
            Nenhum turno aberto. As vendas em dinheiro não estão sendo conferidas em gaveta.
          </p>
          <Button variant="secondary" asChild>
            <Link href="/caixa">
              <Unlock />
              Abrir caixa
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const totals = register.totals;
  const breakdown = cashBreakdown(totals);

  return (
    <Card>
      <CardHeader>
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2">
            <Banknote className="h-4 w-4 text-accent" />
            Caixa #{register.registerNumber}
            <Badge variant="accent">Aberto</Badge>
          </CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">
            {register.user?.name ?? "—"} · há {formatElapsed(register.openedAt)}
          </p>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-text-muted">Esperado na gaveta</p>
          <p className="tabular mt-0.5 text-3xl font-bold text-text-primary">
            {formatCurrency(totals?.expectedAmount ?? register.openingAmount)}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
          <Row label="Abertura" value={formatCurrency(register.openingAmount)} />
          <Row label="Sangrias" value={formatCurrency(totals?.withdrawals ?? 0)} />
          <Row label="Suprimentos" value={formatCurrency(totals?.supplies ?? 0)} />
        </dl>

        {/* Cada forma na sua linha: o numero grande acima e so o dinheiro da
            gaveta, e sem esta separacao o operador leria o turno inteiro como
            se coubesse la dentro. */}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-border pt-2 text-xs">
          {breakdown.methods.map((method) => (
            <Row
              key={method.method}
              label={method.label}
              value={method.amount === null ? "—" : formatCurrency(method.amount)}
            />
          ))}
          <Row label="Total vendido" value={formatCurrency(breakdown.total)} strong />
        </dl>

        <p className="text-xs text-text-muted">
          {formatInteger(totals?.salesCount ?? 0)} venda(s) no turno · cartão e Pix não entram na
          conferência.
        </p>

        <Button variant="ghost" size="sm" asChild>
          <Link href="/caixa">Ver caixa</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt className={strong ? "font-medium text-text-secondary" : "text-text-muted"}>{label}</dt>
      <dd
        className={
          strong ? "tabular font-semibold text-text-primary" : "tabular text-text-secondary"
        }
      >
        {value}
      </dd>
    </div>
  );
}
