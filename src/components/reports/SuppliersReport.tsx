"use client";

import {
  PrintableReport,
  ReportSection,
  ReportStat,
  ReportTable,
} from "@/components/reports/PrintableReport";
import { formatCurrency, formatInteger, roundMoney } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { displayOrDash, formatDocument, formatPhone } from "@/lib/utils/masks";
import type { Settings } from "@/types/settings";
import type { Supplier } from "@/types/supplier";

interface SuppliersReportProps {
  suppliers: Supplier[];
  filterLabel: string;
  settings?: Settings | null;
  generatedAt: Date;
  /** Modo derivado: o cadastro ainda nao existe no backend. */
  derived?: boolean;
}

/**
 * Relatorio geral de fornecedores, em folha A4.
 *
 * Um fornecedor por linha, ordenado por quanto se comprou dele — que e a
 * pergunta que se faz ao abrir esta folha ("de quem depende o bar?"), e nao
 * ordem alfabetica.
 *
 * O detalhe de cada fornecedor (produtos comprados e extrato de recebimentos)
 * continua no relatorio individual, aberto a partir da tela do fornecedor.
 * Empilhar os dois num documento so produziria trinta paginas para responder
 * uma pergunta de uma linha.
 */
export function SuppliersReport({
  suppliers,
  filterLabel,
  settings,
  generatedAt,
  derived,
}: SuppliersReportProps) {
  const ordered = [...suppliers].sort((a, b) => {
    if (b.totalPurchased !== a.totalPurchased) return b.totalPurchased - a.totalPurchased;
    return a.name.localeCompare(b.name, "pt-BR");
  });

  const totalComprado = roundMoney(
    ordered.reduce((sum, supplier) => sum + supplier.totalPurchased, 0),
  );
  const totalPedidos = ordered.reduce((sum, supplier) => sum + supplier.purchaseCount, 0);
  const ativos = ordered.filter((supplier) => supplier.isActive).length;
  const semCompra = ordered.filter((supplier) => supplier.purchaseCount === 0).length;

  return (
    <PrintableReport
      title="Relatório de fornecedores"
      subject={filterLabel}
      settings={settings}
      generatedAt={generatedAt}
    >
      <ReportSection title="Resumo">
        <div className="grid grid-cols-3 gap-2" data-report-break-avoid>
          <ReportStat label="Fornecedores" value={formatInteger(ordered.length)} />
          <ReportStat label="Ativos" value={formatInteger(ativos)} />
          <ReportStat label="Sem compra registrada" value={formatInteger(semCompra)} />
          <ReportStat label="Total comprado" value={formatCurrency(totalComprado)} />
          <ReportStat label="Pedidos" value={formatInteger(totalPedidos)} />
          <ReportStat
            label="Ticket médio por pedido"
            value={totalPedidos > 0 ? formatCurrency(totalComprado / totalPedidos) : "—"}
          />
        </div>

        <p className="mt-2 text-[10px] text-neutral-600">
          Um pedido corresponde às entradas de estoque do mesmo fornecedor lançadas no mesmo dia.
          {derived
            ? " O cadastro de fornecedores ainda não está publicado no servidor: os dados abaixo saem do campo fornecedor dos produtos e das entradas de estoque, e por isso as colunas de contato aparecem vazias."
            : ""}
        </p>
      </ReportSection>

      <ReportSection title="Fornecedores">
        {ordered.length === 0 ? (
          <p className="text-[11px] text-neutral-600">
            Nenhum fornecedor encontrado com os filtros escolhidos.
          </p>
        ) : (
          <ReportTable
            head={
              <>
                <th className="py-1 pr-2 font-semibold">Fornecedor</th>
                <th className="py-1 pr-2 font-semibold">CNPJ / CPF</th>
                <th className="py-1 pr-2 font-semibold">Contato</th>
                <th className="py-1 pr-2 font-semibold">Situação</th>
                <th className="py-1 pr-2 text-right font-semibold">Produtos</th>
                <th className="py-1 pr-2 text-right font-semibold">Pedidos</th>
                <th className="py-1 pr-2 font-semibold">Última compra</th>
                <th className="py-1 pr-2 text-right font-semibold">Valor da última</th>
                <th className="py-1 text-right font-semibold">Total comprado</th>
              </>
            }
          >
            {ordered.map((supplier) => (
              <tr key={supplier.id} className="border-b border-neutral-200 align-top">
                <td className="py-1 pr-2">
                  {supplier.name}
                  {supplier.tradeName ? (
                    <span className="block text-[10px] text-neutral-600">{supplier.tradeName}</span>
                  ) : null}
                </td>
                <td className="tabular py-1 pr-2">
                  {displayOrDash(formatDocument(supplier.document))}
                </td>
                <td className="py-1 pr-2">
                  {displayOrDash(formatPhone(supplier.phone || supplier.whatsapp))}
                  {supplier.email ? (
                    <span className="block text-[10px] text-neutral-600">{supplier.email}</span>
                  ) : null}
                </td>
                <td className="py-1 pr-2">{supplier.isActive ? "Ativo" : "Inativo"}</td>
                <td className="tabular py-1 pr-2 text-right">
                  {formatInteger(supplier.productCount)}
                </td>
                <td className="tabular py-1 pr-2 text-right">
                  {formatInteger(supplier.purchaseCount)}
                </td>
                <td className="tabular whitespace-nowrap py-1 pr-2">
                  {supplier.lastPurchaseAt ? formatDate(supplier.lastPurchaseAt) : "—"}
                </td>
                <td className="tabular py-1 pr-2 text-right">
                  {supplier.lastPurchaseAmount > 0
                    ? formatCurrency(supplier.lastPurchaseAmount)
                    : "—"}
                </td>
                <td className="tabular py-1 text-right font-semibold">
                  {formatCurrency(supplier.totalPurchased)}
                </td>
              </tr>
            ))}
          </ReportTable>
        )}

        <div
          className="mt-2 flex justify-between border-t-2 border-black pt-1.5 text-[12px] font-semibold"
          data-report-break-avoid
        >
          <span>
            {formatInteger(ordered.length)} fornecedor(es) · {formatInteger(totalPedidos)} pedido(s)
          </span>
          <span className="tabular">{formatCurrency(totalComprado)}</span>
        </div>
      </ReportSection>
    </PrintableReport>
  );
}
