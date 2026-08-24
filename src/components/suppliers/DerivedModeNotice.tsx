"use client";

import { Info } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

/**
 * Aviso do modo derivado.
 *
 * Enquanto `/suppliers` nao existe no backend, a tela funciona lendo os
 * fornecedores dos produtos e as compras das entradas de estoque. Os numeros
 * sao reais, mas o cadastro (CNPJ, contato, observacao) nao tem onde ser
 * gravado — e o operador precisa saber disso antes de procurar o botao de
 * cadastrar e nao achar.
 */
export function DerivedModeNotice() {
  return (
    <Card className="border-warning/25 bg-warning-subtle/40">
      <CardContent className="flex gap-3 px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
        <div className="space-y-1 text-sm">
          <p className="font-medium text-text-primary">
            Fornecedores lidos do estoque, sem cadastro próprio ainda
          </p>
          <p className="text-text-secondary">
            Esta lista vem do campo <strong>fornecedor</strong> dos produtos, e as compras vêm das
            entradas de estoque já lançadas — são dados reais do bar. O cadastro completo (CNPJ,
            contato, observações) depende dos endpoints{" "}
            <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs">
              /api/v1/suppliers
            </code>
            , especificados em{" "}
            <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs">
              CONTRACT-DELTA-FORNECEDORES.md
            </code>{" "}
            e ainda não publicados.
          </p>
          <p className="text-xs text-text-muted">
            O valor das compras usa o custo atual de cada produto — a entrada de estoque não guarda
            o preço pago na época.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
