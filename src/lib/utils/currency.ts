const BRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const BRL_NO_SYMBOL = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const COMPACT = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** R$ 1.234,50 */
export function formatCurrency(value: number | null | undefined): string {
  return BRL.format(Number.isFinite(value) ? (value as number) : 0);
}

/** 1.234,50 — sem simbolo, para colunas de tabela ja rotuladas. */
export function formatAmount(value: number | null | undefined): string {
  return BRL_NO_SYMBOL.format(Number.isFinite(value) ? (value as number) : 0);
}

/** R$ 1,2 mil — para eixos de grafico e espacos apertados. */
export function formatCurrencyCompact(value: number | null | undefined): string {
  return COMPACT.format(Number.isFinite(value) ? (value as number) : 0);
}

/**
 * Converte texto digitado pelo usuario em numero.
 * Aceita "1.234,50", "1234,50", "R$ 12", "12.50".
 */
export function parseCurrency(input: string): number {
  if (!input) return 0;
  const cleaned = input.replace(/[^\d,.-]/g, "");
  if (!cleaned) return 0;

  const lastComma = cleaned.lastIndexOf(",");
  const lastDot = cleaned.lastIndexOf(".");

  let normalized: string;
  if (lastComma > lastDot) {
    // formato pt-BR: ponto e milhar, virgula e decimal
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (lastDot > lastComma) {
    // formato en-US ou decimal simples
    normalized = cleaned.replace(/,/g, "");
  } else {
    normalized = cleaned;
  }

  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Arredonda para 2 casas evitando o erro classico de ponto flutuante. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** 12,5% */
export function formatPercent(value: number | null | undefined, digits = 1): string {
  const safe = Number.isFinite(value) ? (value as number) : 0;
  return `${safe.toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

/** Variacao com sinal explicito: +12,5% / −3,0% */
export function formatChange(value: number | null | undefined, digits = 1): string {
  const safe = Number.isFinite(value) ? (value as number) : 0;
  const sign = safe > 0 ? "+" : safe < 0 ? "−" : "";
  return `${sign}${Math.abs(safe).toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

/** Quantidade: inteira quando possivel, ate 3 casas para itens fracionados (KG). */
export function formatQuantity(value: number | null | undefined): string {
  const safe = Number.isFinite(value) ? (value as number) : 0;
  return safe.toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });
}

export function formatInteger(value: number | null | undefined): string {
  const safe = Number.isFinite(value) ? (value as number) : 0;
  return safe.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
}
