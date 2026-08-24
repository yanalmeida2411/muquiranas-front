"use client";

import {
  PrintableReport,
  ReportField,
  ReportSection,
  ReportStat,
  ReportTable,
} from "@/components/reports/PrintableReport";
import { formatCurrency, formatInteger, formatQuantity } from "@/lib/utils/currency";
import { formatDate, formatDateTime } from "@/lib/utils/date";
import { displayOrDash, formatDocument, formatPhone } from "@/lib/utils/masks";
import type { Settings } from "@/types/settings";
import type { Supplier, SupplierPurchase, SupplierStats } from "@/types/supplier";

interface SupplierReportProps {
  supplier: Supplier;
  stats: SupplierStats | undefined;
  purchases: SupplierPurchase[];
  settings?: Settings | null;
  generatedAt: Date;
  /** Modo derivado: o cadastro ainda nao existe no backend. */
  derived?: boolean;
}

/**
 * Relatorio de um fornecedor, em folha A4.
 *
 * Tudo aqui e dado real do sistema: o cadastro vem de `/suppliers` (ou, no modo
 * derivado, do campo fornecedor dos produtos), e os numeros de compra vem das
 * entradas de estoque ja lancadas. Nao ha nenhum valor de exemplo — um
 * fornecedor sem entrada registrada sai com o historico vazio e um aviso
 * dizendo isso, e nao com uma tabela inventada.
 *
 * A ordem segue a leitura de quem negocia: quem e o fornecedor, quanto ele
 * representa, o que se compra dele e, por ultimo, o extrato. O historico
 * comeca em folha nova porque e a secao que estoura a pagina — e uma tabela
 * cortada no meio do cabecalho e pior do que uma folha com espaco sobrando.
 */
export function SupplierReport({
  supplier,
  stats,
  purchases,
  settings,
  generatedAt,
  derived,
}: SupplierReportProps) {
  const totals = stats ?? supplier;
  const topProducts = stats?.topProducts ?? [];
  // Ja vem ordenado por valor: o primeiro e o que mais pesa na conta.
  const topProduct = topProducts[0];
  const itemsTotal = purchases.reduce((sum, purchase) => sum + purchase.itemCount, 0);

  return (
    <PrintableReport
      title="Relatório de fornecedor"
      subject={supplier.name}
      settings={settings}
      generatedAt={generatedAt}
    >
      <ReportSection title="Dados do fornecedor">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2.5" data-report-break-avoid>
          <ReportField label="Razão social / nome" value={supplier.name} />
          <ReportField label="Nome fantasia" value={displayOrDash(supplier.tradeName)} />
          <ReportField
            label="CNPJ / CPF"
            value={displayOrDash(formatDocument(supplier.document))}
          />
          <ReportField label="Situação" value={supplier.isActive ? "Ativo" : "Inativo"} />
          <ReportField label="Telefone" value={displayOrDash(formatPhone(supplier.phone))} />
          <ReportField label="WhatsApp" value={displayOrDash(formatPhone(supplier.whatsapp))} />
          <ReportField label="E-mail" value={displayOrDash(supplier.email)} />
          <ReportField
            label="Produtos cadastrados"
            value={formatInteger(totals.productCount ?? 0)}
          />
          <ReportField label="Endereço" value={displayOrDash(supplier.address)} wide />
          {supplier.notes ? <ReportField label="Observações" value={supplier.notes} wide /> : null}
        </dl>
      </ReportSection>

      <ReportSection title="Resumo financeiro">
        <div className="grid grid-cols-3 gap-2" data-report-break-avoid>
          <ReportStat label="Valor total comprado" value={formatCurrency(totals.totalPurchased)} />
          <ReportStat label="Total de compras" value={formatInteger(totals.purchaseCount)} />
          <ReportStat
            label="Valor médio por compra"
            value={formatCurrency(totals.averagePurchase)}
          />
          <ReportStat
            label="Última compra"
            value={totals.lastPurchaseAt ? formatDate(totals.lastPurchaseAt) : "—"}
          />
          <ReportStat
            label="Valor da última compra"
            value={totals.lastPurchaseAmount > 0 ? formatCurrency(totals.lastPurchaseAmount) : "—"}
          />
          <ReportStat
            label="Primeira compra"
            value={totals.firstPurchaseAt ? formatDate(totals.firstPurchaseAt) : "—"}
          />
        </div>

        {topProduct ? (
          <p className="mt-2 text-[11px]" data-report-break-avoid>
            <span className="font-semibold">Produto mais comprado: </span>
            {topProduct.productName} — {formatQuantity(topProduct.quantity)} un ·{" "}
            {formatCurrency(topProduct.total)}
          </p>
        ) : null}

        <p className="mt-2 text-[10px] text-neutral-600">
          Um pedido corresponde às entradas de estoque deste fornecedor lançadas no mesmo dia.
          {derived
            ? " O valor de cada entrada usa o custo atual do produto — a movimentação de estoque não guarda o preço pago na época."
            : ""}
        </p>
      </ReportSection>

      <ReportSection title="Produtos mais comprados">
        {topProducts.length === 0 ? (
          <p className="text-[11px] text-neutral-600">
            Nenhuma entrada de estoque registrada para este fornecedor.
          </p>
        ) : (
          <ReportTable
            head={
              <>
                <th className="py-1 pr-2 font-semibold">Produto</th>
                <th className="py-1 pr-2 font-semibold">SKU</th>
                <th className="py-1 pr-2 text-right font-semibold">Qtd. comprada</th>
                <th className="py-1 pr-2 text-right font-semibold">Valor total</th>
                <th className="py-1 text-right font-semibold">Última compra</th>
              </>
            }
          >
            {topProducts.slice(0, 20).map((product) => (
              <tr key={product.productId} className="border-b border-neutral-200">
                <td className="py-1 pr-2">{product.productName}</td>
                <td className="py-1 pr-2 font-mono text-[10px]">{product.sku || "—"}</td>
                <td className="tabular py-1 pr-2 text-right">{formatQuantity(product.quantity)}</td>
                <td className="tabular py-1 pr-2 text-right">{formatCurrency(product.total)}</td>
                <td className="tabular py-1 text-right">
                  {product.lastPurchaseAt ? formatDate(product.lastPurchaseAt) : "—"}
                </td>
              </tr>
            ))}
          </ReportTable>
        )}
      </ReportSection>

      <ReportSection title="Histórico de compras" breakBefore={purchases.length > 0}>
        {purchases.length === 0 ? (
          <p className="text-[11px] text-neutral-600">
            Sem compras registradas. As entradas de estoque lançadas para os produtos deste
            fornecedor aparecem aqui, agrupadas por dia.
          </p>
        ) : (
          <>
            <ReportTable
              head={
                <>
                  <th className="py-1 pr-2 font-semibold">Data</th>
                  <th className="py-1 pr-2 font-semibold">Itens</th>
                  <th className="py-1 pr-2 font-semibold">Lançado por</th>
                  <th className="py-1 text-right font-semibold">Valor</th>
                </>
              }
            >
              {purchases.map((purchase) => (
                <tr key={purchase.id} className="border-b border-neutral-200 align-top">
                  <td className="tabular whitespace-nowrap py-1.5 pr-2">
                    {formatDateTime(purchase.date)}
                  </td>
                  <td className="py-1.5 pr-2">
                    <span className="tabular">{formatQuantity(purchase.itemCount)} item(ns)</span>
                    <ul className="mt-0.5 space-y-0.5 text-[10px] text-neutral-700">
                      {purchase.items.map((item) => (
                        <li key={`${purchase.id}-${item.productId}`}>
                          {item.productName} — {formatQuantity(item.quantity)} ×{" "}
                          {formatCurrency(item.unitCost)} = {formatCurrency(item.total)}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="py-1.5 pr-2">
                    {purchase.userName || "—"}
                    {purchase.reason ? (
                      <span className="block text-[10px] text-neutral-600">{purchase.reason}</span>
                    ) : null}
                  </td>
                  <td className="tabular whitespace-nowrap py-1.5 text-right font-semibold">
                    {formatCurrency(purchase.total)}
                  </td>
                </tr>
              ))}
            </ReportTable>

            <div
              className="mt-2 flex justify-between border-t-2 border-black pt-1.5 text-[12px] font-semibold"
              data-report-break-avoid
            >
              <span>
                {formatInteger(purchases.length)} compra(s) · {formatQuantity(itemsTotal)} item(ns)
              </span>
              <span className="tabular">
                {formatCurrency(purchases.reduce((sum, purchase) => sum + purchase.total, 0))}
              </span>
            </div>
          </>
        )}
      </ReportSection>
    </PrintableReport>
  );
}
