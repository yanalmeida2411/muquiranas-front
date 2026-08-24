import { describe, expect, it } from "vitest";
import { daysToExpiry, stockStatusOf, stockValueOf } from "./product";
import { toApiDate } from "./date";
import type { Product } from "@/types/product";

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "p1",
    name: "Cerveja",
    sku: "BEB-001",
    barcode: null,
    description: "",
    categoryId: null,
    category: null,
    costPrice: 4.5,
    salePrice: 8,
    profitMargin: 43.75,
    stockQuantity: 100,
    minStock: 24,
    unit: "UN",
    isActive: true,
    tracksExpiry: false,
    expiryDate: null,
    isExpired: false,
    isLowStock: false,
    supplierName: "",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("stockStatusOf", () => {
  it("separa zerado de estoque baixo — as duas situacoes pedem acoes diferentes", () => {
    expect(stockStatusOf(makeProduct({ stockQuantity: 0, isLowStock: true }))).toBe("OUT");
    expect(stockStatusOf(makeProduct({ stockQuantity: 10, isLowStock: true }))).toBe("LOW");
    expect(stockStatusOf(makeProduct({ stockQuantity: 100, isLowStock: false }))).toBe("OK");
  });

  it("trata estoque negativo como zerado", () => {
    expect(stockStatusOf(makeProduct({ stockQuantity: -1, isLowStock: true }))).toBe("OUT");
  });
});

describe("daysToExpiry", () => {
  it("devolve null quando o produto nao controla validade", () => {
    expect(daysToExpiry(makeProduct({ tracksExpiry: false, expiryDate: null }))).toBeNull();
  });

  it("devolve 0 no dia do vencimento", () => {
    const today = toApiDate(new Date());
    expect(daysToExpiry(makeProduct({ tracksExpiry: true, expiryDate: today }))).toBe(0);
  });

  it("devolve negativo para produto ja vencido", () => {
    const past = new Date();
    past.setDate(past.getDate() - 5);
    const days = daysToExpiry(makeProduct({ tracksExpiry: true, expiryDate: toApiDate(past) }));
    expect(days).toBeLessThan(0);
  });

  it("devolve positivo para validade futura", () => {
    const future = new Date();
    future.setDate(future.getDate() + 10);
    const days = daysToExpiry(makeProduct({ tracksExpiry: true, expiryDate: toApiDate(future) }));
    expect(days).toBe(10);
  });
});

describe("stockValueOf", () => {
  it("multiplica a quantidade pelo preco de custo", () => {
    expect(stockValueOf(makeProduct({ stockQuantity: 10, costPrice: 4.5 }))).toBe(45);
  });
});
