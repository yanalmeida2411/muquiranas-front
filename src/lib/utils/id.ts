/**
 * Geracao de identificadores no cliente.
 *
 * Usado pela chave de idempotencia da venda e pela fila offline do PDV.
 */

/**
 * Gera um UUID v4.
 *
 * `crypto.randomUUID` so existe em contexto seguro (https ou localhost). Um PDV
 * de bar costuma rodar em http num IP da rede local — exatamente o caso em que
 * a funcao some. Por isso o fallback: `getRandomValues` quando ha WebCrypto sem
 * `randomUUID`, e `Math.random` como ultimo recurso.
 *
 * O ultimo recurso e aceitavel aqui porque a chave nao e segredo: ela so
 * precisa nao colidir entre duas vendas do mesmo caixa. Se um dia for usada
 * para algo com requisito criptografico, este fallback nao serve.
 */
export function uuid(): string {
  const globalCrypto = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;

  if (globalCrypto && typeof globalCrypto.randomUUID === "function") {
    return globalCrypto.randomUUID();
  }

  const bytes = new Uint8Array(16);
  if (globalCrypto && typeof globalCrypto.getRandomValues === "function") {
    globalCrypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  // Marca a versao (4) e a variante (RFC 4122), como manda a especificacao.
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
