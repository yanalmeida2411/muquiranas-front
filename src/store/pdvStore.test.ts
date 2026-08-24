import { beforeEach, describe, expect, it } from "vitest";
import { resolveDiscount, usePDVStore } from "./pdvStore";
import type { Product } from "@/types/product";

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "p1",
    name: "Cerveja Heineken 350ml",
    sku: "BEB-001",
    barcode: "7891234567890",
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

describe("resolveDiscount", () => {
  it("resolve desconto percentual sobre a base", () => {
    expect(resolveDiscount(100, 10, "PERCENT")).toBe(10);
  });

  it("resolve desconto fixo direto", () => {
    expect(resolveDiscount(100, 15, "FIXED")).toBe(15);
  });

  it("nunca desconta mais que a base — evita total negativo", () => {
    expect(resolveDiscount(50, 80, "FIXED")).toBe(50);
    expect(resolveDiscount(50, 150, "PERCENT")).toBe(50);
  });

  it("ignora desconto zerado ou negativo", () => {
    expect(resolveDiscount(100, 0, "FIXED")).toBe(0);
    expect(resolveDiscount(100, -10, "FIXED")).toBe(0);
  });
});

describe("pdvStore", () => {
  beforeEach(() => {
    usePDVStore.getState().clear();
  });

  it("adiciona item e calcula os totais", () => {
    usePDVStore.getState().addItem(makeProduct());
    const state = usePDVStore.getState();

    expect(state.items).toHaveLength(1);
    expect(state.subtotal).toBe(8);
    expect(state.total).toBe(8);
  });

  it("incrementa a quantidade em vez de duplicar a linha", () => {
    const product = makeProduct();
    usePDVStore.getState().addItem(product);
    usePDVStore.getState().addItem(product);

    const state = usePDVStore.getState();
    expect(state.items).toHaveLength(1);
    expect(state.items[0].quantity).toBe(2);
    expect(state.subtotal).toBe(16);
  });

  it("nao deixa a quantidade passar do estoque disponivel", () => {
    const product = makeProduct({ stockQuantity: 2 });
    const store = usePDVStore.getState();
    store.addItem(product);
    store.addItem(product);
    store.addItem(product);

    expect(usePDVStore.getState().items[0].quantity).toBe(2);
  });

  it("remove o item quando a quantidade chega a zero", () => {
    usePDVStore.getState().addItem(makeProduct());
    usePDVStore.getState().updateQuantity("p1", 0);

    expect(usePDVStore.getState().items).toHaveLength(0);
    expect(usePDVStore.getState().total).toBe(0);
  });

  it("aplica desconto por item no subtotal da linha", () => {
    usePDVStore.getState().addItem(makeProduct(), 2);
    usePDVStore.getState().updateItemDiscount("p1", 10, "PERCENT");

    const state = usePDVStore.getState();
    expect(state.items[0].discountAmount).toBe(1.6);
    expect(state.items[0].subtotal).toBe(14.4);
    expect(state.total).toBe(14.4);
  });

  it("aplica desconto no total sobre o subtotal ja descontado por item", () => {
    usePDVStore.getState().addItem(makeProduct(), 2);
    usePDVStore.getState().setDiscount(6, "FIXED");

    const state = usePDVStore.getState();
    expect(state.subtotal).toBe(16);
    expect(state.totalDiscount).toBe(6);
    expect(state.total).toBe(10);
  });

  it("recalcula os totais quando o desconto muda de tipo", () => {
    usePDVStore.getState().addItem(makeProduct(), 10);
    usePDVStore.getState().setDiscount(10, "PERCENT");
    expect(usePDVStore.getState().total).toBe(72);

    usePDVStore.getState().setDiscount(10, "FIXED");
    expect(usePDVStore.getState().total).toBe(70);
  });

  it("nao monta payload sem forma de pagamento", () => {
    usePDVStore.getState().addItem(makeProduct());
    expect(usePDVStore.getState().toSalePayload()).toBeNull();
  });

  it("nao monta payload com carrinho vazio", () => {
    usePDVStore.getState().setPaymentMethod("PIX");
    expect(usePDVStore.getState().toSalePayload()).toBeNull();
  });

  it("monta o payload sem enviar precos — quem calcula e o backend", () => {
    usePDVStore.getState().addItem(makeProduct(), 3);
    usePDVStore.getState().setPaymentMethod("PIX");
    usePDVStore.getState().setCustomer("c1", "João");

    const payload = usePDVStore.getState().toSalePayload();

    expect(payload).not.toBeNull();
    expect(payload?.customerId).toBe("c1");
    expect(payload?.paymentMethod).toBe("PIX");
    expect(payload?.items).toEqual([{ productId: "p1", quantity: 3 }]);
    expect(JSON.stringify(payload)).not.toContain("unitPrice");
  });

  it("limpa o carrinho por completo", () => {
    usePDVStore.getState().addItem(makeProduct());
    usePDVStore.getState().setCustomer("c1", "João");
    usePDVStore.getState().setPaymentMethod("CASH");
    usePDVStore.getState().clear();

    const state = usePDVStore.getState();
    expect(state.items).toHaveLength(0);
    expect(state.customerId).toBeNull();
    expect(state.paymentMethod).toBeNull();
    expect(state.total).toBe(0);
  });
});

describe("chave de idempotencia da venda", () => {
  beforeEach(() => {
    usePDVStore.getState().clear();
  });

  it("gera a chave no primeiro payload e a mantem entre retentativas", () => {
    usePDVStore.getState().addItem(makeProduct());
    usePDVStore.getState().setPaymentMethod("CASH");

    const first = usePDVStore.getState().toSalePayload();
    const second = usePDVStore.getState().toSalePayload();

    expect(first?.idempotencyKey).toBeTruthy();
    // Este e o ponto do mecanismo: reenviar a MESMA venda usa a mesma chave,
    // e e isso que impede o backend de cobrar duas vezes.
    expect(second?.idempotencyKey).toBe(first?.idempotencyKey);
  });

  it("descarta a chave quando o carrinho muda", () => {
    usePDVStore.getState().addItem(makeProduct());
    usePDVStore.getState().setPaymentMethod("CASH");
    const before = usePDVStore.getState().toSalePayload()?.idempotencyKey;

    usePDVStore.getState().addItem(makeProduct({ id: "p2", sku: "BEB-002" }));
    const after = usePDVStore.getState().toSalePayload()?.idempotencyKey;

    expect(before).toBeTruthy();
    expect(after).toBeTruthy();
    expect(after).not.toBe(before);
  });

  it("descarta a chave quando o pagamento ou o desconto muda", () => {
    usePDVStore.getState().addItem(makeProduct());
    usePDVStore.getState().setPaymentMethod("CASH");
    const before = usePDVStore.getState().toSalePayload()?.idempotencyKey;

    usePDVStore.getState().setDiscount(5, "FIXED");
    const afterDiscount = usePDVStore.getState().toSalePayload()?.idempotencyKey;
    expect(afterDiscount).not.toBe(before);

    usePDVStore.getState().setPaymentMethod("PIX");
    const afterPayment = usePDVStore.getState().toSalePayload()?.idempotencyKey;
    expect(afterPayment).not.toBe(afterDiscount);
  });

  it("some junto com o carrinho ao limpar", () => {
    usePDVStore.getState().addItem(makeProduct());
    usePDVStore.getState().setPaymentMethod("CASH");
    usePDVStore.getState().toSalePayload();

    usePDVStore.getState().clear();

    expect(usePDVStore.getState().saleAttemptKey).toBeNull();
  });
});
