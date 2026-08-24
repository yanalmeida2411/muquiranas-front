import { describe, expect, it } from "vitest";
import {
  formatChange,
  formatCurrency,
  formatPercent,
  formatQuantity,
  parseCurrency,
  roundMoney,
} from "./currency";

/** O separador de milhar do pt-BR no Node e U+00A0, nao um espaco comum. */
const nbsp = (value: string) => value.replace(/ /g, " ");

describe("formatCurrency", () => {
  it("formata em reais no padrao pt-BR", () => {
    expect(nbsp(formatCurrency(1234.5))).toBe("R$ 1.234,50");
    expect(nbsp(formatCurrency(0))).toBe("R$ 0,00");
  });

  it("trata null, undefined e NaN como zero em vez de quebrar a tela", () => {
    expect(nbsp(formatCurrency(null))).toBe("R$ 0,00");
    expect(nbsp(formatCurrency(undefined))).toBe("R$ 0,00");
    expect(nbsp(formatCurrency(Number.NaN))).toBe("R$ 0,00");
  });
});

describe("parseCurrency", () => {
  it("lê o formato pt-BR digitado pelo operador", () => {
    expect(parseCurrency("1.234,50")).toBe(1234.5);
    expect(parseCurrency("12,90")).toBe(12.9);
    expect(parseCurrency("R$ 8,00")).toBe(8);
  });

  it("aceita ponto decimal, que e o que vem de teclado numerico", () => {
    expect(parseCurrency("12.50")).toBe(12.5);
    expect(parseCurrency("1,234.50")).toBe(1234.5);
  });

  it("devolve 0 para entrada vazia ou sem numero", () => {
    expect(parseCurrency("")).toBe(0);
    expect(parseCurrency("abc")).toBe(0);
    expect(parseCurrency("R$")).toBe(0);
  });
});

describe("roundMoney", () => {
  it("elimina o erro classico de ponto flutuante", () => {
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
    expect(roundMoney(1.005)).toBe(1.01);
    expect(roundMoney(19.9 * 3)).toBe(59.7);
  });
});

describe("formatPercent e formatChange", () => {
  it("formata percentual com uma casa", () => {
    expect(formatPercent(12.34)).toBe("12,3%");
  });

  it("marca o sinal da variacao explicitamente", () => {
    expect(formatChange(12.4)).toBe("+12,4%");
    expect(formatChange(-3.1)).toBe("−3,1%");
    expect(formatChange(0)).toBe("0,0%");
  });
});

describe("formatQuantity", () => {
  it("mostra inteiro quando nao ha fracao", () => {
    expect(formatQuantity(3)).toBe("3");
  });

  it("mantem ate 3 casas para itens vendidos por peso", () => {
    expect(formatQuantity(1.5)).toBe("1,5");
    expect(formatQuantity(0.125)).toBe("0,125");
  });
});
