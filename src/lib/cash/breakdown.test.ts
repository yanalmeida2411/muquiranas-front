import { describe, expect, it } from "vitest";
import { aggregateCashBreakdowns, cashBreakdown, sumSalesByMethod } from "./breakdown";
import type { CashRegisterTotals } from "@/types/cash";

/** Totais de um turno, com os campos obrigatorios do contrato preenchidos. */
function totals(overrides: Partial<CashRegisterTotals> = {}): CashRegisterTotals {
  return {
    openingAmount: 200,
    cashSales: 0,
    cardSales: 0,
    otherSales: 0,
    salesCount: 0,
    withdrawals: 0,
    supplies: 0,
    refunds: 0,
    adjustments: 0,
    expectedAmount: 200,
    ...overrides,
  };
}

/** O cenario da validacao final do pedido: R$ 100 / 150 / 200 / 50. */
const CENARIO = totals({
  cashSales: 100,
  pixSales: 150,
  creditSales: 200,
  debitSales: 50,
  cardSales: 250,
  otherSales: 0,
  totalSales: 500,
  salesCount: 4,
  expectedAmount: 300,
});

describe("cashBreakdown", () => {
  it("separa as quatro formas sem misturar os valores", () => {
    const result = cashBreakdown(CENARIO);

    expect(result.cash).toBe(100);
    expect(result.pix).toBe(150);
    expect(result.credit).toBe(200);
    expect(result.debit).toBe(50);
    expect(result.total).toBe(500);
    expect(result.isDetailed).toBe(true);
  });

  it("mantem Pix e cartao fora do dinheiro fisico", () => {
    const result = cashBreakdown(CENARIO);

    // O esperado na gaveta e do backend e so conhece dinheiro: 200 de abertura
    // + 100 da unica venda em especie. Os 400 eletronicos ficam de fora.
    expect(CENARIO.expectedAmount).toBe(300);
    expect(result.electronic).toBe(400);
    expect(result.cash).not.toBe(result.total);
  });

  it("aceita a separacao vindo pelo mapa salesByMethod", () => {
    const result = cashBreakdown(
      totals({
        salesByMethod: { CASH: 10, PIX: 20, CREDIT_CARD: 30, DEBIT_CARD: 40 },
        salesCountByMethod: { PIX: 2 },
      }),
    );

    expect(result.cash).toBe(10);
    expect(result.pix).toBe(20);
    expect(result.credit).toBe(30);
    expect(result.debit).toBe(40);
    expect(result.total).toBe(100);
    expect(result.methods[1].count).toBe(2);
  });

  it("prefere o mapa aos campos avulsos quando os dois chegam", () => {
    const result = cashBreakdown(totals({ pixSales: 1, salesByMethod: { PIX: 99 } }));

    expect(result.pix).toBe(99);
  });

  it("devolve null no que o backend ainda nao separa, em vez de zero", () => {
    // Backend legado: so o agregado de cartao e o balde misto de "outros".
    const result = cashBreakdown(totals({ cashSales: 100, cardSales: 250, otherSales: 150 }));

    expect(result.cash).toBe(100);
    expect(result.pix).toBeNull();
    expect(result.credit).toBeNull();
    expect(result.debit).toBeNull();
    expect(result.isDetailed).toBe(false);
    // O que se sabe continua sendo mostrado: o total do cartao e o geral.
    expect(result.card).toBe(250);
    expect(result.total).toBe(500);
  });

  it("nao rotula o balde misto legado como Outros", () => {
    const result = cashBreakdown(totals({ otherSales: 150 }));

    expect(result.other).toBeNull();
    expect(result.extras).toHaveLength(0);
  });

  it("soma credito e debito no total de cartao quando vem separados", () => {
    const result = cashBreakdown(totals({ pixSales: 0, creditSales: 200, debitSales: 50 }));

    expect(result.card).toBe(250);
  });

  it("mostra transferencia e outros so quando houve movimento", () => {
    const semExtras = cashBreakdown(
      totals({ pixSales: 10, creditSales: 0, debitSales: 0, transferSales: 0 }),
    );
    expect(semExtras.extras).toHaveLength(0);

    const comExtras = cashBreakdown(
      totals({ pixSales: 10, creditSales: 0, debitSales: 0, transferSales: 30, otherSales: 5 }),
    );
    expect(comExtras.extras.map((item) => item.method)).toEqual(["TRANSFER", "OTHER"]);
  });

  it("respeita o totalSales do backend em vez de refazer a conta", () => {
    const result = cashBreakdown(
      totals({ cashSales: 1, pixSales: 1, creditSales: 1, debitSales: 1, totalSales: 42 }),
    );

    expect(result.total).toBe(42);
  });

  it("renderiza zeros quando o turno chega sem totais", () => {
    const result = cashBreakdown(null);

    expect(result.cash).toBe(0);
    expect(result.total).toBe(0);
    expect(result.salesCount).toBe(0);
    expect(result.methods).toHaveLength(4);
  });
});

describe("aggregateCashBreakdowns", () => {
  it("soma turnos mantendo cada forma na sua coluna", () => {
    const result = aggregateCashBreakdowns([
      CENARIO,
      totals({
        cashSales: 50,
        pixSales: 50,
        creditSales: 0,
        debitSales: 25,
        totalSales: 125,
        salesCount: 3,
      }),
    ]);

    expect(result.cash).toBe(150);
    expect(result.pix).toBe(200);
    expect(result.credit).toBe(200);
    expect(result.debit).toBe(75);
    expect(result.total).toBe(625);
    expect(result.salesCount).toBe(7);
    expect(result.isDetailed).toBe(true);
  });

  it("anula a forma quando um dos turnos nao sabe informa-la", () => {
    const result = aggregateCashBreakdowns([CENARIO, totals({ cashSales: 50, cardSales: 10 })]);

    expect(result.pix).toBeNull();
    expect(result.isDetailed).toBe(false);
    // Dinheiro todo turno sabe informar — este continua somando.
    expect(result.cash).toBe(150);
  });

  it("devolve zeros para uma lista vazia", () => {
    const result = aggregateCashBreakdowns([]);

    expect(result.total).toBe(0);
    expect(result.isDetailed).toBe(true);
  });
});

describe("sumSalesByMethod", () => {
  it("agrupa as vendas da tela por forma de pagamento", () => {
    const result = sumSalesByMethod([
      { paymentMethod: "CASH", total: 100 },
      { paymentMethod: "PIX", total: 150 },
      { paymentMethod: "CREDIT_CARD", total: 200 },
      { paymentMethod: "DEBIT_CARD", total: 50 },
      { paymentMethod: "PIX", total: 0.1 },
    ]);

    expect(result.CASH).toBe(100);
    expect(result.PIX).toBe(150.1);
    expect(result.CREDIT_CARD).toBe(200);
    expect(result.DEBIT_CARD).toBe(50);
    expect(result.TRANSFER).toBe(0);
  });
});
