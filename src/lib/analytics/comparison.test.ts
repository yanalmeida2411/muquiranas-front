import { describe, expect, it } from "vitest";
import {
  buildComparison,
  describeChange,
  isCompleteWindow,
  lengthMismatch,
  metricComparison,
  previousWindow,
  windowLength,
} from "./comparison";
import type { AnalyticsOverview } from "@/types/analytics";

function overview(values: Partial<AnalyticsOverview>): AnalyticsOverview {
  return {
    revenue: 0,
    profit: 0,
    averageTicket: 0,
    salesCount: 0,
    customerCount: 0,
    itemsSold: 0,
    ...values,
  } as AnalyticsOverview;
}

describe("tamanho da janela", () => {
  it("conta as duas pontas", () => {
    expect(windowLength({ startDate: "2026-08-01", endDate: "2026-08-15" })).toBe(15);
    expect(windowLength({ startDate: "2026-08-10", endDate: "2026-08-10" })).toBe(1);
  });

  it("mes cheio, mes curto e ano bissexto", () => {
    expect(windowLength({ startDate: "2026-08-01", endDate: "2026-08-31" })).toBe(31);
    expect(windowLength({ startDate: "2026-02-01", endDate: "2026-02-28" })).toBe(28);
    expect(windowLength({ startDate: "2028-02-01", endDate: "2028-02-29" })).toBe(29);
  });

  it("o ano inteiro", () => {
    expect(windowLength({ startDate: "2026-01-01", endDate: "2026-12-31" })).toBe(365);
  });
});

describe("janela anterior de mesma duracao", () => {
  it("15 dias de agosto voltam 15 dias, atravessando a virada do mes", () => {
    // 01/08–15/08 tem 15 dias; os 15 dias anteriores terminam em 31/07.
    expect(previousWindow({ startDate: "2026-08-01", endDate: "2026-08-15" })).toEqual({
      startDate: "2026-07-17",
      endDate: "2026-07-31",
    });
  });

  it("atravessa a virada do ano", () => {
    expect(previousWindow({ startDate: "2027-01-01", endDate: "2027-01-07" })).toEqual({
      startDate: "2026-12-25",
      endDate: "2026-12-31",
    });
  });

  it("mes de 31 dias volta para um mes de 30, sem esticar a janela", () => {
    // Agosto tem 31 dias. A janela anterior tem 31 dias tambem — ela come um
    // pedaco de junho, e e isso mesmo: comparar 31 com 30 inventaria variacao.
    const previous = previousWindow({ startDate: "2026-08-01", endDate: "2026-08-31" });

    expect(previous).toEqual({ startDate: "2026-07-01", endDate: "2026-07-31" });
    expect(windowLength(previous)).toBe(31);
  });

  it("marco volta para fevereiro mantendo 31 dias", () => {
    const previous = previousWindow({ startDate: "2026-03-01", endDate: "2026-03-31" });

    expect(windowLength(previous)).toBe(31);
    expect(previous.endDate).toBe("2026-02-28");
    expect(previous.startDate).toBe("2026-01-29");
  });

  it("um dia volta um dia", () => {
    expect(previousWindow({ startDate: "2026-03-01", endDate: "2026-03-01" })).toEqual({
      startDate: "2026-02-28",
      endDate: "2026-02-28",
    });
  });

  it("29 de fevereiro existe em ano bissexto", () => {
    expect(previousWindow({ startDate: "2028-03-01", endDate: "2028-03-01" })).toEqual({
      startDate: "2028-02-29",
      endDate: "2028-02-29",
    });
  });

  it("a janela anterior nunca encosta na atual", () => {
    const current = { startDate: "2026-08-01", endDate: "2026-08-15" };
    const previous = previousWindow(current);

    expect(previous.endDate < current.startDate).toBe(true);
  });
});

describe("variacao entre duas medidas", () => {
  it("subida e queda em porcentagem", () => {
    expect(metricComparison(120, 100).changePercent).toBeCloseTo(20);
    expect(metricComparison(80, 100).changePercent).toBeCloseTo(-20);
    expect(metricComparison(100, 100).changePercent).toBe(0);
  });

  it("periodo anterior zerado nao vira porcentagem", () => {
    // Dividir por zero nao da 100%; da nada. O componente mostra "novo".
    const metric = metricComparison(500, 0);

    expect(metric.change).toBe(500);
    expect(metric.changePercent).toBe(0);
    expect(describeChange(metric)).toEqual({ kind: "new", percent: null });
  });

  it("os dois periodos zerados nao sao 'estavel'", () => {
    expect(describeChange(metricComparison(0, 0))).toEqual({ kind: "empty", percent: null });
  });

  it("cair a zero e queda total, nao 'novo'", () => {
    const change = describeChange(metricComparison(0, 300));

    expect(change.kind).toBe("gone");
    expect(change.percent).toBeCloseTo(-100);
  });

  it("distingue subida, queda e estabilidade", () => {
    expect(describeChange(metricComparison(120, 100)).kind).toBe("up");
    expect(describeChange(metricComparison(80, 100)).kind).toBe("down");
    expect(describeChange(metricComparison(100, 100)).kind).toBe("flat");
  });
});

describe("comparacao montada a partir de dois agregados", () => {
  const current = {
    window: { startDate: "2026-08-01", endDate: "2026-08-15" },
    overview: overview({
      revenue: 37_500,
      profit: 12_000,
      averageTicket: 78.125,
      salesCount: 480,
      customerCount: 300,
      itemsSold: 1_200,
    }),
  };

  const previous = {
    window: { startDate: "2026-08-16", endDate: "2026-08-30" },
    overview: overview({
      revenue: 30_000,
      profit: 9_000,
      averageTicket: 75,
      salesCount: 400,
      customerCount: 250,
      itemsSold: 1_000,
    }),
  };

  it("compara exatamente as janelas informadas", () => {
    const comparison = buildComparison("SELECTED_CUSTOM", current, previous);

    expect(comparison.currentPeriod).toEqual({
      startDate: "2026-08-01",
      endDate: "2026-08-15",
    });
    expect(comparison.previousPeriod).toEqual({
      startDate: "2026-08-16",
      endDate: "2026-08-30",
    });
  });

  it("cobre as seis medidas do painel", () => {
    const comparison = buildComparison("SELECTED_CUSTOM", current, previous);

    expect(comparison.revenue.changePercent).toBeCloseTo(25);
    expect(comparison.profit.changePercent).toBeCloseTo(33.333, 2);
    expect(comparison.salesCount.changePercent).toBeCloseTo(20);
    expect(comparison.customers.changePercent).toBeCloseTo(20);
    expect(comparison.itemsSold.changePercent).toBeCloseTo(20);
    expect(comparison.averageTicket.changePercent).toBeCloseTo(4.167, 2);
  });

  it("periodo de comparacao sem venda nenhuma nao quebra a conta", () => {
    const vazio = {
      window: { startDate: "2026-07-01", endDate: "2026-07-15" },
      overview: overview({}),
    };
    const comparison = buildComparison("SELECTED_PREVIOUS", current, vazio);

    expect(comparison.revenue.current).toBe(37_500);
    expect(comparison.revenue.previous).toBe(0);
    expect(describeChange(comparison.revenue).kind).toBe("new");
  });
});

describe("aviso de janelas desiguais", () => {
  it("silencia quando as duas tem o mesmo tamanho", () => {
    expect(
      lengthMismatch(
        { startDate: "2026-08-01", endDate: "2026-08-15" },
        { startDate: "2026-07-17", endDate: "2026-07-31" },
      ),
    ).toBeNull();
  });

  it("avisa o tamanho da outra janela quando elas diferem", () => {
    // 15 dias contra 31: a variacao passa a falar de calendario, nao de
    // desempenho — e a tela precisa dizer isso.
    expect(
      lengthMismatch(
        { startDate: "2026-08-01", endDate: "2026-08-15" },
        { startDate: "2026-07-01", endDate: "2026-07-31" },
      ),
    ).toBe(31);
  });
});

describe("janela incompleta", () => {
  it("so vale quando as duas datas existem", () => {
    expect(isCompleteWindow({ startDate: "2026-08-01", endDate: "2026-08-15" })).toBe(true);
    expect(isCompleteWindow({ startDate: "2026-08-01" })).toBe(false);
    expect(isCompleteWindow(null)).toBe(false);
    expect(isCompleteWindow(undefined)).toBe(false);
  });
});
