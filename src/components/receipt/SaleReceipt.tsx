"use client";

import * as React from "react";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDateTime } from "@/lib/utils/date";
import { formatSaleNumber } from "@/lib/utils/masks";
import { PAYMENT_METHOD_LABELS, UNKNOWN_CUSTOMER } from "@/lib/utils/labels";
import type { Sale } from "@/types/sale";
import type { Settings } from "@/types/settings";

interface SaleReceiptProps {
  sale: Sale;
  settings?: Settings | null;
}

/**
 * Cupom NAO FISCAL para bobina termica.
 *
 * Nao substitui documento fiscal — o sistema e de controle interno e nao emite
 * NF-e. O rodape diz isso em letras maiusculas de proposito: um comprovante que
 * parece nota fiscal sem ser uma cria problema para o dono do bar.
 *
 * A largura fixa em `ch` faz o alinhamento das colunas sobreviver ao papel, que
 * e onde ele importa. Na tela isso vira uma previa fiel do que vai sair.
 */
export const SaleReceipt = React.forwardRef<HTMLDivElement, SaleReceiptProps>(function SaleReceipt(
  { sale, settings },
  ref,
) {
  const storeName = settings?.storeName || "Muquiranas Bar";

  return (
    <div
      ref={ref}
      data-print-root
      className="mx-auto w-[302px] bg-white p-3 font-mono text-[11px] leading-snug text-black"
    >
      <header className="text-center">
        <p className="text-[13px] font-bold uppercase">{storeName}</p>
        {settings?.storeAddress ? <p>{settings.storeAddress}</p> : null}
        {settings?.storePhone ? <p>Tel: {settings.storePhone}</p> : null}
        {settings?.storeDocument ? <p>CNPJ: {settings.storeDocument}</p> : null}
      </header>

      <Divider />

      <div className="flex justify-between">
        <span>Venda</span>
        <span className="font-bold">{formatSaleNumber(sale.saleNumber)}</span>
      </div>
      <div className="flex justify-between">
        <span>Data</span>
        <span>{formatDateTime(sale.completedAt ?? sale.createdAt)}</span>
      </div>
      <div className="flex justify-between">
        <span>Operador</span>
        <span>{sale.user?.name ?? "—"}</span>
      </div>
      <div className="flex justify-between">
        <span>Cliente</span>
        <span>{sale.customer?.name ?? UNKNOWN_CUSTOMER}</span>
      </div>
      {sale.origin === "TAB" && sale.tabLabel ? (
        <div className="flex justify-between">
          <span>Comanda</span>
          <span>{sale.tabLabel}</span>
        </div>
      ) : null}

      <Divider />

      <table className="w-full">
        <thead>
          <tr className="text-left">
            <th className="font-normal">ITEM</th>
            <th className="w-[9ch] text-right font-normal">QTD</th>
            <th className="w-[11ch] text-right font-normal">VALOR</th>
          </tr>
        </thead>
        <tbody>
          {sale.items.map((item) => (
            <React.Fragment key={item.id}>
              <tr>
                {/* O nome ocupa a linha inteira: produto de bar tem nome longo
                      e truncar "Heineken 600ml" em 12 colunas nao ajuda ninguem. */}
                <td colSpan={3} className="pt-1">
                  {item.productName}
                </td>
              </tr>
              <tr>
                <td className="pl-2 text-[10px]">
                  {formatCurrency(item.unitPrice)} un
                  {item.discountAmount > 0 ? ` · desc ${formatCurrency(item.discountAmount)}` : ""}
                </td>
                <td className="text-right">{formatQuantity(item.quantity)}</td>
                <td className="text-right">{formatCurrency(item.subtotal)}</td>
              </tr>
            </React.Fragment>
          ))}
        </tbody>
      </table>

      <Divider />

      <Line label="Subtotal" value={formatCurrency(sale.subtotal)} />
      {sale.discountAmount > 0 ? (
        <Line label="Desconto" value={`- ${formatCurrency(sale.discountAmount)}`} />
      ) : null}
      {sale.serviceFee > 0 ? (
        <Line label="Taxa de serviço" value={formatCurrency(sale.serviceFee)} />
      ) : null}

      <div className="mt-1 flex justify-between border-t border-dashed border-black pt-1 text-[13px] font-bold">
        <span>TOTAL</span>
        <span>{formatCurrency(sale.total)}</span>
      </div>

      <Line label="Pagamento" value={PAYMENT_METHOD_LABELS[sale.paymentMethod]} />

      {sale.notes ? (
        <>
          <Divider />
          <p className="whitespace-pre-wrap">Obs: {sale.notes}</p>
        </>
      ) : null}

      <Divider />

      <footer className="space-y-1 text-center text-[10px]">
        <p className="font-bold">*** CUPOM NÃO FISCAL ***</p>
        <p>Este documento não tem valor fiscal.</p>
        <p>Obrigado pela preferência!</p>
      </footer>
    </div>
  );
});

function Divider() {
  return <div className="my-1.5 border-t border-dashed border-black" aria-hidden="true" />;
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

/** Quantidade inteira sai sem casas; fracionada (KG, L) mantem ate 3. */
function formatQuantity(quantity: number): string {
  return Number.isInteger(quantity)
    ? String(quantity)
    : quantity.toLocaleString("pt-BR", { maximumFractionDigits: 3 });
}
