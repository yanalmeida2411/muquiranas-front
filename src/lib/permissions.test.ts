import { describe, expect, it } from "vitest";
import {
  canOperateRegister,
  capabilityOrigin,
  homeFor,
  overrideCount,
  roleCan,
  toPermissionDelta,
  userCan,
  ALL_CAPABILITIES,
  HOME_BY_ROLE,
  type Capability,
} from "./permissions";
import { visibleNavItems } from "@/components/layout/navigation";

describe("rota inicial por perfil", () => {
  it("quem opera o balcao entra direto no PDV", () => {
    expect(homeFor("CASHIER")).toBe("/pdv");
    expect(homeFor("SELLER")).toBe("/pdv");
    expect(HOME_BY_ROLE.CASHIER).toBe("/pdv");
  });

  it("quem le o negocio cai no dashboard", () => {
    expect(homeFor("ADMIN")).toBe("/");
    expect(homeFor("MANAGER")).toBe("/");
    expect(homeFor("FINANCE")).toBe("/");
  });

  it("sem perfil, o login", () => {
    expect(homeFor(undefined)).toBe("/login");
  });
});

describe("acesso ao dashboard", () => {
  it("quem esta no balcao nao ve o dashboard", () => {
    expect(roleCan("CASHIER", "dashboard.view")).toBe(false);
    expect(roleCan("SELLER", "dashboard.view")).toBe(false);
  });

  it("administrador, gerente e financeiro veem", () => {
    expect(roleCan("ADMIN", "dashboard.view")).toBe(true);
    expect(roleCan("MANAGER", "dashboard.view")).toBe(true);
    expect(roleCan("FINANCE", "dashboard.view")).toBe(true);
  });

  it("o item Dashboard some do menu de quem esta no balcao", () => {
    const hrefs = visibleNavItems({ role: "CASHIER" }).map((item) => item.href);

    expect(hrefs).not.toContain("/");
    expect(hrefs).toContain("/pdv");
  });
});

describe("CAIXA herda exatamente o conjunto do antigo operador de balcao", () => {
  // Esta lista e a garantia da migracao: se ela mudar, o usuario que hoje e
  // SELLER e for convertido para CAIXA perde alguma coisa no caminho.
  // Ver CONTRACT-DELTA-CARGOS.md.
  const operacao = [
    "sales.create",
    "sales.view",
    "tabs.operate",
    "products.view",
    "customers.view",
    "customers.manage",
    "inventory.view",
    "cash.open",
    "cash.close",
    "cash.movement",
    "loyalty.operate",
  ] as const;

  it.each(operacao)("continua podendo %s", (capability) => {
    expect(roleCan("CASHIER", capability)).toBe(true);
  });

  const gestao = [
    "dashboard.view",
    "sales.cancel",
    "products.manage",
    "cash.history",
    "cash.reopen",
    "financial.view",
    "analytics.view",
    "users.manage",
    "audit.view",
    "settings.manage",
  ] as const;

  it.each(gestao)("continua sem poder %s", (capability) => {
    expect(roleCan("CASHIER", capability)).toBe(false);
  });

  it("as telas do balcao continuam no menu dele", () => {
    const hrefs = visibleNavItems({ role: "CASHIER" }).map((item) => item.href);

    for (const href of [
      "/pdv",
      "/comandas",
      "/caixa",
      "/vendas",
      "/produtos",
      "/clientes",
      "/estoque",
    ]) {
      expect(hrefs).toContain(href);
    }
  });
});

describe("VENDEDOR vende, mas nao opera a gaveta", () => {
  it("mantem o que precisa para atender", () => {
    for (const capability of [
      "sales.create",
      "sales.view",
      "tabs.operate",
      "products.view",
      "customers.view",
      "customers.manage",
      "loyalty.operate",
    ] as const) {
      expect(roleCan("SELLER", capability)).toBe(true);
    }
  });

  it("nao abre, nao sangra e nao fecha caixa", () => {
    expect(roleCan("SELLER", "cash.open")).toBe(false);
    expect(roleCan("SELLER", "cash.close")).toBe(false);
    expect(roleCan("SELLER", "cash.movement")).toBe(false);
  });

  it("o item Caixa some do menu dele — a tela responderia 403", () => {
    const hrefs = visibleNavItems({ role: "SELLER" }).map((item) => item.href);

    expect(hrefs).not.toContain("/caixa");
    expect(hrefs).toContain("/pdv");
    expect(hrefs).toContain("/comandas");
  });
});

describe("GERENTE toca o bar, nao o sistema", () => {
  it("gerencia catalogo, estoque, fornecedores e metas", () => {
    for (const capability of [
      "products.manage",
      "categories.manage",
      "inventory.adjust",
      "suppliers.manage",
      "goals.manage",
      "financial.view",
      "analytics.view",
      "reports.generate",
      "sales.cancel",
      "cash.history",
    ] as const) {
      expect(roleCan("MANAGER", capability)).toBe(true);
    }
  });

  it("nao mexe em usuario, configuracao nem auditoria", () => {
    expect(roleCan("MANAGER", "users.manage")).toBe(false);
    expect(roleCan("MANAGER", "settings.manage")).toBe(false);
    expect(roleCan("MANAGER", "audit.view")).toBe(false);
  });

  it("nao reabre caixa fechado — isso desfaria uma conferencia assinada", () => {
    expect(roleCan("MANAGER", "cash.reopen")).toBe(false);
    expect(roleCan("ADMIN", "cash.reopen")).toBe(true);
  });
});

describe("FINANCEIRO confere dinheiro, nao vende", () => {
  it("le caixa, financeiro, analytics e relatorios", () => {
    for (const capability of [
      "cash.history",
      "cash.close",
      "cash.movement",
      "financial.view",
      "expenses.manage",
      "analytics.view",
      "reports.generate",
      "sales.view",
    ] as const) {
      expect(roleCan("FINANCE", capability)).toBe(true);
    }
  });

  it("nao registra venda: quem confere o caixa nao e quem opera o balcao", () => {
    expect(roleCan("FINANCE", "sales.create")).toBe(false);
  });

  it("nao altera catalogo nem administra o sistema", () => {
    expect(roleCan("FINANCE", "products.manage")).toBe(false);
    expect(roleCan("FINANCE", "inventory.adjust")).toBe(false);
    expect(roleCan("FINANCE", "users.manage")).toBe(false);
    expect(roleCan("FINANCE", "settings.manage")).toBe(false);
  });
});

describe("cargo desconhecido nao vira acesso liberado", () => {
  it("um cargo que o front ainda nao conhece nao pode nada", () => {
    // Se o backend publicar um cargo antes do front, a pessoa ve a tela vazia —
    // que e chato, e correto. O contrario seria abrir o sistema por engano.
    const desconhecido = "DIRETOR" as unknown as Parameters<typeof roleCan>[0];

    expect(roleCan(desconhecido, "sales.create")).toBe(false);
    expect(roleCan(desconhecido, "users.manage")).toBe(false);
  });
});

describe("caixa: cada um opera o proprio turno", () => {
  // A regra vale no backend (403 quando alguem aponta para o caixa de outro
  // operador). Aqui garantimos que a tela nao oferece o que o servidor recusa —
  // nem esconde o que ele permite.
  it("o operador fecha o caixa dele", () => {
    expect(roleCan("CASHIER", "cash.close")).toBe(true);
    expect(canOperateRegister("CASHIER", "u1", "u1")).toBe(true);
  });

  it("o operador nao opera o caixa de outro operador", () => {
    expect(canOperateRegister("CASHIER", "u1", "u2")).toBe(false);
  });

  it("administrador e gerente passam por qualquer turno", () => {
    expect(canOperateRegister("ADMIN", "admin", "u2")).toBe(true);
    expect(canOperateRegister("MANAGER", "gerente", "u2")).toBe(true);
  });

  it("o financeiro confere, mas nao fecha o turno do outro", () => {
    expect(canOperateRegister("FINANCE", "fin", "u2")).toBe(false);
  });

  it("sem sessao, ninguem opera nada", () => {
    expect(canOperateRegister(undefined, "u1", "u1")).toBe(false);
  });

  it("o historico de todos os turnos nao e do balcao", () => {
    expect(roleCan("CASHIER", "cash.history")).toBe(false);
    expect(roleCan("ADMIN", "cash.history")).toBe(true);
    expect(roleCan("FINANCE", "cash.history")).toBe(true);
  });
});

describe("fornecedores", () => {
  it("nao aparece no menu de quem esta no balcao", () => {
    expect(roleCan("CASHIER", "suppliers.manage")).toBe(false);
    expect(visibleNavItems({ role: "CASHIER" }).map((item) => item.href)).not.toContain(
      "/fornecedores",
    );
  });

  it("aparece para administrador e gerente", () => {
    expect(visibleNavItems({ role: "ADMIN" }).map((item) => item.href)).toContain("/fornecedores");
    expect(visibleNavItems({ role: "MANAGER" }).map((item) => item.href)).toContain(
      "/fornecedores",
    );
  });
});

describe("ajuste individual de permissao", () => {
  it("sem ajuste, o usuario e exatamente o cargo dele", () => {
    for (const capability of ALL_CAPABILITIES) {
      expect(userCan({ role: "CASHIER" }, capability)).toBe(roleCan("CASHIER", capability));
      expect(userCan({ role: "ADMIN" }, capability)).toBe(true);
    }
  });

  it("granted libera o que o cargo nao da", () => {
    const joao = {
      role: "CASHIER" as const,
      permissions: { granted: ["analytics.view" as const] },
    };

    expect(roleCan("CASHIER", "analytics.view")).toBe(false);
    expect(userCan(joao, "analytics.view")).toBe(true);
    // E so aquilo: liberar analytics nao abre o resto da gestao.
    expect(userCan(joao, "financial.view")).toBe(false);
  });

  it("revoked tira o que o cargo da — inclusive do administrador", () => {
    const restrito = {
      role: "ADMIN" as const,
      permissions: { revoked: ["settings.manage" as const] },
    };

    expect(userCan(restrito, "settings.manage")).toBe(false);
    expect(userCan(restrito, "users.manage")).toBe(true);
  });

  it("um vendedor pode receber a gaveta sem virar CAIXA", () => {
    // O caso real: o garcom cobre o intervalo do caixa duas vezes por semana.
    const garcom = { role: "SELLER" as const, permissions: { granted: ["cash.open" as const] } };

    expect(userCan(garcom, "cash.open")).toBe(true);
    expect(userCan(garcom, "cash.close")).toBe(false);
    expect(visibleNavItems(garcom).map((item) => item.href)).toContain("/caixa");
  });

  it("bloquear vence liberar: a tela nunca oferece mais do que o admin quis", () => {
    const conflito = {
      role: "CASHIER" as const,
      permissions: { granted: ["sales.cancel" as const], revoked: ["sales.cancel" as const] },
    };

    expect(userCan(conflito, "sales.cancel")).toBe(false);
  });

  it("sem usuario, nada e permitido", () => {
    expect(userCan(undefined, "sales.create")).toBe(false);
    expect(userCan(null, "products.view")).toBe(false);
  });

  it("o menu segue o ajuste individual, nao so o cargo", () => {
    const hrefs = visibleNavItems({
      role: "CASHIER",
      permissions: { granted: ["analytics.view"] },
    }).map((item) => item.href);

    expect(hrefs).toContain("/analytics");
    expect(hrefs).not.toContain("/financeiro");
  });

  it("bloquear o PDV de um operador tira o item do menu dele", () => {
    const hrefs = visibleNavItems({
      role: "CASHIER",
      permissions: { revoked: ["sales.create"] },
    }).map((item) => item.href);

    expect(hrefs).not.toContain("/pdv");
    expect(hrefs).toContain("/comandas");
  });

  it("quem ganha o dashboard passa a cair nele no login", () => {
    expect(homeFor({ role: "CASHIER" })).toBe("/pdv");
    expect(homeFor({ role: "CASHIER", permissions: { granted: ["dashboard.view"] } })).toBe("/");
    // Dashboard bloqueado nao pode devolver a pessoa para o dashboard.
    expect(homeFor({ role: "ADMIN", permissions: { revoked: ["dashboard.view"] } })).toBe("/pdv");
    expect(homeFor({ role: "CASHIER", permissions: { revoked: ["sales.create"] } })).toBe(
      "/comandas",
    );
  });
});

describe("delta de permissoes", () => {
  it("guarda so a diferenca em relacao ao cargo", () => {
    // O admin marcou, para um operador de caixa: tudo que o cargo ja dava,
    // menos fechar o caixa. Mais analytics.
    const allowed = new Set<Capability>(
      ALL_CAPABILITIES.filter((capability) => roleCan("CASHIER", capability)),
    );
    allowed.add("analytics.view");
    allowed.delete("cash.close");

    const delta = toPermissionDelta("CASHIER", allowed);

    expect(delta.granted).toEqual(["analytics.view"]);
    expect(delta.revoked).toEqual(["cash.close"]);
  });

  it("sem divergencia, o delta e vazio — o usuario volta a seguir o cargo", () => {
    const allowed = new Set<Capability>(
      ALL_CAPABILITIES.filter((capability) => roleCan("ADMIN", capability)),
    );

    expect(toPermissionDelta("ADMIN", allowed)).toEqual({ granted: [], revoked: [] });
  });

  it("o delta e recalculado por cargo: promover nao arrasta a lista antiga", () => {
    // O mesmo conjunto de decisoes vira deltas diferentes conforme o cargo,
    // que e o motivo de guardar a diferenca em vez da lista fechada.
    const allowed = new Set<Capability>(["sales.create", "sales.view", "cash.open"]);

    expect(toPermissionDelta("SELLER", allowed).granted).toEqual(["cash.open"]);
    expect(toPermissionDelta("CASHIER", allowed).granted).toEqual([]);
  });

  it("o delta sobrevive a ida e volta: aplicar de novo reproduz as mesmas decisoes", () => {
    const allowed = new Set<Capability>(["sales.create", "sales.view", "analytics.view"]);
    const delta = toPermissionDelta("CASHIER", allowed);
    const subject = { role: "CASHIER" as const, permissions: delta };

    for (const capability of ALL_CAPABILITIES) {
      expect(userCan(subject, capability)).toBe(allowed.has(capability));
    }
  });

  it("conta como ajuste apenas o que realmente diverge do cargo", () => {
    // "granted" de algo que o cargo ja da nao e ajuste nenhum.
    expect(overrideCount({ role: "CASHIER", permissions: { granted: ["sales.create"] } })).toBe(0);
    expect(overrideCount({ role: "CASHIER", permissions: { granted: ["analytics.view"] } })).toBe(
      1,
    );
    expect(
      overrideCount({
        role: "CASHIER",
        permissions: { granted: ["analytics.view"], revoked: ["cash.close"] },
      }),
    ).toBe(2);
    expect(overrideCount({ role: "ADMIN" })).toBe(0);
  });

  it("a origem da permissao e legivel na tela", () => {
    expect(capabilityOrigin({ role: "CASHIER" }, "sales.create")).toBe("role-allowed");
    expect(capabilityOrigin({ role: "CASHIER" }, "analytics.view")).toBe("role-denied");
    expect(
      capabilityOrigin(
        { role: "CASHIER", permissions: { granted: ["analytics.view"] } },
        "analytics.view",
      ),
    ).toBe("granted");
    expect(
      capabilityOrigin({ role: "ADMIN", permissions: { revoked: ["audit.view"] } }, "audit.view"),
    ).toBe("revoked");
  });
});
