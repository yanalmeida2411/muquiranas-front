import { describe, expect, it } from "vitest";
import {
  describeEarnRule,
  describeExpiryRule,
  formatPoints,
  formatPointsShort,
  formatPointsSigned,
  pointsForAmount,
} from "./loyalty";
import type { LoyaltyConfig } from "@/types/loyalty";

function makeConfig(overrides: Partial<LoyaltyConfig> = {}): LoyaltyConfig {
  return {
    enabled: true,
    amountPerPoint: 5,
    pointsPerUnit: 10,
    expiryDays: 365,
    ...overrides,
  };
}

describe("formatacao de pontos", () => {
  it("usa singular para um ponto", () => {
    expect(formatPoints(1)).toBe("1 ponto");
  });

  it("usa plural e separador de milhar", () => {
    expect(formatPoints(1250)).toBe("1.250 pontos");
  });

  it("nunca mostra casas decimais — ponto e inteiro", () => {
    expect(formatPointsShort(1250.7)).toBe("1.251 pts");
  });

  it("mostra o sinal no extrato", () => {
    expect(formatPointsSigned(100)).toBe("+100 pts");
    expect(formatPointsSigned(-200)).toBe("−200 pts");
    expect(formatPointsSigned(0)).toBe("0 pts");
  });
});

describe("pointsForAmount", () => {
  it("aplica a regra configurada", () => {
    // R$ 5 = 10 pontos; R$ 50 = 100 pontos.
    expect(pointsForAmount(50, makeConfig())).toBe(100);
  });

  it("conta apenas blocos completos", () => {
    // R$ 9 com regra de R$ 5 gera um bloco, nao 1,8 blocos.
    expect(pointsForAmount(9, makeConfig())).toBe(10);
  });

  it("nao gera pontos abaixo do primeiro bloco", () => {
    expect(pointsForAmount(4.99, makeConfig())).toBe(0);
  });

  it("nao gera pontos com o programa desligado", () => {
    expect(pointsForAmount(100, makeConfig({ enabled: false }))).toBe(0);
  });

  it("nao quebra sem configuracao carregada", () => {
    expect(pointsForAmount(100, undefined)).toBe(0);
  });
});

describe("descricao das regras", () => {
  it("explica como o cliente ganha pontos", () => {
    expect(describeEarnRule(makeConfig())).toContain("10 pontos");
  });

  it("diz quando os pontos nao expiram", () => {
    expect(describeExpiryRule(makeConfig({ expiryDays: 0 }))).toBe("Os pontos não expiram.");
  });

  it("informa a janela de expiracao quando existe", () => {
    expect(describeExpiryRule(makeConfig({ expiryDays: 90 }))).toContain("90 dias");
  });
});
