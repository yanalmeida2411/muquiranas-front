import { describe, expect, it } from "vitest";
import { deriveSuppliers, paginate, searchSuppliers, supplierSlug } from "./derive";
import type { Product } from "@/types/product";
import type { StockMovement } from "@/types/inventory";

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "p1",
    name: "Cerveja",
    sku: "BEB-001",
    barcode: null,
    description: "",
    categoryId: null,
    category: null,
    costPrice: 4,
    salePrice: 8,
    profitMargin: 50,
    stockQuantity: 100,
    minStock: 24,
    unit: "UN",
    isActive: true,
    tracksExpiry: false,
    expiryDate: null,
    isExpired: false,
    isLowStock: false,
    supplierName: "Distribuidora São Jorge",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function makeEntry(overrides: Partial<StockMovement> = {}): StockMovement {
  return {
    id: "m1",
    productId: "p1",
    product: { id: "p1", name: "Cerveja", sku: "BEB-001" },
    quantity: 10,
    type: "ENTRY",
    stockBefore: 0,
    stockAfter: 10,
    reason: "Recebimento de fornecedor",
    userId: "u1",
    userName: "Paulo",
    saleId: null,
    notes: "",
    createdAt: "2026-08-10T14:00:00Z",
    ...overrides,
  };
}

describe("supplierSlug", () => {
  it("ignora acento e caixa, para o mesmo fornecedor nao virar dois", () => {
    expect(supplierSlug("Distribuidora São Jorge")).toBe("distribuidora-sao-jorge");
    expect(supplierSlug("  DISTRIBUIDORA   SAO JORGE ")).toBe("distribuidora-sao-jorge");
  });
});

describe("deriveSuppliers", () => {
  it("monta o fornecedor a partir do produto, mesmo sem nenhuma entrada", () => {
    const [supplier] = deriveSuppliers([makeProduct()], []);

    expect(supplier.name).toBe("Distribuidora São Jorge");
    expect(supplier.purchaseCount).toBe(0);
    expect(supplier.totalPurchased).toBe(0);
    expect(supplier.lastPurchaseAt).toBeNull();
    expect(supplier.productCount).toBe(1);
  });

  it("ignora produto sem fornecedor informado — atribuir a alguem seria chute", () => {
    const suppliers = deriveSuppliers([makeProduct({ supplierName: "  " })], [makeEntry()]);

    expect(suppliers).toHaveLength(0);
  });

  it("valoriza a entrada pelo custo do produto", () => {
    const [supplier] = deriveSuppliers(
      [makeProduct({ costPrice: 4 })],
      [makeEntry({ quantity: 10 })],
    );

    expect(supplier.totalPurchased).toBe(40);
    expect(supplier.lastPurchaseAmount).toBe(40);
    expect(supplier.averagePurchase).toBe(40);
  });

  it("junta as entradas do mesmo dia num recebimento so", () => {
    const products = [
      makeProduct({ id: "p1", costPrice: 4 }),
      makeProduct({ id: "p2", name: "Refrigerante", sku: "BEB-002", costPrice: 3 }),
    ];
    const entries = [
      makeEntry({ id: "m1", productId: "p1", quantity: 10, createdAt: "2026-08-10T14:00:00Z" }),
      makeEntry({ id: "m2", productId: "p2", quantity: 20, createdAt: "2026-08-10T14:05:00Z" }),
    ];

    const [supplier] = deriveSuppliers(products, entries);

    expect(supplier.purchaseCount).toBe(1);
    expect(supplier.purchases[0].items).toHaveLength(2);
    expect(supplier.purchases[0].itemCount).toBe(30);
    // 10 x 4 + 20 x 3
    expect(supplier.totalPurchased).toBe(100);
  });

  it("separa dias diferentes e reporta a compra mais recente como a ultima", () => {
    const entries = [
      makeEntry({ id: "m1", quantity: 10, createdAt: "2026-08-01T14:00:00Z" }),
      makeEntry({ id: "m2", quantity: 5, createdAt: "2026-08-20T14:00:00Z" }),
    ];

    const [supplier] = deriveSuppliers([makeProduct({ costPrice: 4 })], entries);

    expect(supplier.purchaseCount).toBe(2);
    expect(supplier.lastPurchaseAt).toBe("2026-08-20T14:00:00Z");
    expect(supplier.lastPurchaseAmount).toBe(20);
    expect(supplier.firstPurchaseAt).toBe("2026-08-01T14:00:00Z");
    expect(supplier.totalPurchased).toBe(60);
    expect(supplier.averagePurchase).toBe(30);
  });

  it("descarta movimento que nao e entrada — venda nao e compra", () => {
    const [supplier] = deriveSuppliers(
      [makeProduct()],
      [makeEntry({ type: "SALE" }), makeEntry({ id: "m2", type: "ADJUSTMENT_IN" })],
    );

    expect(supplier.purchaseCount).toBe(0);
  });

  it("ordena os produtos mais comprados por valor", () => {
    const products = [
      makeProduct({ id: "p1", name: "Cerveja", costPrice: 4 }),
      makeProduct({ id: "p2", name: "Gelo", costPrice: 1 }),
    ];
    const entries = [
      makeEntry({ id: "m1", productId: "p2", quantity: 50, createdAt: "2026-08-01T10:00:00Z" }),
      makeEntry({ id: "m2", productId: "p1", quantity: 30, createdAt: "2026-08-02T10:00:00Z" }),
    ];

    const [supplier] = deriveSuppliers(products, entries);

    expect(supplier.topProducts.map((product) => product.productName)).toEqual(["Cerveja", "Gelo"]);
  });

  it("considera inativo o fornecedor sem nenhum produto ativo", () => {
    const [supplier] = deriveSuppliers([makeProduct({ isActive: false })], []);

    expect(supplier.isActive).toBe(false);
  });
});

describe("searchSuppliers", () => {
  it("acha ignorando acento e caixa", () => {
    const list = [{ name: "Distribuidora São Jorge" }, { name: "Gelo Rápido" }];

    expect(searchSuppliers(list, "sao jorge")).toHaveLength(1);
    expect(searchSuppliers(list, "GELO")).toHaveLength(1);
    expect(searchSuppliers(list, "")).toHaveLength(2);
  });
});

describe("paginate", () => {
  it("recorta a pagina e reporta o meta compativel com a listagem do backend", () => {
    const list = Array.from({ length: 25 }, (_, index) => index);

    expect(paginate(list, 2, 20)).toEqual({
      data: list.slice(20),
      meta: { page: 2, limit: 20, total: 25, totalPages: 2 },
    });
  });

  it("prende a pagina pedida dentro do que existe", () => {
    expect(paginate([1, 2, 3], 9, 20).meta.page).toBe(1);
  });
});
