"use client";

import * as React from "react";
import { Calculator, Minus, Plus, Printer, Users } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { QuantityStepper } from "@/components/common/QuantityStepper";
import { Spinner } from "@/components/ui/spinner";
import { useSplitTab } from "@/hooks/useTabs";
import { formatCurrency, formatQuantity } from "@/lib/utils/currency";
import type { SplitMode, SplitResult, Tab } from "@/types/tab";

interface SplitBillDialogProps {
  tab: Tab;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Quanto de cada item foi atribuido a cada pessoa, no modo por item. */
type Assignment = Record<string, number[]>;

/**
 * Divisao de conta.
 *
 * Nao altera a comanda — o backend so calcula. Isso e proposital: o garcom
 * precisa saber quanto cobrar de cada um, mas a comanda continua sendo fechada
 * como uma venda unica. Dividir a conta nao e dividir a venda.
 */
export function SplitBillDialog({ tab, open, onOpenChange }: SplitBillDialogProps) {
  const [mode, setMode] = React.useState<SplitMode>("EQUAL");
  const [people, setPeople] = React.useState(2);
  const [names, setNames] = React.useState<string[]>([]);
  const [assignment, setAssignment] = React.useState<Assignment>({});
  const [result, setResult] = React.useState<SplitResult | null>(null);

  const split = useSplitTab();

  React.useEffect(() => {
    if (!open) return;
    setMode("EQUAL");
    setPeople(2);
    setNames(["Pessoa 1", "Pessoa 2"]);
    setAssignment({});
    setResult(null);
  }, [open]);

  // Mudar o numero de pessoas reajusta os nomes e o que ja foi atribuido.
  React.useEffect(() => {
    setNames((current) =>
      Array.from({ length: people }, (_, index) => current[index] ?? `Pessoa ${index + 1}`),
    );
    setAssignment((current) => {
      const next: Assignment = {};
      for (const item of tab.items) {
        const existing = current[item.id] ?? [];
        next[item.id] = Array.from({ length: people }, (_, index) => existing[index] ?? 0);
      }
      return next;
    });
    setResult(null);
  }, [people, tab.items]);

  /** Quanto de um item ainda nao foi atribuido a ninguem. */
  function unassigned(itemId: string, quantity: number): number {
    const assigned = (assignment[itemId] ?? []).reduce((sum, value) => sum + value, 0);
    return Math.max(0, quantity - assigned);
  }

  const leftover = tab.items.reduce((sum, item) => sum + unassigned(item.id, item.quantity), 0);

  async function calculate() {
    try {
      const payload =
        mode === "EQUAL"
          ? ({ mode: "EQUAL", people } as const)
          : ({
              mode: "BY_ITEM",
              shares: names.map((name, personIndex) => ({
                name,
                items: tab.items
                  .map((item) => ({
                    itemId: item.id,
                    quantity: assignment[item.id]?.[personIndex] ?? 0,
                  }))
                  .filter((entry) => entry.quantity > 0),
              })),
            } as const);

      setResult(await split.mutateAsync({ id: tab.id, payload }));
    } catch {
      // Toast ja exibido pelo hook.
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Dividir a conta</DialogTitle>
          <DialogDescription>
            Só calcula quanto cobrar de cada pessoa. A comanda continua sendo fechada como uma venda
            única.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <Field label="Como dividir" className="shrink-0">
              <Segmented
                aria-label="Modo de divisão"
                value={mode}
                onChange={(value) => {
                  setMode(value as SplitMode);
                  setResult(null);
                }}
                options={[
                  { value: "EQUAL", label: "Igualmente" },
                  { value: "BY_ITEM", label: "Por item" },
                ]}
              />
            </Field>

            <Field label="Pessoas" className="shrink-0">
              <QuantityStepper
                value={people}
                min={2}
                max={20}
                onChange={(value) => setPeople(Math.round(value))}
              />
            </Field>

            <p className="tabular ml-auto text-sm text-text-secondary">
              Total da comanda:{" "}
              <span className="font-semibold text-text-primary">{formatCurrency(tab.total)}</span>
            </p>
          </div>

          {mode === "BY_ITEM" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {names.map((name, index) => (
                  <Input
                    key={index}
                    value={name}
                    aria-label={`Nome da pessoa ${index + 1}`}
                    className="w-36"
                    onChange={(event) => {
                      const next = [...names];
                      next[index] = event.target.value;
                      setNames(next);
                    }}
                  />
                ))}
              </div>

              <div className="overflow-x-auto rounded border border-border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-surface-hover">
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase text-text-secondary">
                        Item
                      </th>
                      {names.map((name, index) => (
                        <th
                          key={index}
                          className="px-2 py-2 text-center text-xs font-medium uppercase text-text-secondary"
                        >
                          {name || `P${index + 1}`}
                        </th>
                      ))}
                      <th className="px-3 py-2 text-right text-xs font-medium uppercase text-text-secondary">
                        Falta
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {tab.items.map((item) => {
                      const remaining = unassigned(item.id, item.quantity);
                      return (
                        <tr key={item.id} className="border-t border-border/50">
                          <td className="px-3 py-2">
                            <p className="truncate text-text-primary">{item.productName}</p>
                            <p className="tabular text-xs text-text-muted">
                              {formatQuantity(item.quantity)}× · {formatCurrency(item.subtotal)}
                            </p>
                          </td>

                          {names.map((_, personIndex) => {
                            const current = assignment[item.id]?.[personIndex] ?? 0;
                            return (
                              <td key={personIndex} className="px-2 py-2 text-center">
                                <div className="flex items-center justify-center gap-1">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label="Diminuir"
                                    disabled={current <= 0}
                                    onClick={() => {
                                      const next = { ...assignment };
                                      const row = [...(next[item.id] ?? [])];
                                      row[personIndex] = Math.max(0, current - 1);
                                      next[item.id] = row;
                                      setAssignment(next);
                                      setResult(null);
                                    }}
                                  >
                                    <Minus />
                                  </Button>
                                  <span className="tabular w-5 text-text-primary">{current}</span>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label="Aumentar"
                                    disabled={remaining <= 0}
                                    onClick={() => {
                                      const next = { ...assignment };
                                      const row = [...(next[item.id] ?? [])];
                                      row[personIndex] = current + 1;
                                      next[item.id] = row;
                                      setAssignment(next);
                                      setResult(null);
                                    }}
                                  >
                                    <Plus />
                                  </Button>
                                </div>
                              </td>
                            );
                          })}

                          <td
                            className={`tabular px-3 py-2 text-right ${
                              remaining > 0 ? "text-warning" : "text-text-muted"
                            }`}
                          >
                            {formatQuantity(remaining)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {leftover > 0 ? (
                <p className="text-xs text-warning">
                  Ainda faltam {formatQuantity(leftover)} item(ns) sem dono. Distribua tudo antes de
                  calcular, senão a soma das partes não fecha o total.
                </p>
              ) : null}
            </div>
          ) : null}

          {result ? (
            <div className="space-y-2 rounded border border-border bg-surface-hover p-3">
              <p className="text-sm font-medium text-text-primary">Resultado</p>
              <ul className="divide-y divide-border/60">
                {result.shares.map((share, index) => (
                  <li key={index} className="flex items-start justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <p className="text-sm text-text-primary">{share.name}</p>
                      {share.items.length > 0 ? (
                        <p className="text-xs text-text-muted">
                          {share.items
                            .map((item) => `${formatQuantity(item.quantity)}× ${item.productName}`)
                            .join(", ")}
                        </p>
                      ) : null}
                      {share.serviceFee > 0 ? (
                        <p className="tabular text-xs text-text-muted">
                          Inclui {formatCurrency(share.serviceFee)} de taxa
                        </p>
                      ) : null}
                    </div>
                    <span className="tabular shrink-0 font-semibold text-text-primary">
                      {formatCurrency(share.total)}
                    </span>
                  </li>
                ))}
              </ul>

              {result.remainder > 0 ? (
                <p className="text-xs text-text-muted">
                  Sobra de {formatCurrency(result.remainder)} na divisão — somada à primeira pessoa,
                  para a soma fechar com o total exato.
                </p>
              ) : null}
            </div>
          ) : null}
        </DialogBody>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>

          {result ? (
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer />
              Imprimir
            </Button>
          ) : null}

          <Button
            variant="primary"
            onClick={() => void calculate()}
            disabled={split.isPending || (mode === "BY_ITEM" && leftover > 0)}
          >
            {split.isPending ? <Spinner /> : mode === "EQUAL" ? <Users /> : <Calculator />}
            Calcular
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
