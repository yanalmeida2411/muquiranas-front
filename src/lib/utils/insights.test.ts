import { describe, expect, it } from "vitest";
import { resolveInsightAction } from "./insights";
import { roleCan, type Capability } from "@/lib/permissions";

const asAdmin = (capability: Capability) => roleCan("ADMIN", capability);
const asSeller = (capability: Capability) => roleCan("SELLER", capability);

function action(type: string, link = "") {
  return resolveInsightAction({ type, link }, asAdmin);
}

describe("destino dos insights", () => {
  it("traduz as sub-rotas de analytics, que aqui sao abas", () => {
    expect(action("PEAK_PERIOD", "/analytics/movimento")?.href).toBe("/analytics?aba=movimento");
    expect(action("PRODUCT_PAIR", "/analytics/cesta")?.href).toBe("/analytics?aba=produtos");
  });

  it("manda o insight de produto para a listagem, que abre o cadastro pelo id", () => {
    expect(action("DECLINING_PRODUCT", "/produtos/abc-123")?.href).toBe(
      "/produtos?produto=abc-123",
    );
  });

  it("leva alerta de validade para a aba de alertas do estoque", () => {
    expect(action("EXPIRING_PRODUCTS", "/estoque?filtro=vencendo")?.href).toBe(
      "/estoque?tab=alertas",
    );
  });

  it("mantem o link quando ele ja aponta para uma rota real", () => {
    expect(action("GOAL_PROJECTION", "/metas")?.href).toBe("/metas");
    expect(action("CASH_DIFFERENCE", "/caixa")?.href).toBe("/caixa");
  });

  it("descarta rota que nao existe neste front", () => {
    expect(action("UNKNOWN_THING", "/relatorio-magico")).toBeNull();
  });

  it("cai no tipo do insight quando o link vem vazio", () => {
    expect(action("INACTIVE_CUSTOMERS")?.href).toBe("/analytics?aba=clientes");
    expect(action("REVENUE_TREND")?.href).toBe("/analytics?aba=movimento");
  });

  it("deduz o assunto pelo nome do tipo — insight novo nao nasce sem destino", () => {
    expect(action("CASH_SHORTAGE")?.href).toBe("/caixa");
    expect(action("SUPPLIER_PRICE_UP")?.href).toBe("/fornecedores");
  });

  it("nao oferece destino que o perfil nao pode abrir", () => {
    const insight = { type: "REVENUE_TREND", link: "/analytics/movimento" };

    expect(resolveInsightAction(insight, asSeller)).toBeNull();
    expect(resolveInsightAction(insight, asAdmin)).not.toBeNull();
  });

  it("traz um rotulo que diz para onde o clique leva", () => {
    expect(action("EXPIRING_PRODUCTS")?.label).toBe("Ver no estoque");
    expect(action("GOAL_PROJECTION")?.label).toBe("Ver as metas");
  });
});
