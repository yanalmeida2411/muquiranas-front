import { beforeEach, describe, expect, it } from "vitest";
import { usePDVStore } from "./pdvStore";
import type { Product } from "@/types/product";

function makeProduct(): Product {
  return {
    id: "p1",
    name: "Combo Da Casa",
    sku: "COMBO-001",
    barcode: null,
    description: "",
    categoryId: null,
    category: null,
    costPrice: 40,
    salePrice: 100,
    profitMargin: 60,
    stockQuantity: 50,
    minStock: 5,
    unit: "UN",
    isActive: true,
    tracksExpiry: false,
    expiryDate: null,
    isExpired: false,
    isLowStock: false,
    supplierName: "",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };
}

/** Deixa o carrinho pronto para gerar um payload valido. */
function armCart() {
  const store = usePDVStore.getState();
  store.addItem(makeProduct(), 3);
  store.setPaymentMethod("PIX");
  store.setCustomer("joao", "João Silva");
}

describe("participantes da venda compartilhada", () => {
  beforeEach(() => {
    usePDVStore.getState().clear();
  });

  it("a venda normal continua sem participantes no payload", () => {
    armCart();

    const payload = usePDVStore.getState().toSalePayload();

    expect(payload?.customerId).toBe("joao");
    // undefined, e nao lista vazia: o backend so trata como compartilhada
    // quando o campo vem preenchido.
    expect(payload?.participantIds).toBeUndefined();
  });

  it("manda apenas os acompanhantes — o principal o backend inclui sozinho", () => {
    armCart();
    const store = usePDVStore.getState();
    store.addParticipant("maria", "Maria Oliveira");
    store.addParticipant("pedro", "Pedro Santos");

    const payload = usePDVStore.getState().toSalePayload();

    expect(payload?.customerId).toBe("joao");
    expect(payload?.participantIds).toEqual(["maria", "pedro"]);
  });

  it("nao adiciona o cliente principal como acompanhante", () => {
    armCart();
    usePDVStore.getState().addParticipant("joao", "João Silva");

    // Repetir o principal daria a ele duas parcelas de pontos.
    expect(usePDVStore.getState().participants).toHaveLength(0);
  });

  it("nao repete o mesmo acompanhante", () => {
    armCart();
    const store = usePDVStore.getState();
    store.addParticipant("maria", "Maria Oliveira");
    store.addParticipant("maria", "Maria Oliveira");

    expect(usePDVStore.getState().participants).toHaveLength(1);
  });

  it("remove um acompanhante sem mexer nos outros", () => {
    armCart();
    const store = usePDVStore.getState();
    store.addParticipant("maria", "Maria Oliveira");
    store.addParticipant("pedro", "Pedro Santos");

    usePDVStore.getState().removeParticipant("maria");

    expect(usePDVStore.getState().participants.map((p) => p.id)).toEqual(["pedro"]);
  });

  it("trocar o cliente principal descarta os acompanhantes", () => {
    armCart();
    usePDVStore.getState().addParticipant("maria", "Maria Oliveira");

    usePDVStore.getState().setCustomer("ana", "Ana Souza");

    // Eles foram escolhidos para dividir a conta de outra pessoa.
    expect(usePDVStore.getState().participants).toHaveLength(0);
  });

  it("tirar o cliente da venda descarta os acompanhantes", () => {
    armCart();
    usePDVStore.getState().addParticipant("maria", "Maria Oliveira");

    usePDVStore.getState().setCustomer(null, null);

    expect(usePDVStore.getState().participants).toHaveLength(0);
  });

  it("mexer nos participantes invalida a chave de idempotencia", () => {
    armCart();
    const first = usePDVStore.getState().toSalePayload()?.idempotencyKey;
    expect(first).toBeTruthy();

    usePDVStore.getState().addParticipant("maria", "Maria Oliveira");

    // Mudou quem divide a conta e quem recebe pontos: e outra venda, e reenviar
    // com a chave antiga faria o backend devolver a venda anterior.
    expect(usePDVStore.getState().saleAttemptKey).toBeNull();
    expect(usePDVStore.getState().toSalePayload()?.idempotencyKey).not.toBe(first);
  });

  it("limpar o carrinho zera os participantes", () => {
    armCart();
    usePDVStore.getState().addParticipant("maria", "Maria Oliveira");

    usePDVStore.getState().clear();

    expect(usePDVStore.getState().participants).toHaveLength(0);
  });
});
