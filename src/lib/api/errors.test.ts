import { describe, expect, it } from "vitest";
import { ApiError, errorMessage, networkError, toApiError } from "./errors";

describe("toApiError", () => {
  it("preserva codigo, mensagem e details do envelope do backend", () => {
    const error = toApiError(422, {
      success: false,
      error: {
        code: "INSUFFICIENT_STOCK",
        message: "Estoque insuficiente para o produto",
        details: { productId: "p1", available: 3, requested: 10 },
      },
      timestamp: "2026-08-20T18:30:00Z",
      requestId: "req-1",
    });

    expect(error.code).toBe("INSUFFICIENT_STOCK");
    expect(error.message).toBe("Estoque insuficiente para o produto");
    expect(error.status).toBe(422);
    expect(error.details.available).toBe(3);
    expect(error.requestId).toBe("req-1");
  });

  it("cai para mensagem padrao quando o corpo nao segue o envelope", () => {
    const error = toApiError(500, "<html>bad gateway</html>");
    expect(error.code).toBe("INTERNAL_ERROR");
    expect(error.message).toContain("Erro interno");
  });

  it("marca 401 como nao autorizado mesmo sem corpo", () => {
    const error = toApiError(401, null);
    expect(error.code).toBe("UNAUTHORIZED");
  });
});

describe("ApiError.fieldErrors", () => {
  it("extrai erros por campo de um VALIDATION_ERROR", () => {
    const error = new ApiError({
      code: "VALIDATION_ERROR",
      message: "Dados inválidos",
      status: 422,
      details: { salePrice: "deve ser maior que zero", sku: "é obrigatório", extra: 42 },
    });

    expect(error.isValidation).toBe(true);
    expect(error.fieldErrors()).toEqual({
      salePrice: "deve ser maior que zero",
      sku: "é obrigatório",
    });
  });

  it("devolve vazio quando o erro nao e de validacao", () => {
    const error = new ApiError({
      code: "PRODUCT_EXPIRED",
      message: "Produto vencido",
      status: 422,
      details: { productId: "p1" },
    });

    expect(error.fieldErrors()).toEqual({});
  });
});

describe("errorMessage", () => {
  it("usa a mensagem do backend quando existe", () => {
    expect(errorMessage(networkError())).toContain("servidor");
  });

  it("tem fallback para valores que nao sao Error", () => {
    expect(errorMessage("algo estranho")).toBe("Algo deu errado. Tente novamente.");
    expect(errorMessage(null)).toBe("Algo deu errado. Tente novamente.");
  });
});
