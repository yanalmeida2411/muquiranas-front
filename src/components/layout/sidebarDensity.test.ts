import { describe, expect, it } from "vitest";
import { NAV_SECTIONS, visibleSections } from "./navigation";
import {
  DENSITY_ORDER,
  navShape,
  pickDensity,
  requiredHeight,
  SIDEBAR_CHROME_HEIGHT,
} from "./sidebarDensity";

/** Altura util da navegacao numa janela de `viewport` px de altura. */
function availableIn(viewport: number): number {
  return viewport - SIDEBAR_CHROME_HEIGHT;
}

const ADMIN = { role: "ADMIN" as const };
const SELLER = { role: "SELLER" as const };

describe("forma da navegacao", () => {
  it("o administrador ve todos os itens do menu", () => {
    const shape = navShape(visibleSections(ADMIN));

    expect(shape.itemCount).toBe(NAV_SECTIONS.flatMap((section) => section.items).length);
    expect(shape.sectionCount).toBe(4);
    // O grupo do topo nao tem cabecalho; os outros tres tem.
    expect(shape.titledSectionCount).toBe(3);
  });

  it("o vendedor ve menos itens — e por isso sobra espaco para ele", () => {
    const admin = navShape(visibleSections(ADMIN));
    const seller = navShape(visibleSections(SELLER));

    expect(seller.itemCount).toBeLessThan(admin.itemCount);
  });
});

describe("altura necessaria por densidade", () => {
  const shape = navShape(visibleSections(ADMIN));

  it("cada nivel ocupa menos que o anterior", () => {
    const heights = DENSITY_ORDER.map((density) => requiredHeight(shape, density));

    for (let index = 1; index < heights.length; index++) {
      expect(heights[index]).toBeLessThan(heights[index - 1]);
    }
  });

  it("recolhida, o cabecalho de texto some da conta", () => {
    expect(requiredHeight(shape, "comfortable", true)).toBeLessThan(
      requiredHeight(shape, "comfortable", false),
    );
  });
});

describe("o menu do administrador cabe sem rolagem", () => {
  const shape = navShape(visibleSections(ADMIN));

  // Estes tres numeros sao os alvos reais: monitor, notebook grande e o
  // notebook de 1366x768 (a tela mais apertada que o bar usa, ja descontando a
  // barra do sistema e o cromo do navegador).
  it.each([
    [1080, "comfortable"],
    [900, "cozy"],
    [660, "compact"],
  ] as const)("em %ipx de altura usa a densidade %s", (viewport, expected) => {
    const result = pickDensity(availableIn(viewport), shape);

    expect(result.fits).toBe(true);
    expect(result.density).toBe(expected);
  });

  it("nenhum item fica de fora: a conta cobre TODOS os itens visiveis", () => {
    const { density } = pickDensity(availableIn(660), shape);
    const perItem = requiredHeight(shape, density) / shape.itemCount;

    // Se algum item tivesse sido descartado da conta, a altura media por item
    // estouraria — este teste falha se a formula parar de somar tudo.
    expect(perItem).toBeGreaterThan(26);
    expect(perItem).toBeLessThan(40);
  });

  it("em janela baixa demais, prefere rolar sem barra a apertar mais", () => {
    const result = pickDensity(200, shape);

    expect(result.density).toBe("compact");
    expect(result.fits).toBe(false);
  });
});

describe("o menu do vendedor cabe folgado", () => {
  it("cabe no espacamento confortavel ate num notebook baixo", () => {
    const shape = navShape(visibleSections(SELLER));
    const result = pickDensity(availableIn(660), shape);

    expect(result.fits).toBe(true);
    expect(result.density).toBe("comfortable");
  });
});
