"use client";

import {
  PrintableReport,
  ReportSection,
  ReportStat,
  ReportTable,
} from "@/components/reports/PrintableReport";
import { cashBreakdown } from "@/lib/cash/breakdown";
import { formatCurrency, formatInteger, roundMoney } from "@/lib/utils/currency";
import { formatDate, formatTime } from "@/lib/utils/date";
import { CASH_STATUS_LABELS } from "@/lib/utils/labels";
import type { CashRegister } from "@/types/cash";
import type { Settings } from "@/types/settings";

interface CashRegistersReportProps {
  registers: CashRegister[];
  /** Recorte que gerou esta lista, impresso no cabecalho da primeira secao. */
  filterLabel: string;
  settings?: Settings | null;
  generatedAt: Date;
}

/** "—" quando o backend ainda nao separa aquela forma de pagamento. */
function money(value: number | null): string {
  return value === null ? "—" : formatCurrency(value);
}

/**
 * Relatorio geral de caixas, em folha A4.
 *
 * Um turno por linha, com a separacao por forma de pagamento que a tela de
 * caixa ja usa — inclusive na parte que o backend ainda nao envia, que sai como
 * "—" e nao como R$ 0,00. A diferenca entre as duas coisas e o relatorio
 * inteiro: zero em Pix e uma informacao; nao saber quanto foi em Pix e outra.
 *
 * A conferencia (esperado x contado) so aparece para turno FECHADO. Num turno
 * aberto o esperado ainda se mexe a cada venda, e imprimi-lo daria ao operador
 * um numero para "acertar" antes de contar a gaveta.
 */
export function CashRegistersReport({
  registers,
  filterLabel,
  settings,
  generatedAt,
}: CashRegistersReportProps) {
  const breakdowns = registers.map((register) => ({
    register,
    breakdown: cashBreakdown(register.totals),
  }));

  const totalGeral = roundMoney(breakdowns.reduce((sum, item) => sum + item.breakdown.total, 0));
  const totalDinheiro = roundMoney(breakdowns.reduce((sum, item) => sum + item.breakdown.cash, 0));
  const totalVendas = breakdowns.reduce((sum, item) => sum + item.breakdown.salesCount, 0);

  const fechados = registers.filter((register) => register.status === "CLOSED");
  const comDiferenca = fechados.filter((register) => (register.difference ?? 0) !== 0);
  const somaDiferencas = roundMoney(
    fechados.reduce((sum, register) => sum + (register.difference ?? 0), 0),
  );

  return (
    <PrintableReport
      title="Relatório de caixas"
      subject={filterLabel}
      settings={settings}
      generatedAt={generatedAt}
    >
      <ReportSection title="Resumo do período">
        <div className="grid grid-cols-3 gap-2" data-report-break-avoid>
          <ReportStat label="Turnos no período" value={formatInteger(registers.length)} />
          <ReportStat label="Turnos fechados" value={formatInteger(fechados.length)} />
          <ReportStat label="Vendas registradas" value={formatInteger(totalVendas)} />
          <ReportStat label="Total recebido" value={formatCurrency(totalGeral)} />
          <ReportStat label="Recebido em dinheiro" value={formatCurrency(totalDinheiro)} />
          <ReportStat
            label="Turnos com diferença"
            value={`${formatInteger(comDiferenca.length)} · ${formatCurrency(somaDiferencas)}`}
          />
        </div>

        <p className="mt-2 text-[10px] text-neutral-600">
          Só o dinheiro passa pela gaveta e entra na conferência do fechamento. Pix, crédito e
          débito são recebimentos eletrônicos e aparecem separados.
        </p>
      </ReportSection>

      <ReportSection title="Turnos">
        {registers.length === 0 ? (
          <p className="text-[11px] text-neutral-600">
            Nenhum caixa encontrado com os filtros escolhidos.
          </p>
        ) : (
          <ReportTable
            head={
              <>
                <th className="py-1 pr-2 font-semibold">Caixa</th>
                <th className="py-1 pr-2 font-semibold">Responsável</th>
                <th className="py-1 pr-2 font-semibold">Abertura</th>
                <th className="py-1 pr-2 font-semibold">Fechamento</th>
                <th className="py-1 pr-2 text-right font-semibold">Inicial</th>
                <th className="py-1 pr-2 text-right font-semibold">Dinheiro</th>
                <th className="py-1 pr-2 text-right font-semibold">Pix</th>
                <th className="py-1 pr-2 text-right font-semibold">Crédito</th>
                <th className="py-1 pr-2 text-right font-semibold">Débito</th>
                <th className="py-1 pr-2 text-right font-semibold">Vendas</th>
                <th className="py-1 text-right font-semibold">Total</th>
              </>
            }
          >
            {breakdowns.map(({ register, breakdown }) => (
              <tr key={register.id} className="border-b border-neutral-200">
                <td className="py-1 pr-2">
                  #{register.registerNumber}
                  <span className="block text-[10px] text-neutral-600">
                    {CASH_STATUS_LABELS[register.status]}
                  </span>
                </td>
                <td className="py-1 pr-2">{register.user?.name ?? "—"}</td>
                <td className="tabular whitespace-nowrap py-1 pr-2">
                  {formatDate(register.openedAt)}
                  <span className="block text-[10px] text-neutral-600">
                    {formatTime(register.openedAt)}
                  </span>
                </td>
                <td className="tabular whitespace-nowrap py-1 pr-2">
                  {register.closedAt ? formatDate(register.closedAt) : "—"}
                  <span className="block text-[10px] text-neutral-600">
                    {register.closedAt ? formatTime(register.closedAt) : "em aberto"}
                  </span>
                </td>
                <td className="tabular py-1 pr-2 text-right">
                  {formatCurrency(register.openingAmount)}
                </td>
                <td className="tabular py-1 pr-2 text-right">{formatCurrency(breakdown.cash)}</td>
                <td className="tabular py-1 pr-2 text-right">{money(breakdown.pix)}</td>
                <td className="tabular py-1 pr-2 text-right">{money(breakdown.credit)}</td>
                <td className="tabular py-1 pr-2 text-right">{money(breakdown.debit)}</td>
                <td className="tabular py-1 pr-2 text-right">
                  {formatInteger(breakdown.salesCount)}
                </td>
                <td className="tabular py-1 text-right font-semibold">
                  {formatCurrency(breakdown.total)}
                </td>
              </tr>
            ))}
          </ReportTable>
        )}
      </ReportSection>
    </PrintableReport>
  );
}
