import { describe, expect, it } from "vitest";
import { auditActionLabel, auditActionTone, AUDIT_ENTITIES } from "./audit";

/**
 * O que estes testes protegem: a auditoria e a unica tela do sistema cujo
 * conteudo vem de constantes que o BACKEND cria. Um modulo novo la aparece aqui
 * sozinho — e, antes, aparecia em ingles no meio de um sistema em portugues.
 */
describe("auditActionLabel", () => {
  it("usa o rotulo do mapa quando a acao e conhecida", () => {
    expect(auditActionLabel("SALE_CREATED")).toBe("Venda registrada");
    expect(auditActionLabel("CASH_REGISTER_CLOSED")).toBe("Caixa fechado");
  });

  it("traduz sessao sem deixar termo em ingles", () => {
    expect(auditActionLabel("LOGIN_SUCCESS")).toBe("Entrada no sistema");
    expect(auditActionLabel("LOGOUT")).toBe("Saída do sistema");
  });

  it("separa alteracao de cargo de alteracao de cadastro", () => {
    // Quem audita procura por mudanca de acesso, nao por troca de telefone.
    expect(auditActionLabel("USER_ROLE_CHANGED")).toBe("Cargo alterado");
    expect(auditActionLabel("USER_PERMISSIONS_UPDATED")).toBe("Permissões ajustadas");
    expect(auditActionLabel("PERMISSION_GRANTED")).toBe("Permissão concedida");
    expect(auditActionLabel("USER_UPDATED")).toBe("Usuário alterado");
  });

  it("traduz acao desconhecida a partir do vocabulario", () => {
    // Nenhuma das tres esta no mapa: sao o formato que um modulo novo teria.
    expect(auditActionLabel("SUPPLIER_ARCHIVED")).toBe("Fornecedor");
    expect(auditActionLabel("PURCHASE_CREATED")).toBe("Compra criada");
    expect(auditActionLabel("PAYMENT_UPDATED")).toBe("Pagamento alterado");
  });

  it("concorda o verbo com o genero da entidade", () => {
    expect(auditActionLabel("CATEGORY_RESTORED")).toBe("Categoria restaurada");
    expect(auditActionLabel("PRODUCT_RESTORED")).toBe("Produto restaurado");
  });

  it("ignora o termo do meio que nao esta no vocabulario", () => {
    expect(auditActionLabel("SUPPLIER_INVOICE_CREATED")).toBe("Fornecedor criado");
  });

  it("nao esconde a acao quando nada e reconhecido", () => {
    // Pior do que mostrar em ingles e sumir com o evento: auditoria que omite
    // linha nao serve para auditar.
    expect(auditActionLabel("WEBHOOK_DISPATCHED")).toBe("Webhook dispatched");
  });
});

describe("auditActionTone", () => {
  it("respeita o tom declarado no mapa", () => {
    expect(auditActionTone("SALE_CANCELLED")).toBe("danger");
    expect(auditActionTone("SALE_CREATED")).toBe("positive");
  });

  it("mudanca de acesso e sempre destaque forte", () => {
    expect(auditActionTone("USER_ROLE_CHANGED")).toBe("danger");
    expect(auditActionTone("PERMISSION_REVOKED")).toBe("danger");
  });

  it("pinta acao destrutiva desconhecida de vermelho", () => {
    expect(auditActionTone("SUPPLIER_CONTRACT_DELETED")).toBe("danger");
    expect(auditActionTone("PURCHASE_CANCELLED")).toBe("danger");
  });

  it("trata falha e ajuste como aviso", () => {
    expect(auditActionTone("PAYMENT_FAILED")).toBe("warning");
    expect(auditActionTone("PRICE_ADJUSTED")).toBe("warning");
  });

  it("cai em neutro no resto", () => {
    expect(auditActionTone("WEBHOOK_DISPATCHED")).toBe("neutral");
  });
});

describe("AUDIT_ENTITIES", () => {
  it("nao tem rotulo em ingles", () => {
    // O `value` e a chave do backend e fica como esta; o `label` e o que o
    // operador le no filtro.
    for (const entity of AUDIT_ENTITIES) {
      expect(entity.label).not.toBe(entity.value);
    }
  });

  it("cobre fornecedores", () => {
    expect(AUDIT_ENTITIES.some((entity) => entity.value === "Supplier")).toBe(true);
  });
});
