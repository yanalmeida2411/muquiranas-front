import { beforeEach, describe, expect, it } from "vitest";
import { useOfflineQueueStore, selectFailedCount, selectPendingCount } from "./offlineQueueStore";
import type { CreateSalePayload } from "@/types/sale";

function makePayload(overrides: Partial<CreateSalePayload> = {}): CreateSalePayload {
  return {
    paymentMethod: "CASH",
    items: [{ productId: "p1", quantity: 2 }],
    idempotencyKey: "key-1",
    ...overrides,
  };
}

describe("fila offline do PDV", () => {
  beforeEach(() => {
    useOfflineQueueStore.setState({ sales: [] });
  });

  it("enfileira a venda usando a chave de idempotencia como id", () => {
    const entry = useOfflineQueueStore.getState().enqueue(makePayload(), 16, 2);

    expect(entry.id).toBe("key-1");
    expect(entry.status).toBe("pending");
    expect(entry.attempts).toBe(0);
    expect(useOfflineQueueStore.getState().sales).toHaveLength(1);
  });

  it("nao duplica a mesma venda — clique duplo sobrescreve a entrada", () => {
    const store = useOfflineQueueStore.getState();
    store.enqueue(makePayload(), 16, 2);
    store.enqueue(makePayload(), 16, 2);

    expect(useOfflineQueueStore.getState().sales).toHaveLength(1);
  });

  it("gera id proprio quando o payload vem sem chave", () => {
    const entry = useOfflineQueueStore
      .getState()
      .enqueue(makePayload({ idempotencyKey: undefined }), 16, 2);

    expect(entry.id).toMatch(/^[0-9a-f-]{36}$/);
    // A chave precisa viajar no payload, senao o reenvio nao dedupe no servidor.
    expect(entry.payload.idempotencyKey).toBe(entry.id);
  });

  it("conta tentativas ao marcar como sincronizando", () => {
    useOfflineQueueStore.getState().enqueue(makePayload(), 16, 2);
    useOfflineQueueStore.getState().markSyncing("key-1");
    useOfflineQueueStore.getState().markSyncing("key-1");

    const entry = useOfflineQueueStore.getState().sales[0];
    expect(entry.attempts).toBe(2);
    expect(entry.status).toBe("syncing");
  });

  it("guarda o motivo da recusa para o operador resolver", () => {
    useOfflineQueueStore.getState().enqueue(makePayload(), 16, 2);
    useOfflineQueueStore.getState().markFailed("key-1", "Estoque insuficiente");

    const entry = useOfflineQueueStore.getState().sales[0];
    expect(entry.status).toBe("failed");
    expect(entry.lastError).toBe("Estoque insuficiente");
  });

  it("separa pendentes de recusadas na contagem", () => {
    const store = useOfflineQueueStore.getState();
    store.enqueue(makePayload({ idempotencyKey: "a" }), 10, 1);
    store.enqueue(makePayload({ idempotencyKey: "b" }), 20, 2);
    store.markFailed("b", "Produto inativo");

    const state = useOfflineQueueStore.getState();
    expect(selectPendingCount(state)).toBe(1);
    expect(selectFailedCount(state)).toBe(1);
  });

  it("descarta apenas as recusadas ao limpar", () => {
    const store = useOfflineQueueStore.getState();
    store.enqueue(makePayload({ idempotencyKey: "a" }), 10, 1);
    store.enqueue(makePayload({ idempotencyKey: "b" }), 20, 2);
    store.markFailed("b", "Produto inativo");

    useOfflineQueueStore.getState().clearFailed();

    const sales = useOfflineQueueStore.getState().sales;
    expect(sales).toHaveLength(1);
    expect(sales[0].id).toBe("a");
  });

  it("remove a venda sincronizada da fila", () => {
    useOfflineQueueStore.getState().enqueue(makePayload(), 16, 2);
    useOfflineQueueStore.getState().remove("key-1");

    expect(useOfflineQueueStore.getState().sales).toHaveLength(0);
  });
});
